import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Lightbulb,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Star,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CompanionGender,
  EngineExercise,
  PedagogicalLesson,
  TrackingSummary,
} from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviIllustration } from './SaviaBrand.tsx';
import { ExerciseEngine } from './ExerciseEngine.tsx';

interface PedagogicalLessonPlayerProps {
  lesson: PedagogicalLesson | null;
  companionGender?: CompanionGender;
  isAuthenticated?: boolean;
  onClose: () => void;
  onLessonEvaluated?: (payload: {
    lesson: PedagogicalLesson;
    scorePercent: number;
    tracking?: TrackingSummary;
    bundle?: unknown;
  }) => void;
  onLaunchRemediationLesson?: (lesson: PedagogicalLesson) => void;
  onAskTutor?: (lesson: PedagogicalLesson, contextNote?: string) => void;
}

const TEN_STEPS = [
  { num: 1, key: 'objective', label: 'Objectif' },
  { num: 2, key: 'competencies', label: 'Compétences' },
  { num: 3, key: 'prerequisites', label: 'Prérequis' },
  { num: 4, key: 'explanation', label: 'Explication' },
  { num: 5, key: 'example', label: 'Exemple illustré' },
  { num: 6, key: 'activity', label: 'Activité' },
  { num: 7, key: 'exercises', label: 'Exercices' },
  { num: 8, key: 'correction', label: 'Correction' },
  { num: 9, key: 'evaluation', label: 'Évaluation' },
  { num: 10, key: 'mastery', label: 'Bilan' },
] as const;

