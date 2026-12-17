import React, { useState } from 'react';
import { Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { CompanionGender, TutorContext } from '../types/savia.ts';
import { auth } from '../lib/firebase.ts';
import { getTierByGrade, getTierCopy } from '../data/saviaTiers.ts';
import { SaviIllustration } from './SaviaBrand.tsx';

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: TutorContext;
  companionGender?: CompanionGender;
}

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  isOpen,
  onClose,
  context,
  companionGender = 'girl',
}) => {
  const tier = getTierByGrade(context.gradeCode);
  const tierCopy = getTierCopy(tier, companionGender);
  const companionName = tierCopy.companionName;
  const companionRole =
    tier.id === 'coach'
      ? 'Coach Méthodologique'
      : tier.id === 'strategist'
        ? 'Mentor de révision'
        : tier.id === 'adventurer'
          ? 'Allié d’autonomie'
          : companionGender === 'girl'
            ? 'Compagne d’apprentissage'
            : 'Compagnon d’apprentissage';

  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: `${tierCopy.greeting} Tu travailles sur « ${context.chapterTitle} » (${context.gradeCode} · Palier ${tier.name}). Pose-moi une question, demande un indice ou partage ta démarche.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'standard' | 'indice' | 'simplifier' | 'corriger' | 'programme'>(
    'standard',
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const sendMessage = async (customText?: string, customMode?: typeof mode) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || loading) return;

    const chosenMode = customMode ?? mode;
    setErrorMsg('');
    setInput('');
    const nextHistory: Message[] = [...messages, { role: 'user', text: textToSend }];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const currentUser = auth.currentUser;
      if (currentUser) {
        const token = await currentUser.getIdToken();
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: textToSend,
          mode: chosenMode,
          gradeCode: context.gradeCode,
          cycle: context.cycle,
          subjectName: context.subjectName,
          chapterTitle: context.chapterTitle,
          chapterSummary: context.chapterSummary,
          history: nextHistory.slice(-4),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Service SAVIA IA temporairement indisponible.');
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      }
    } catch {
      setErrorMsg(
        'Connexion au tuteur interrompue. Tes cours, fiches et exercices restent accessibles normalement.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1E1B3A]/35 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#F5F3EC] h-full flex flex-col border-l border-[#6256D9]/20 shadow-2xl">
        <div className="p-4 bg-[#6256D9] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {context.cycle === 'lycee' ? (
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#FFB84D]" />
              </div>
            ) : (
              <SaviIllustration mood="explaining" size={40} companion={companionGender} />
            )}
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm truncate">
                {companionName} · {companionRole}
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                {context.gradeCode} · Palier {tier.name} · {context.subjectName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer le tuteur"
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 bg-white border-b border-[#6256D9]/12 flex flex-wrap gap-1.5">
          {(
            [
              { id: 'standard', label: 'Question' },
              { id: 'indice', label: 'Indice' },
              { id: 'simplifier', label: 'Plus simple' },
              { id: 'corriger', label: 'Corriger' },
              { id: 'programme', label: 'Planning' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-[#6256D9] text-white'
                  : 'bg-[#F5F3EC] border border-[#6256D9]/15 text-[#1E1B3A]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#6256D9] text-white ml-8'
                  : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A] mr-6'
              }`}
            >
              {m.text}
            </div>
          ))}

          {loading && (
            <div className="p-3.5 rounded-2xl bg-white border border-[#6256D9]/15 text-xs text-[#6256D9] font-bold mr-8">
              {companionName} prépare une explication adaptée à ton niveau...
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FF7185]/15 border border-[#FF7185]/40 text-xs text-[#1E1B3A]">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#1E1B3A]/10 flex gap-2 overflow-x-auto">
          <button
            onClick={() => sendMessage('Explique-moi ce chapitre avec un exemple très simple.', 'simplifier')}
            className="px-2.5 py-1 rounded-lg bg-[#46C7A5]/20 text-[#1E1B3A] text-[11px] font-bold whitespace-nowrap cursor-pointer"
          >
            Exemple simple
          </button>
          <button
            onClick={() => sendMessage('Fais-moi un programme de révision sur 5 jours.', 'programme')}
            className="px-2.5 py-1 rounded-lg bg-[#FFB84D]/25 text-[#1E1B3A] text-[11px] font-bold whitespace-nowrap cursor-pointer"
          >
            Programme 5 jours
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-white border-t border-[#6256D9]/15 space-y-2"
        >
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écris ta question ou ton raisonnement..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm text-[#1E1B3A] focus:outline-none focus:border-[#6256D9]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3.5 py-2.5 rounded-xl bg-[#6256D9] text-white disabled:opacity-40 hover:bg-[#5146c4] cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#1E1B3A]/60 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#46C7A5] shrink-0" />
            Suggestions IA distinguées du cours validé · Ne révèle pas la réponse sans réflexion.
          </p>
        </form>
      </div>
    </div>
  );
};
