import React, { useState } from 'react';
import { Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { TutorContext } from '../types/savia.ts';
import { auth } from '../lib/firebase.ts';

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: TutorContext;
}

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({ isOpen, onClose, context }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: `Bonjour ! Je suis SAVIA IA. Tu révises actuellement « ${context.chapterTitle} » (${context.gradeCode}). Pose-moi une question, demande un indice ou montre-moi ta démarche !`,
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
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0B2D5B]/35 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-[#FFFDF7] h-full flex flex-col border-l border-[#0B2D5B]/15 shadow-2xl">
        {/* Header */}
        <div className="p-4 bg-[#0B2D5B] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00B4A6] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm truncate">SAVIA IA — Tuteur personnel</h2>
              <p className="text-[11px] text-[#D6F5E3] truncate">
                {context.gradeCode} · {context.subjectName}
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

        {/* Mode selector */}
        <div className="p-3 bg-white border-b border-[#0B2D5B]/10 flex flex-wrap gap-1.5">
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
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-[#00B4A6] text-white'
                  : 'bg-[#FFFDF7] border border-[#0B2D5B]/15 text-[#0B2D5B]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-[#0B2D5B] text-white ml-8'
                  : 'bg-white border border-[#0B2D5B]/12 text-[#0B2D5B] mr-6'
              }`}
            >
              {m.text}
            </div>
          ))}

          {loading && (
            <div className="p-3.5 rounded-2xl bg-white border border-[#0B2D5B]/12 text-xs text-[#00B4A6] font-semibold mr-8">
              SAVIA IA prépare une explication adaptée à ton niveau...
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FF8C42]/15 border border-[#FF8C42]/40 text-xs text-[#0B2D5B]">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="px-4 py-2 border-t border-[#0B2D5B]/8 flex gap-2 overflow-x-auto">
          <button
            onClick={() => sendMessage('Explique-moi ce chapitre avec un exemple très simple.', 'simplifier')}
            className="px-2.5 py-1 rounded-lg bg-[#D6F5E3]/50 text-[#0B2D5B] text-[11px] font-semibold whitespace-nowrap cursor-pointer"
          >
            Exemple simple
          </button>
          <button
            onClick={() => sendMessage('Fais-moi un programme de révision sur 5 jours.', 'programme')}
            className="px-2.5 py-1 rounded-lg bg-[#D6F5E3]/50 text-[#0B2D5B] text-[11px] font-semibold whitespace-nowrap cursor-pointer"
          >
            Programme 5 jours
          </button>
          <button
            onClick={() => sendMessage('Donne-moi un exercice supplémentaire pour m’entraîner.', 'standard')}
            className="px-2.5 py-1 rounded-lg bg-[#D6F5E3]/50 text-[#0B2D5B] text-[11px] font-semibold whitespace-nowrap cursor-pointer"
          >
            Exercice bonus
          </button>
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-white border-t border-[#0B2D5B]/12 space-y-2"
        >
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écris ta question ou ton raisonnement..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm text-[#0B2D5B] focus:outline-none focus:border-[#00B4A6]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3.5 py-2.5 rounded-xl bg-[#00B4A6] text-white disabled:opacity-40 hover:bg-[#009b8f] cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-[#0B2D5B]/60 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00B4A6] shrink-0" />
            Guidage bienveillant protégé · Ne donne pas les réponses sans réflexion.
          </p>
        </form>
      </div>
    </div>
  );
};