export const PedagogicalLessonPlayer: React.FC<PedagogicalLessonPlayerProps> = ({
  lesson,
  companionGender = 'girl',
  isAuthenticated = false,
  onClose,
  onLessonEvaluated,
  onLaunchRemediationLesson,
  onAskTutor,
}) => {
  const [step, setStep] = useState<number>(1);
  const [selectedActivityIds, setSelectedActivityIds] = useState<string[]>([]);
  const [activityOrder, setActivityOrder] = useState<string[]>([]);
  const [pairBuilt, setPairBuilt] = useState<Record<string, string>>({});
  const [activePairLabel, setActivePairLabel] = useState<string | null>(null);
  const [activityVerified, setActivityVerified] = useState(false);

  const [progressiveDone, setProgressiveDone] = useState(false);
  const [evalScore, setEvalScore] = useState<number | null>(null);
  const [evalWeakList, setEvalWeakList] = useState<Array<{ code: string; title: string }>>([]);
  const [latestTracking, setLatestTracking] = useState<TrackingSummary | null>(null);
  const [savingEval, setSavingEval] = useState(false);
  const [startedAt] = useState<number>(() => Date.now());

  const companionName = companionGender === 'girl' ? 'Savia' : 'Savi';

  const progressiveExercises = useMemo(() => {
    if (!lesson?.exercises) return [];
    const list = lesson.exercises.filter((e) => e.difficulty !== 'evaluation');
    return list.length > 0 ? list : lesson.exercises;
  }, [lesson]);

  const evaluationExercises = useMemo(() => {
    if (!lesson?.exercises) return [];
    const list = lesson.exercises.filter((e) => e.difficulty === 'evaluation');
    return list.length > 0 ? list : lesson.exercises.slice(-1);
  }, [lesson]);

  if (!lesson) return null;

  const speakLesson = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  };

  const handleExerciseAttempt = async (
    exercise: EngineExercise,
    ok: boolean,
    mistakeNote?: string,
  ) => {
    if (!isAuthenticated) return;
    try {
      const res = await authFetch('/api/pedagogy/attempt', {
        method: 'POST',
        body: JSON.stringify({
          gradeCode: lesson.gradeCode,
          subjectCode: lesson.subjectCode,
          domainCode: lesson.domainCode,
          chapterSlug: lesson.slug,
          competencyCode: exercise.competencyCode,
          competencyTitle: exercise.competencyTitle,
          isCorrect: ok,
          mistakeNote: mistakeNote || '',
          xpEarned: ok ? 15 : 5,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.tracking) setLatestTracking(data.tracking);
      }
    } catch {
      // ignore offline
    }
  };

  const handleEvaluationCompleted = async (
    results: Array<{ exercise: EngineExercise; isCorrect: boolean }>,
  ) => {
    const total = Math.max(1, results.length);
    const correctCount = results.filter((r) => r.isCorrect).length;
    const scorePercent = Math.round((correctCount / total) * 100);
    const weak = results
      .filter((r) => !r.isCorrect)
      .map((r) => ({ code: r.exercise.competencyCode, title: r.exercise.competencyTitle }));

    setEvalScore(scorePercent);
    setEvalWeakList(weak);
    setStep(10);

    if (isAuthenticated) {
      setSavingEval(true);
      try {
        const res = await authFetch('/api/pedagogy/evaluation', {
          method: 'POST',
          body: JSON.stringify({
            gradeCode: lesson.gradeCode,
            subjectCode: lesson.subjectCode,
            domainCode: lesson.domainCode,
            lessonSlug: lesson.slug,
            title: lesson.finalEvaluationJson.title,
            scorePercent,
            totalQuestions: total,
            correctCount,
            durationSeconds: Math.round((Date.now() - startedAt) / 1000),
            weakCompetencies: weak,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.tracking) setLatestTracking(data.tracking);
          onLessonEvaluated?.({
            lesson,
            scorePercent,
            tracking: data.tracking,
            bundle: data.bundle,
          });
          setSavingEval(false);
          return;
        }
      } catch {
        // ignore network errors
      }
      setSavingEval(false);
    }

    onLessonEvaluated?.({ lesson, scorePercent });
  };

  const act = lesson.interactiveActivityJson;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1B3A]/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={lesson.lessonTitle}
    >
      <div className="w-full max-w-4xl bg-[#FAF9FE] rounded-[32px] border-2 border-[#6256D9]/25 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="bg-white border-b border-[#6256D9]/15 px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#6256D9]">
              <span>
                {lesson.gradeCode} · {lesson.subjectLabel} · {lesson.periodCode}
              </span>
              <span>·</span>
              <span>{lesson.domainTitle}</span>
              {lesson.isRemediation && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFEBEF] text-[#C83750]">
                  Atelier de remédiation
                </span>
              )}
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-[#1E1B3A] truncate mt-0.5">
              {lesson.lessonTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la leçon"
            className="w-10 h-10 rounded-full bg-[#F5F3EC] hover:bg-[#EFEBFD] flex items-center justify-center text-[#1E1B3A] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 10-Step Navigation Ribbon */}
        <div className="bg-white/80 border-b border-[#6256D9]/10 px-5 sm:px-7 py-2.5 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {TEN_STEPS.map((s) => {
              const active = step === s.num;
              const visited = step > s.num;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6256D9] text-white shadow-sm'
                      : visited
                        ? 'bg-[#E8F9F3] text-[#0E7C61]'
                        : 'bg-[#F5F3EC] text-[#1E1B3A]/70 hover:bg-[#EFEBFD]'
                  }`}
                >
                  <span className="font-mono-num">{s.num}.</span>
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Scrollable Lesson Body */}
        <div className="p-5 sm:p-8 overflow-y-auto flex-1 space-y-6">
          {/* RUBRIQUE 1: OBJECTIF PÉDAGOGIQUE */}
          {step === 1 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EFEBFD] flex items-center justify-center text-[#6256D9]">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 1 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    Objectif pédagogique
                  </h3>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15">
                <p className="text-base sm:text-lg font-bold text-[#1E1B3A] leading-relaxed">
                  {lesson.objective}
                </p>
              </div>

              <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5]/40">
                <SaviIllustration mood="encouraging" size={48} companion={companionGender} />
                <div className="text-xs sm:text-sm text-[#1E1B3A] space-y-1">
                  <p className="font-bold">
                    {companionName} : « Aujourd’hui, nous allons avancer pas à pas pendant environ{' '}
                    {lesson.durationMinutes} minutes ! »
                  </p>
                  {lesson.tunisiaAdaptationNote && (
                    <p className="text-xs text-[#0E7C61] font-semibold">
                      Contexte Tunisie : {lesson.tunisiaAdaptationNote}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* RUBRIQUE 2: COMPÉTENCES VISÉES */}
          {step === 2 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF5DF] flex items-center justify-center text-[#D97706]">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 2 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    Compétences visées
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lesson.competenciesJson.map((comp) => (
                  <div
                    key={comp.code}
                    className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-1.5"
                  >
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFEBFD] text-[#6256D9] font-mono-num text-[11px] font-bold">
                      {comp.code}
                    </span>
                    <h4 className="font-display font-bold text-base text-[#1E1B3A]">
                      {comp.title}
                    </h4>
                    <p className="text-xs text-[#1E1B3A]/75 leading-relaxed">{comp.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* RUBRIQUE 3: PRÉREQUIS */}
          {step === 3 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E8F9F3] flex items-center justify-center text-[#0E7C61]">
                  <Compass className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 3 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    Prérequis avant de commencer
                  </h3>
                </div>
              </div>

              <p className="text-sm text-[#1E1B3A]/75">
                Vérifie que tu connais déjà ces petits points (sinon, {companionName} te les
                réexplique juste après) :
              </p>

              <ul className="space-y-2.5">
                {lesson.prerequisitesJson.map((pre) => (
                  <li
                    key={pre}
                    className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#46C7A5]/35 flex items-center gap-3 text-sm font-semibold text-[#1E1B3A]"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#46C7A5] shrink-0" />
                    <span>{pre}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* RUBRIQUE 4: EXPLICATION ADAPTÉE AU NIVEAU */}
          {step === 4 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EFEBFD] flex items-center justify-center text-[#6256D9]">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#6256D9]">Étape 4 / 10</p>
                    <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                      Explication adaptée au niveau {lesson.gradeCode}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakLesson(lesson.levelExplanation)}
                  className="px-4 py-2 rounded-full bg-[#EFEBFD] hover:bg-[#e1dafc] text-[#6256D9] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Écouter l’explication</span>
                </button>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-[#FFFDF8] border border-[#FFB84D]/45 text-base leading-relaxed text-[#1E1B3A] font-semibold">
                {lesson.levelExplanation}
              </div>

              {onAskTutor && (
                <button
                  type="button"
                  onClick={() => onAskTutor(lesson, lesson.levelExplanation)}
                  className="px-4 py-2 rounded-full bg-[#F5F3EC] border border-[#6256D9]/20 text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FFB84D]" />
                  <span>Poser une question à {companionName} IA sur cette leçon</span>
                </button>
              )}
            </section>
          )}

          {/* RUBRIQUE 5: EXEMPLE ILLUSTRÉ */}
          {step === 5 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF5DF] flex items-center justify-center text-[#B56900]">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 5 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    {lesson.illustratedExampleJson.title}
                  </h3>
                </div>
              </div>

              <p className="text-sm font-semibold text-[#1E1B3A]/80">
                {lesson.illustratedExampleJson.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {lesson.illustratedExampleJson.items.map((item, idx) => (
                  <div
                    key={item}
                    className="p-4 rounded-2xl bg-gradient-to-br from-[#EFEBFD] to-[#FFF5DF] border border-[#6256D9]/20 space-y-1.5"
                  >
                    <span className="inline-flex w-6 h-6 rounded-full bg-[#6256D9] text-white text-xs font-bold items-center justify-center font-mono-num">
                      {idx + 1}
                    </span>
                    <p className="font-display font-bold text-base text-[#1E1B3A]">{item}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs font-bold text-[#0E7C61] bg-[#E8F9F3] px-4 py-3 rounded-2xl border border-[#46C7A5]/35">
                Astuce de {companionName} : {lesson.illustratedExampleJson.caption}
              </p>
            </section>
          )}

          {/* RUBRIQUE 6: ACTIVITÉ INTERACTIVE */}
          {step === 6 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E8F9F3] flex items-center justify-center text-[#0E7C61]">
                  <PlayCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 6 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">{act.title}</h3>
                </div>
              </div>

              <p className="text-sm font-semibold text-[#1E1B3A]/85">{act.instruction}</p>

              {act.activityType === 'tap_select' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {act.items.map((item) => {
                    const selected = selectedActivityIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={activityVerified}
                        onClick={() =>
                          setSelectedActivityIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((id) => id !== item.id)
                              : [...prev, item.id],
                          )
                        }
                        className={`p-4 rounded-2xl border-2 text-left text-sm font-bold transition-all cursor-pointer ${
                          activityVerified
                            ? item.isCorrect
                              ? 'bg-[#E8F9F3] border-[#46C7A5] text-[#0E7C61]'
                              : selected
                                ? 'bg-[#FFEBEF] border-[#FF7185] text-[#1E1B3A]'
                                : 'bg-[#F5F3EC] border-[#6256D9]/10 text-[#1E1B3A]/60'
                            : selected
                              ? 'bg-[#EFEBFD] border-[#6256D9] text-[#6256D9]'
                              : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A] hover:border-[#6256D9]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {act.activityType === 'sequence_order' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {act.items.map((item) => {
                      const picked = activityOrder.includes(item.label);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={picked || activityVerified}
                          onClick={() => setActivityOrder((prev) => [...prev, item.label])}
                          className="px-4 py-2.5 rounded-full bg-[#EFEBFD] disabled:opacity-40 text-[#6256D9] font-display font-bold text-sm cursor-pointer"
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-center justify-between gap-3">
                    <span className="font-display font-bold text-lg text-[#1E1B3A]">
                      {activityOrder.length > 0 ? activityOrder.join(' + ') : 'Clique sur les syllabes…'}
                    </span>
                    {!activityVerified && activityOrder.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActivityOrder([])}
                        className="text-xs font-bold text-[#6256D9] cursor-pointer"
                      >
                        Recommencer
                      </button>
                    )}
                  </div>
                </div>
              )}

              {act.activityType === 'pair_build' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    {act.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={activityVerified}
                        onClick={() => setActivePairLabel(item.label)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left text-sm font-bold flex items-center justify-between cursor-pointer ${
                          activePairLabel === item.label
                            ? 'bg-[#EFEBFD] border-[#6256D9]'
                            : pairBuilt[item.label]
                              ? 'bg-[#E8F9F3] border-[#46C7A5]'
                              : 'bg-[#F5F3EC] border-[#6256D9]/15'
                        }`}
                      >
                        <span>{item.label}</span>
                        {pairBuilt[item.label] && (
                          <span className="text-xs text-[#0E7C61]">→ {pairBuilt[item.label]}</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {act.items.map((item) => (
                      <button
                        key={`t-${item.id}`}
                        type="button"
                        disabled={activityVerified || !activePairLabel}
                        onClick={() => {
                          if (!activePairLabel || !item.target) return;
                          setPairBuilt((prev) => ({ ...prev, [activePairLabel]: item.target! }));
                          setActivePairLabel(null);
                        }}
                        className="w-full p-3.5 rounded-2xl border-2 border-[#6256D9]/20 bg-white hover:bg-[#EFEBFD] disabled:opacity-50 text-left text-sm font-bold cursor-pointer"
                      >
                        {item.target}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {!activityVerified ? (
                  <button
                    type="button"
                    onClick={() => setActivityVerified(true)}
                    className="px-6 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
                  >
                    Vérifier l’activité
                  </button>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5] text-xs sm:text-sm font-bold text-[#0E7C61] w-full">
                    ✨ {act.feedbackSuccess}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* RUBRIQUE 7: EXERCICES PROGRESSIFS */}
          {step === 7 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 7 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    Exercices progressifs
                  </h3>
                </div>
                {progressiveDone && (
                  <span className="px-3 py-1 rounded-full bg-[#E8F9F3] text-[#0E7C61] text-xs font-bold">
                    Série terminée !
                  </span>
                )}
              </div>

              <ExerciseEngine
                exercises={progressiveExercises}
                companionGender={companionGender}
                modeLabel="Entraînement guidé"
                onAttempt={handleExerciseAttempt}
                onCompleteSet={() => {
                  setProgressiveDone(true);
                  setStep(8);
                }}
                onAskTutor={(ex) =>
                  onAskTutor?.(lesson, `${ex.prompt} (Compétence : ${ex.competencyTitle})`)
                }
              />
            </section>
          )}

          {/* RUBRIQUE 8: CORRECTION DÉTAILLÉE */}
          {step === 8 && (
            <section className="rounded-3xl bg-white border border-[#6256D9]/15 p-6 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#6256D9]">Étape 8 / 10</p>
                <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                  Correction détaillée et astuces anti-pièges
                </h3>
              </div>

              <div className="space-y-3">
                {lesson.detailedCorrectionJson.map((corr, idx) => (
                  <div
                    key={corr.stepLabel}
                    className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-1.5"
                  >
                    <p className="font-display font-bold text-sm text-[#6256D9]">
                      {idx + 1}. {corr.stepLabel}
                    </p>
                    <p className="text-sm text-[#1E1B3A] leading-relaxed">{corr.explanation}</p>
                    <p className="text-xs font-bold text-[#0E7C61]">
                      Astuce de {companionName} : {corr.tip}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* RUBRIQUE 9: ÉVALUATION FINALE */}
          {step === 9 && (
            <section className="space-y-4">
              <div className="rounded-3xl bg-white border border-[#6256D9]/15 p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">Étape 9 / 10</p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    {lesson.finalEvaluationJson.title}
                  </h3>
                  <p className="text-xs text-[#1E1B3A]/75 mt-0.5">
                    {lesson.finalEvaluationJson.summaryPrompt}
                  </p>
                </div>
                <ClipboardCheck className="w-8 h-8 text-[#6256D9] shrink-0" />
              </div>

              <ExerciseEngine
                exercises={evaluationExercises}
                companionGender={companionGender}
                modeLabel="Évaluation finale"
                onAttempt={handleExerciseAttempt}
                onCompleteSet={handleEvaluationCompleted}
                onAskTutor={(ex) => onAskTutor?.(lesson, ex.prompt)}
              />
            </section>
          )}

          {/* RUBRIQUE 10: BILAN DE MAÎTRISE & REMÉDIATION AUTOMATIQUE */}
          {step === 10 && (
            <section className="rounded-3xl bg-white border-2 border-[#46C7A5]/50 p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <SaviIllustration mood="celebrating" size={62} companion={companionGender} />
                  <div>
                    <p className="text-xs font-bold text-[#0E7C61]">Étape 10 / 10 · Bilan de maîtrise</p>
                    <h3 className="font-display font-bold text-2xl text-[#1E1B3A]">
                      {evalScore === null
                        ? 'Synthèse de la leçon'
                        : evalScore >= lesson.finalEvaluationJson.passingScore
                          ? lesson.masterySummaryJson.successMessage
                          : `Tu progresses bien ! Score : ${evalScore}%`}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF5DF] border border-[#FFB84D]/50">
                  <Star className="w-5 h-5 text-[#FFB84D] fill-[#FFB84D]" />
                  <span className="font-display font-bold text-base text-[#1E1B3A]">
                    +{lesson.masterySummaryJson.rewardStars} ⭐ · +{lesson.masterySummaryJson.rewardXp} XP
                  </span>
                </div>
              </div>

              {evalScore !== null && (
                <div className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#1E1B3A]">
                    Résultat à l’évaluation finale
                  </span>
                  <span
                    className={`font-display font-bold text-2xl font-mono-num ${
                      evalScore >= lesson.finalEvaluationJson.passingScore
                        ? 'text-[#0E7C61]'
                        : 'text-[#D97706]'
                    }`}
                  >
                    {evalScore}%
                  </span>
                </div>
              )}

              {savingEval && (
                <p className="text-xs font-semibold text-[#6256D9]">
                  Enregistrement de ton bilan dans ton suivi SAVIA…
                </p>
              )}

              <div className="p-4 rounded-2xl bg-[#EFEBFD] border border-[#6256D9]/20 space-y-1.5">
                <p className="text-xs font-bold text-[#6256D9]">Conseil de {companionName}</p>
                <p className="text-sm font-semibold text-[#1E1B3A]">
                  {lesson.masterySummaryJson.reviewAdvice}
                </p>
              </div>

              {/* Automatic Remediation Offer if weak competencies or low score */}
              {(evalWeakList.length > 0 ||
                (evalScore !== null && evalScore < lesson.finalEvaluationJson.passingScore) ||
                (latestTracking?.remediationLessons?.length ?? 0) > 0) && (
                <div className="p-5 rounded-2xl bg-[#FFEBEF] border border-[#FF7185]/45 space-y-3">
                  <div className="flex items-center gap-2 font-display font-bold text-base text-[#1E1B3A]">
                    <RefreshCw className="w-5 h-5 text-[#C83750]" />
                    <span>Remédiation ciblée recommandée automatiquement</span>
                  </div>
                  <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">
                    {companionName} a repéré une notion à consolider en douceur. Tu peux lancer un
                    atelier ciblé ou refaire l’évaluation sans pression.
                  </p>
                  {latestTracking?.remediationLessons?.[0] && onLaunchRemediationLesson && (
                    <button
                      type="button"
                      onClick={() => onLaunchRemediationLesson(latestTracking.remediationLessons[0])}
                      className="px-5 py-2.5 rounded-full bg-[#FF7185] hover:bg-[#eb5b70] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>
                        Lancer la remédiation : {latestTracking.remediationLessons[0].lessonTitle}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold cursor-pointer"
                >
                  {lesson.masterySummaryJson.nextStepLabel || 'Revenir au programme'}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Bottom Prev/Next Navigation Footer */}
        <div className="bg-white border-t border-[#6256D9]/15 px-5 sm:px-7 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={step <= 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2 rounded-full bg-[#F5F3EC] disabled:opacity-40 text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Étape précédente</span>
          </button>

          <span className="text-xs font-bold text-[#1E1B3A]/65 font-mono-num">
            Rubrique {step} / 10
          </span>

          {step < 10 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(10, s + 1))}
              className="px-5 py-2 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Étape suivante</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#46C7A5] text-[#1E1B3A] text-xs font-bold cursor-pointer"
            >
              Terminer ✓
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
