import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  Dumbbell,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AccountBundle,
  AdaptiveDifficultyTier,
  CompanionGender,
  IntelligentTutorMode,
  TutorContext,
  TutorHistoryMessage,
  TutorInteractiveExercise,
  TutorSessionState,
  TutorStructuredResponse,
} from '../types/savia.ts';
import { auth, authFetch } from '../lib/firebase.ts';
import { getTierByGrade, getTierCopy } from '../data/saviaTiers.ts';
import { SaviIllustration } from './SaviaBrand.tsx';

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: TutorContext;
  companionGender?: CompanionGender;
  onChangeCompanionGender?: (gender: CompanionGender) => void;
  recurringMistakes?: string[];
  account?: AccountBundle | null;
  onAccountUpdated?: (bundle: AccountBundle) => void;
  onRecordMistake?: (topic: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MODE_DEFINITIONS: Array<{
  id: IntelligentTutorMode;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'expliquer', label: 'Expliquer', shortDesc: 'Mots simples & exemples', icon: BookOpen },
  { id: 'entrainer', label: 'Je m’entraîne', shortDesc: 'Exercice adapté', icon: Dumbbell },
  { id: 'erreurs', label: 'Mes erreurs', shortDesc: 'Comprendre sans stress', icon: HelpCircle },
  { id: 'indices', label: 'Indices', shortDesc: 'Piste étape par étape', icon: Lightbulb },
  { id: 'revision', label: 'Révision', shortDesc: 'Séance ciblée', icon: RotateCcw },
  { id: 'professeur', label: 'Professeur', shortDesc: 'Question libre', icon: GraduationCap },
];

const GRADE_AGE_LABEL: Record<string, string> = {
  CP: '6-7 ans',
  CE1: '7-8 ans',
  CE2: '8-9 ans',
  CM1: '9-10 ans',
  CM2: '10-11 ans',
  '6e': '11-12 ans',
  '5e': '12-13 ans',
  '4e': '13-14 ans',
  '3e': '14-15 ans',
  '2nde': '15-16 ans',
  '1re': '16-17 ans',
  Terminale: '17-18 ans',
};

function difficultyDisplay(tier: AdaptiveDifficultyTier): {
  label: string;
  badgeClass: string;
} {
  if (tier === 'avance') {
    return { label: 'Niveau Avancé', badgeClass: 'bg-[#46C7A5]/25 text-[#0E7C61] border-[#46C7A5]/45' };
  }
  if (tier === 'intermediaire') {
    return { label: 'Niveau Intermédiaire', badgeClass: 'bg-[#FFB84D]/25 text-[#8A4F00] border-[#FFB84D]/50' };
  }
  return { label: 'Niveau Débutant', badgeClass: 'bg-[#EFEBFD] text-[#6256D9] border-[#6256D9]/25' };
}

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  isOpen,
  onClose,
  context,
  companionGender = 'girl',
  onChangeCompanionGender,
  recurringMistakes = [],
  account,
  onAccountUpdated,
  onRecordMistake,
}) => {
  const tier = getTierByGrade(context.gradeCode);
  const tierCopy = getTierCopy(tier, companionGender);
  const companionName = tierCopy.companionName;
  const studentFirstName =
    account?.user.displayName?.trim().split(/\s+/)[0] ||
    (companionGender === 'girl' ? 'Selima' : 'Youssef');
  const approxAge = GRADE_AGE_LABEL[context.gradeCode] || '8-12 ans';

  const makeWelcomeMessage = (): TutorHistoryMessage => ({
    role: 'assistant',
    mode: 'expliquer',
    text: `${tierCopy.greeting} ${studentFirstName}, on travaille ensemble sur « ${context.chapterTitle} » (${context.gradeCode}, ${approxAge}). Choisis un mode ci-dessus ou pose ta question !`,
  });

  const [messages, setMessages] = useState<TutorHistoryMessage[]>([makeWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<IntelligentTutorMode>('expliquer');
  const [difficultyTier, setDifficultyTier] = useState<AdaptiveDifficultyTier>('debutant');
  const [weakTopics, setWeakTopics] = useState<string[]>(recurringMistakes);
  const [masteredCount, setMasteredCount] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiStatus, setAiStatus] = useState<'checking' | 'connected' | 'demo'>('checking');

  // Voice & TTS states
  const [autoSpeak, setAutoSpeak] = useState<boolean>(
    context.gradeCode === 'CP' || context.gradeCode === 'CE1',
  );
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Per-message inline exercise UI state
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [exerciseInputs, setExerciseInputs] = useState<Record<number, string>>({});
  const [exerciseResults, setExerciseResults] = useState<
    Record<
      number,
      {
        checking: boolean;
        isCorrect?: boolean;
        feedback?: string;
        encouragement?: string;
        tierChanged?: 'up' | 'down' | 'same';
      }
    >
  >({});

  // Load AI status + authenticated session history when drawer opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setAiStatus('checking');
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => {
        if (active) setAiStatus(d.configured ? 'connected' : 'demo');
      })
      .catch(() => {
        if (active) setAiStatus('demo');
      });

    if (auth.currentUser) {
      authFetch('/api/ai/tutor/session')
        .then(async (r) => {
          if (!r.ok) return null;
          return (await r.json()) as TutorSessionState;
        })
        .then((session) => {
          if (!active || !session) return;
          setDifficultyTier(session.difficultyTier);
          setMasteredCount(session.masteredCount);
          const mergedWeak = Array.from(new Set([...session.weakTopics, ...recurringMistakes])).slice(0, 6);
          setWeakTopics(mergedWeak);
          if (session.history.length > 0) {
            setMessages(session.history);
          } else {
            setMessages([makeWelcomeMessage()]);
          }
        })
        .catch(() => {
          // ignore silent load error
        });
    } else {
      setWeakTopics(recurringMistakes);
    }

    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const speakText = (text: string, idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceNotice('La synthèse vocale n’est pas prise en charge par ce navigateur.');
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingIdx === idx) {
      setSpeakingIdx(null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'fr-FR';
    utter.rate = context.gradeCode === 'CP' || context.gradeCode === 'CE1' ? 0.92 : 1.0;
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  };

  const toggleMicrophone = () => {
    setVoiceNotice('');
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice('Le micro vocal n’est pas disponible sur ce navigateur. Tu peux écrire ta question ci-dessous.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNotice('Micro interrompu ou autorisation refusée. Écris ta question librement.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Impossible d’activer le microphone sur cet appareil.');
    }
  };

  const sendMessage = async (
    customText?: string,
    customMode?: IntelligentTutorMode,
    options?: { notUnderstood?: boolean },
  ) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || loading) return;

    if (!auth.currentUser) {
      setErrorMsg('Connecte-toi à ton compte élève pour utiliser le tuteur IA. Un parent doit également avoir activé les autorisations nécessaires.');
      return;
    }

    if (aiStatus === 'demo') {
      setErrorMsg(
        'Interface en mode démonstratif : la clé API GEMINI_API_KEY n’est pas connectée sur le serveur.',
      );
      return;
    }

    const chosenMode = customMode ?? mode;
    setMode(chosenMode);
    setErrorMsg('');
    setInput('');
    setCelebrating(false);

    const userMsg: TutorHistoryMessage = {
      role: 'user',
      mode: chosenMode,
      text: options?.notUnderstood ? `Je n’ai pas compris : ${textToSend}` : textToSend,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const token = await auth.currentUser.getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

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
          companionGender,
          studentFirstName,
          notUnderstood: Boolean(options?.notUnderstood),
          requestedDifficulty: difficultyTier,
          mistakePatterns: weakTopics,
          history: nextHistory.slice(-6).map((h) => ({ role: h.role, text: h.text })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        configured?: boolean;
        reply?: string;
        structured?: TutorStructuredResponse;
        difficultyTier?: AdaptiveDifficultyTier;
      };

      if (!res.ok) {
        if (data.configured === false) setAiStatus('demo');
        setErrorMsg(data.error || 'Service SAVIA IA temporairement indisponible.');
      } else {
        if (data.difficultyTier) setDifficultyTier(data.difficultyTier);
        const assistantText = data.reply || data.structured?.explanation || 'Voici une piste pour t’aider !';
        const assistantMsg: TutorHistoryMessage = {
          role: 'assistant',
          mode: chosenMode,
          text: assistantText,
          structured: data.structured ?? null,
          difficultyTier: data.difficultyTier ?? difficultyTier,
        };
        const updatedList = [...nextHistory, assistantMsg];
        setMessages(updatedList);
        if (autoSpeak) {
          speakText(assistantText, updatedList.length - 1);
        }
      }
    } catch {
      setErrorMsg('Connexion au tuteur interrompue. Tes leçons et exercices restent disponibles.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckInlineExercise = async (
    msgIdx: number,
    exercise: TutorInteractiveExercise,
    submittedValue?: string,
  ) => {
    const answerToCheck = (submittedValue ?? exerciseInputs[msgIdx] ?? '').trim();
    if (!answerToCheck) return;

    setExerciseResults((prev) => ({ ...prev, [msgIdx]: { checking: true } }));

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/ai/tutor/exercise-check', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          gradeCode: context.gradeCode,
          subjectName: context.subjectName,
          chapterTitle: context.chapterTitle,
          competencyCode: exercise.competencyCode,
          competencyTitle: exercise.competencyTitle,
          prompt: exercise.prompt,
          expectedAnswer: exercise.correctAnswer,
          studentAnswer: answerToCheck,
          explanation: exercise.explanation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExerciseResults((prev) => ({
          ...prev,
          [msgIdx]: { checking: false, isCorrect: false, feedback: data.error || 'Vérification impossible.' },
        }));
        return;
      }

      if (data.newDifficultyTier) {
        setDifficultyTier(data.newDifficultyTier);
      }
      if (data.bundle && onAccountUpdated) {
        onAccountUpdated(data.bundle as AccountBundle);
      }
      if (data.isCorrect) {
        setCelebrating(true);
      } else {
        setCelebrating(false);
        onRecordMistake?.(exercise.competencyTitle || context.chapterTitle);
        setWeakTopics((prev) =>
          Array.from(new Set([exercise.competencyTitle, ...prev])).slice(0, 6),
        );
      }

      setExerciseResults((prev) => ({
        ...prev,
        [msgIdx]: {
          checking: false,
          isCorrect: data.isCorrect,
          feedback: data.feedback,
          encouragement: data.encouragement,
          tierChanged: data.tierChanged,
        },
      }));
    } catch {
      setExerciseResults((prev) => ({
        ...prev,
        [msgIdx]: { checking: false, isCorrect: false, feedback: 'Erreur réseau lors de la vérification.' },
      }));
    }
  };

  const handleClearHistory = async () => {
    setMessages([makeWelcomeMessage()]);
    setExerciseResults({});
    setExerciseInputs({});
    setRevealedHints({});
    if (auth.currentUser) {
      try {
        await authFetch('/api/ai/tutor/session', { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
  };

  const diffUi = difficultyDisplay(difficultyTier);
  const mascotMood = loading ? 'thinking' : celebrating ? 'celebrating' : 'explaining';

  const quickReplies = [
    {
      label: 'Donne un exemple simple',
      text: `Explique-moi « ${context.chapterTitle} » avec un exemple du quotidien très simple.`,
      mode: 'expliquer' as IntelligentTutorMode,
    },
    {
      label: 'Un exercice pour moi',
      text: `Propose-moi un exercice adapté sur « ${context.chapterTitle} ».`,
      mode: 'entrainer' as IntelligentTutorMode,
    },
    {
      label: 'Plan de révision',
      text: `Prépare-moi une courte séance de révision sur ${context.subjectName}.`,
      mode: 'revision' as IntelligentTutorMode,
    },
    ...(weakTopics.length > 0
      ? [
          {
            label: `Revoir : ${weakTopics[0].slice(0, 18)}`,
            text: `Aide-moi à comprendre mes erreurs sur : ${weakTopics[0]}`,
            mode: 'erreurs' as IntelligentTutorMode,
          },
        ]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1E1B3A]/40 backdrop-blur-[2px]">
      <div className="w-full max-w-lg bg-[#F5F3EC] h-full flex flex-col border-l border-[#6256D9]/20 shadow-2xl">
        {/* TOP HEADER WITH ANIMATED MASCOT & COMPANION SWITCHER */}
        <div className="p-4 bg-[#6256D9] text-white space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {context.cycle === 'lycee' ? (
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-[#FFB84D]" />
                </div>
              ) : (
                <div className="transition-transform duration-300">
                  <SaviIllustration mood={mascotMood} size={46} companion={companionGender} />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-bold text-base truncate">{companionName} IA</h2>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                    {context.gradeCode} · {approxAge}
                  </span>
                </div>
                <p className="text-[11px] text-white/85 truncate">
                  {studentFirstName} · {context.subjectName} · {context.chapterTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                title={autoSpeak ? 'Désactiver lecture vocale auto' : 'Activer lecture vocale auto'}
                className={`p-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                  autoSpeak ? 'bg-[#46C7A5] text-[#1E1B3A]' : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                title="Nouvelle séance (effacer l’historique)"
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer le tuteur"
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* PERSONALIZATION + COMPANION TOGGLE BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/15 text-[11px]">
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full border font-bold ${diffUi.badgeClass}`}>
                {diffUi.label}
              </span>
              {masteredCount > 0 && (
                <span className="text-white/90 font-semibold">
                  {masteredCount} compétence{masteredCount > 1 ? 's' : ''} acquise{masteredCount > 1 ? 's' : ''}
                </span>
              )}
            </div>

            {onChangeCompanionGender && (
              <div className="inline-flex items-center rounded-full bg-white/15 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeCompanionGender('boy')}
                  className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer transition-colors ${
                    companionGender === 'boy' ? 'bg-white text-[#6256D9]' : 'text-white/85'
                  }`}
                >
                  Savi
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCompanionGender('girl')}
                  className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer transition-colors ${
                    companionGender === 'girl' ? 'bg-white text-[#6256D9]' : 'text-white/85'
                  }`}
                >
                  Savia
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI STATUS WARNING IF DISCONNECTED */}
        {aiStatus === 'demo' && (
          <div className="px-4 py-2.5 bg-[#FFF5DF] border-b border-[#FFB84D]/50 text-xs text-[#1E1B3A] space-y-0.5 shrink-0">
            <p className="font-bold flex items-center gap-1.5 text-[#B56900]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              API SAVIA IA non connectée — mode démonstratif
            </p>
            <p className="text-[11px] text-[#1E1B3A]/80">
              Vérifie la variable serveur <code className="font-mono">GEMINI_API_KEY</code> pour activer les réponses en temps réel.
            </p>
          </div>
        )}

        {/* 6 INTELLIGENT MODES SELECTOR */}
        <div className="p-2.5 bg-white border-b border-[#6256D9]/12 grid grid-cols-3 gap-1.5 shrink-0">
          {MODE_DEFINITIONS.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 rounded-xl text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#6256D9] text-white border-[#6256D9] shadow-sm'
                    : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A] hover:border-[#6256D9]/40'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FFB84D]' : 'text-[#6256D9]'}`} />
                  <span className="text-[11px] font-bold truncate">{m.label}</span>
                </div>
                <p className={`text-[9.5px] truncate mt-0.5 ${active ? 'text-white/80' : 'text-[#1E1B3A]/60'}`}>
                  {m.shortDesc}
                </p>
              </button>
            );
          })}
        </div>

        {/* WEAK TOPICS / REMEDIATION CONTEXT BANNER */}
        {weakTopics.length > 0 && (
          <div className="px-4 py-2 bg-[#FFEBEF] border-b border-[#FF7185]/30 text-[11px] text-[#1E1B3A] flex items-center justify-between gap-2 shrink-0">
            <span className="truncate font-semibold">
              À consolider : <strong className="text-[#B82542]">{weakTopics.slice(0, 2).join(' · ')}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  `Fais-moi réviser ces points difficiles : ${weakTopics.slice(0, 2).join(', ')}`,
                  'revision',
                )
              }
              disabled={loading || aiStatus === 'demo'}
              className="px-2.5 py-1 rounded-lg bg-[#FF7185] text-white font-bold shrink-0 cursor-pointer disabled:opacity-50"
            >
              Réviser
            </button>
          </div>
        )}

        {/* CONVERSATION STREAM */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            const s = m.structured;
            const exResult = exerciseResults[idx];

            return (
              <div key={idx} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[92%] rounded-3xl p-4 text-sm leading-relaxed shadow-sm ${
                    isUser
                      ? 'bg-[#6256D9] text-white rounded-br-md'
                      : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A] rounded-bl-md space-y-3'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  ) : s ? (
                    <>
                      {/* Structured Pedagogical Card Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#6256D9]/10 pb-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#6256D9]">
                          <Compass className="w-3.5 h-3.5" />
                          {s.conceptIdentified}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakText(m.text, idx)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            speakingIdx === idx
                              ? 'bg-[#46C7A5] text-[#1E1B3A]'
                              : 'bg-[#F5F3EC] text-[#6256D9] hover:bg-[#EFEBFD]'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {speakingIdx === idx ? 'Stop' : 'Écouter'}
                        </button>
                      </div>

                      {s.prerequisiteCheck && (
                        <p className="text-[11px] text-[#1E1B3A]/70 italic">{s.prerequisiteCheck}</p>
                      )}

                      {/* Main Explanation */}
                      <p className="text-sm text-[#1E1B3A] whitespace-pre-wrap">{s.explanation}</p>

                      {/* Concrete Example */}
                      {s.example && (
                        <div className="p-3 rounded-2xl bg-[#F5F3EC] border border-[#FFB84D]/40 text-xs space-y-1">
                          <p className="font-bold text-[#B56900]">Exemple illustré</p>
                          <p className="text-[#1E1B3A] whitespace-pre-wrap">{s.example}</p>
                        </div>
                      )}

                      {/* Verification Question */}
                      {s.verificationQuestion && (
                        <div className="p-3 rounded-2xl bg-[#EFEBFD]/70 border border-[#6256D9]/20 text-xs space-y-1">
                          <p className="font-bold text-[#6256D9]">À toi de vérifier</p>
                          <p className="text-[#1E1B3A] font-semibold">{s.verificationQuestion}</p>
                        </div>
                      )}

                      {/* Progressive Hint Reveal */}
                      {s.hint && (
                        <div>
                          {revealedHints[idx] ? (
                            <div className="p-2.5 rounded-xl bg-[#FFF5DF] border border-[#FFB84D]/50 text-xs text-[#1E1B3A]">
                              <strong className="text-[#B56900]">Indice : </strong>
                              {s.hint}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRevealedHints((prev) => ({ ...prev, [idx]: true }))}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B56900] hover:underline cursor-pointer"
                            >
                              <Lightbulb className="w-3.5 h-3.5" />
                              Voir un indice progressif
                            </button>
                          )}
                        </div>
                      )}

                      {/* INLINE INTERACTIVE EXERCISE GENERATED BY TUTOR */}
                      {s.interactiveExercise?.hasExercise && (
                        <div className="p-3.5 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5]/45 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0E7C61] inline-flex items-center gap-1">
                              <Dumbbell className="w-3.5 h-3.5" />
                              Mini-défi interactif
                            </span>
                            <span className="text-[10px] font-bold text-[#0E7C61]">
                              {s.interactiveExercise.competencyTitle}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-[#1E1B3A]">{s.interactiveExercise.prompt}</p>

                          {s.interactiveExercise.exerciseType === 'mcq' &&
                          s.interactiveExercise.options.length > 0 ? (
                            <div className="grid grid-cols-1 gap-1.5">
                              {s.interactiveExercise.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={Boolean(exResult?.checking || exResult?.isCorrect !== undefined)}
                                  onClick={() =>
                                    handleCheckInlineExercise(idx, s.interactiveExercise!, opt)
                                  }
                                  className="px-3 py-2 rounded-xl bg-white border border-[#46C7A5]/40 hover:border-[#6256D9] text-left text-xs font-bold text-[#1E1B3A] cursor-pointer disabled:opacity-75"
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <input
                                value={exerciseInputs[idx] || ''}
                                onChange={(e) =>
                                  setExerciseInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                                }
                                placeholder="Ta réponse..."
                                disabled={Boolean(exResult?.checking || exResult?.isCorrect !== undefined)}
                                className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#46C7A5]/50 text-xs text-[#1E1B3A]"
                              />
                              <button
                                type="button"
                                disabled={
                                  !exerciseInputs[idx]?.trim() ||
                                  Boolean(exResult?.checking || exResult?.isCorrect !== undefined)
                                }
                                onClick={() => handleCheckInlineExercise(idx, s.interactiveExercise!)}
                                className="px-3 py-1.5 rounded-xl bg-[#46C7A5] text-[#1E1B3A] text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                Valider
                              </button>
                            </div>
                          )}

                          {exResult && !exResult.checking && (
                            <div
                              className={`p-2.5 rounded-xl text-xs space-y-1.5 ${
                                exResult.isCorrect
                                  ? 'bg-white border border-[#46C7A5] text-[#0E7C61]'
                                  : 'bg-[#FFEBEF] border border-[#FF7185]/50 text-[#1E1B3A]'
                              }`}
                            >
                              <p className="font-bold flex items-center gap-1.5">
                                {exResult.isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                                {exResult.encouragement}
                              </p>
                              <p>{exResult.feedback}</p>
                              {!exResult.isCorrect && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    sendMessage(
                                      `Je me suis trompé(e) sur la question « ${s.interactiveExercise!.prompt} ». Aide-moi à comprendre mon erreur.`,
                                      'erreurs',
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#6256D9] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Comprendre mon erreur avec {companionName}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Encouragement footer */}
                      {s.encouragement && (
                        <p className="text-[11px] font-bold text-[#0E7C61]">{s.encouragement}</p>
                      )}
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      <button
                        type="button"
                        onClick={() => speakText(m.text, idx)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F5F3EC] text-[#6256D9] text-[11px] font-bold cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        {speakingIdx === idx ? 'Stop' : 'Écouter'}
                      </button>
                    </div>
                  )}
                </div>

                {/* DEDICATED "JE N'AI PAS COMPRIS" BUTTON BELOW ASSISTANT BUBBLE */}
                {!isUser && idx === messages.length - 1 && idx > 0 && aiStatus !== 'demo' && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      sendMessage(
                        `Je n’ai pas bien compris ton explication sur « ${s?.conceptIdentified || context.chapterTitle} ». Réexplique-moi plus simplement.`,
                        'expliquer',
                        { notUnderstood: true },
                      )
                    }
                    className="mt-1.5 ml-1 px-3 py-1 rounded-full bg-[#FFB84D]/25 hover:bg-[#FFB84D]/40 border border-[#FFB84D] text-[#1E1B3A] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Je n’ai pas compris · Expliquer autrement
                  </button>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="p-3.5 rounded-3xl bg-white border border-[#6256D9]/15 text-xs text-[#6256D9] font-bold mr-8 flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-pulse text-[#FFB84D]" />
              {companionName} réfléchit à une explication adaptée à ton niveau...
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-[#FF7185]/15 border border-[#FF7185]/40 text-xs text-[#1E1B3A]">
              {errorMsg}
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* QUICK REPLIES & "JE N'AI PAS COMPRIS" */}
        <div className="px-3 py-2 border-t border-[#1E1B3A]/10 bg-white/70 flex gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            disabled={loading || aiStatus === 'demo'}
            onClick={() =>
              sendMessage(
                `Je n’ai pas compris « ${context.chapterTitle} », peux-tu m’expliquer avec des mots encore plus simples ?`,
                'expliquer',
                { notUnderstood: true },
              )
            }
            className="px-2.5 py-1 rounded-full bg-[#FFB84D]/30 border border-[#FFB84D]/70 text-[#1E1B3A] text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            Je n’ai pas compris
          </button>
          {quickReplies.map((qr) => (
            <button
              key={qr.label}
              type="button"
              disabled={loading || aiStatus === 'demo'}
              onClick={() => sendMessage(qr.text, qr.mode)}
              className="px-2.5 py-1 rounded-full bg-[#EFEBFD] text-[#6256D9] text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {qr.label}
            </button>
          ))}
        </div>

        {/* COMPOSER WITH MICROPHONE & SEND */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 bg-white border-t border-[#6256D9]/15 space-y-2 shrink-0"
        >
          {voiceNotice && (
            <p className="text-[11px] text-[#B56900] bg-[#FFF5DF] px-2.5 py-1 rounded-lg">{voiceNotice}</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleMicrophone}
              title={isListening ? 'Arrêter la dictée vocale' : 'Poser ma question à l’oral'}
              className={`px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                isListening
                  ? 'bg-[#FF7185] border-[#FF7185] text-white animate-pulse'
                  : 'bg-[#F5F3EC] border-[#6256D9]/25 text-[#6256D9] hover:border-[#6256D9]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                aiStatus === 'demo'
                  ? 'Mode démonstratif (clé GEMINI_API_KEY requise)...'
                  : `Écris ou dicte à ${companionName}...`
              }
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm text-[#1E1B3A] focus:outline-none focus:border-[#6256D9]"
            />

            <button
              type="submit"
              disabled={loading || !input.trim() || aiStatus === 'demo'}
              className="px-3.5 py-2.5 rounded-xl bg-[#6256D9] text-white disabled:opacity-40 hover:bg-[#5146c4] cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10.5px] text-[#1E1B3A]/60 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#46C7A5] shrink-0" />
            Protection mineurs active · Historique limité aux 24 derniers échanges · Zéro donnée sensible.
          </p>
        </form>
      </div>
    </div>
  );
};
