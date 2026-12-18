import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  FileText,
  HelpCircle,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  COMPLETE_CHAPTERS,
  GRADES,
  SUBJECTS,
  type ChapterData,
  type CycleId,
  type ExerciseItem,
} from '../data/curriculumCatalog.ts';
import type { AccountBundle } from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviaMascot } from './SaviaBrand.tsx';
import { AudioPromptPlayer, InteractiveSceneBoard } from './InteractiveExerciseVisuals.tsx';

interface ChapterWorkspaceProps {
  chapterSlug: string;
  isAuthenticated: boolean;
  account: AccountBundle | null;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onBack: () => void;
  onOpenTutor: (context: {
    gradeCode: string;
    cycle: CycleId;
    subjectName: string;
    chapterTitle: string;
    chapterSummary: string;
  }) => void;
  onRecordMistake?: (topic: string) => void;
}

const STEP_LABELS = [
  '1. Objectifs',
  '2. Diagnostic',
  '3. Leçon détaillée',
  '4. Explication simplifiée',
  '5. Schémas interactifs',
  '6. Capsule visuelle',
  '7. Exemples corrigés',
  '8. Synthèse',
  '9. Fiche révision',
  '10. Flashcards',
  '11. Quiz',
  '12. Exercices progressifs',
  '13. Exercices avancés',
  '14. Corrections',
  '15. Évaluation finale',
  '16. Compétences',
  '17. Recommandations',
];

export const ChapterWorkspace: React.FC<ChapterWorkspaceProps> = ({
  chapterSlug,
  isAuthenticated,
  account,
  onAccountUpdated,
  onBack,
  onOpenTutor,
  onRecordMistake,
}) => {
  const chapter: ChapterData =
    COMPLETE_CHAPTERS.find((c) => c.slug === chapterSlug) || COMPLETE_CHAPTERS[0];

  const gradeInfo = GRADES.find((g) => g.code === chapter.gradeCode) || GRADES[7];
  const subjectName =
    SUBJECTS.find((s) => s.code === chapter.subjectCode)?.name || chapter.subjectCode;

  const [activeStep, setActiveStep] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [orderAnswers, setOrderAnswers] = useState<Record<string, string[]>>({});
  const [matchAnswers, setMatchAnswers] = useState<Record<string, Record<string, string>>>({});
  const [hotspotAnswers, setHotspotAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [flippedCard, setFlippedCard] = useState<Record<string, boolean>>({});
  const [storyboardFrame, setStoryboardFrame] = useState<number>(0);
  const [evalTimerSec, setEvalTimerSec] = useState<number>(0);
  const [evalSubmitted, setEvalSubmitted] = useState<boolean>(false);
  const [savingMsg, setSavingMsg] = useState<string>('');

  // Interactive SVG diagram states
  const [pythA, setPythA] = useState<number>(3);
  const [pythB, setPythB] = useState<number>(4);
  const [fracNum, setFracNum] = useState<number>(3);
  const [fracDen, setFracDen] = useState<number>(5);

  useEffect(() => {
    setActiveStep(1);
    setEvalSubmitted(false);
    setEvalTimerSec(0);
    // Initialize shuffled order items for drag_drop exercises
    const initOrders: Record<string, string[]> = {};
    for (const ex of chapter.exercises) {
      if (
        (ex.questionType === 'drag_drop' || ex.questionType === 'ranking') &&
        ex.orderedItems &&
        ex.orderedItems.length > 1
      ) {
        initOrders[ex.id] = [...ex.orderedItems].reverse();
      }
    }
    setOrderAnswers(initOrders);
  }, [chapter.slug, chapter.exercises]);

  useEffect(() => {
    if (activeStep === 15 && !evalSubmitted) {
      const id = setInterval(() => setEvalTimerSec((s) => s + 1), 1000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [activeStep, evalSubmitted]);

  const evaluateExerciseCorrectness = (ex: ExerciseItem): boolean | null => {
    const qType = ex.questionType || 'mcq';
    if (qType === 'fill_blank' || qType === 'short_answer' || qType === 'math_problem') {
      const val = (textAnswers[ex.id] || '').trim().toLowerCase();
      if (!val) return null;
      const expected = (ex.expectedText || ex.options[ex.correctIndex] || '').trim().toLowerCase();
      return val === expected || val === expected.replace(' cm', '').trim();
    }
    if ((qType === 'drag_drop' || qType === 'ranking') && ex.orderedItems) {
      const current = orderAnswers[ex.id] || [];
      return (
        current.length === ex.orderedItems.length &&
        current.every((item, i) => item === ex.orderedItems![i])
      );
    }
    if (qType === 'matching' && ex.matchingPairs) {
      const map = matchAnswers[ex.id] || {};
      if (Object.keys(map).length < ex.matchingPairs.length) return null;
      return ex.matchingPairs.every((p) => map[p.left] === p.right);
    }
    if (qType === 'interactive_image') {
      const spot = hotspotAnswers[ex.id];
      if (!spot) return null;
      return spot === ex.correctHotspotId;
    }
    const sel = answers[ex.id];
    if (sel === undefined) return null;
    return sel === ex.correctIndex;
  };

  const handleCheckExercise = async (ex: ExerciseItem) => {
    const isCorrect = evaluateExerciseCorrectness(ex);
    if (isCorrect === null) return;
    setChecked((prev) => ({ ...prev, [ex.id]: true }));
    setResults((prev) => ({ ...prev, [ex.id]: isCorrect }));
    if (!isCorrect) {
      const comp = chapter.competencies.find((c) => c.code === ex.competencyCode);
      onRecordMistake?.(comp?.title || chapter.title);
    }

    if (isAuthenticated) {
      const comp =
        chapter.competencies.find((c) => c.code === ex.competencyCode) || chapter.competencies[0];
      try {
        const res = await authFetch('/api/learning/attempt', {
          method: 'POST',
          body: JSON.stringify({
            chapterSlug: chapter.slug,
            competencyCode: comp.code,
            competencyTitle: comp.title,
            isCorrect,
            xpEarned: isCorrect ? 20 : 5,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.bundle) onAccountUpdated(data.bundle);
        }
      } catch {
        // Non-blocking
      }
    }
  };

  const handleRetryExercise = (exId: string) => {
    setChecked((prev) => ({ ...prev, [exId]: false }));
    setResults((prev) => {
      const next = { ...prev };
      delete next[exId];
      return next;
    });
  };

  const moveOrderItem = (exId: string, idx: number, dir: -1 | 1) => {
    setOrderAnswers((prev) => {
      const arr = [...(prev[exId] || [])];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, [exId]: arr };
    });
  };

  const handleSubmitFinalEvaluation = async () => {
    const total = chapter.exercises.length;
    let correctCount = 0;
    for (const ex of chapter.exercises) {
      const ok = evaluateExerciseCorrectness(ex) === true;
      if (ok) correctCount++;
      setChecked((prev) => ({ ...prev, [ex.id]: true }));
      setResults((prev) => ({ ...prev, [ex.id]: ok }));
    }
    const scorePercent = Math.round((correctCount / Math.max(1, total)) * 100);
    setEvalSubmitted(true);

    if (isAuthenticated) {
      try {
        setSavingMsg('Enregistrement du bilan dans votre dossier...');
        const res = await authFetch('/api/learning/assessment', {
          method: 'POST',
          body: JSON.stringify({
            chapterSlug: chapter.slug,
            title: `Évaluation finale — ${chapter.title}`,
            scorePercent,
            totalQuestions: total,
            correctCount,
            durationSeconds: evalTimerSec,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.bundle) onAccountUpdated(data.bundle);
          setSavingMsg('Bilan enregistré dans la base SAVIA.');
        }
      } catch {
        setSavingMsg('Bilan calculé localement.');
      }
    }
  };

  const renderExerciseCard = (ex: ExerciseItem) => {
    const qType = ex.questionType || 'mcq';
    const isChecked = Boolean(checked[ex.id]);
    const isCorrect = Boolean(results[ex.id]);
    const typeLabel: Record<string, string> = {
      mcq: 'QCM',
      true_false: 'Vrai ou Faux',
      drag_drop: 'Ordre logique (Glisser / Déplacer)',
      ranking: 'Classement',
      matching: 'Association',
      fill_blank: 'Texte à trous',
      short_answer: 'Réponse courte',
      math_problem: 'Problème mathématique',
      reading_comp: 'Compréhension de texte',
      audio: 'Exercice audio',
      interactive_image: 'Image interactive',
    };

    return (
      <div
        key={ex.id}
        className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-[#1E1B3A]/65">
          <span>
            {typeLabel[qType] || 'Exercice'} · {ex.competencyCode} · Niveau {ex.difficulty}
          </span>
          <button
            onClick={() => setHintsShown((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))}
            className="text-[#6256D9] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" /> Indice
          </button>
        </div>

        {ex.readingPassage && (
          <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 text-sm italic text-[#1E1B3A] leading-relaxed">
            {ex.readingPassage}
          </div>
        )}

        {qType === 'audio' && ex.audioText && (
          <AudioPromptPlayer text={ex.audioText} lang={ex.audioLang} />
        )}

        <p className="font-bold text-[#1E1B3A] text-base">{ex.prompt}</p>

        {hintsShown[ex.id] && (
          <div className="p-3.5 rounded-xl bg-[#FFB84D]/20 border border-[#FFB84D]/50 text-xs text-[#1E1B3A]">
            <strong>Indice SAVIA :</strong> {ex.hint}
          </div>
        )}

        {/* TYPE: TEXT INPUT (fill_blank, short_answer, math_problem) */}
        {(qType === 'fill_blank' || qType === 'short_answer' || qType === 'math_problem') && (
          <div className="space-y-2">
            <input
              type="text"
              value={textAnswers[ex.id] || ''}
              onChange={(e) => setTextAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }))}
              placeholder="Saisis ta réponse ici..."
              className="w-full max-w-md px-4 py-3 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm font-semibold text-[#1E1B3A] focus:outline-none focus:border-[#6256D9]"
            />
          </div>
        )}

        {/* TYPE: DRAG & DROP / RANKING */}
        {(qType === 'drag_drop' || qType === 'ranking') && ex.orderedItems && (
          <div className="space-y-2">
            {(orderAnswers[ex.id] || []).map((item, idx) => (
              <div
                key={item}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 text-sm font-semibold text-[#1E1B3A]"
              >
                <span>
                  {idx + 1}. {item}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveOrderItem(ex.id, idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg bg-white border border-[#1E1B3A]/15 disabled:opacity-30 cursor-pointer"
                    aria-label="Monter"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOrderItem(ex.id, idx, 1)}
                    disabled={idx === (orderAnswers[ex.id] || []).length - 1}
                    className="p-1.5 rounded-lg bg-white border border-[#1E1B3A]/15 disabled:opacity-30 cursor-pointer"
                    aria-label="Descendre"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TYPE: MATCHING */}
        {qType === 'matching' && ex.matchingPairs && (
          <div className="space-y-2.5">
            {ex.matchingPairs.map((pair) => (
              <div
                key={pair.left}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center p-3 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15"
              >
                <span className="text-sm font-bold text-[#6256D9]">{pair.left}</span>
                <select
                  value={(matchAnswers[ex.id] || {})[pair.left] || ''}
                  onChange={(e) =>
                    setMatchAnswers((prev) => ({
                      ...prev,
                      [ex.id]: { ...(prev[ex.id] || {}), [pair.left]: e.target.value },
                    }))
                  }
                  className="px-3 py-2 rounded-lg border border-[#1E1B3A]/20 bg-white text-xs font-semibold text-[#1E1B3A]"
                >
                  <option value="">Choisir la correspondance...</option>
                  {ex.matchingPairs!.map((opt) => (
                    <option key={opt.right} value={opt.right}>
                      {opt.right}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* TYPE: INTERACTIVE IMAGE */}
        {qType === 'interactive_image' && ex.interactiveHotspots && (
          <InteractiveSceneBoard
            scene={ex.interactiveScene}
            hotspots={ex.interactiveHotspots}
            selectedHotspotId={hotspotAnswers[ex.id]}
            onSelectHotspot={(spotId) =>
              setHotspotAnswers((prev) => ({ ...prev, [ex.id]: spotId }))
            }
            checked={isChecked}
            correctHotspotId={ex.correctHotspotId}
          />
        )}

        {/* TYPE: MCQ / TRUE_FALSE / READING_COMP / AUDIO */}
        {(qType === 'mcq' || qType === 'true_false' || qType === 'reading_comp' || qType === 'audio') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ex.options.map((opt, idx) => {
              const isSel = answers[ex.id] === idx;
              let stateStyle = 'border-[#1E1B3A]/15 bg-[#F5F3EC] hover:border-[#6256D9]';
              if (isChecked) {
                if (idx === ex.correctIndex) {
                  stateStyle = 'border-[#46C7A5] bg-[#46C7A5]/20 font-bold';
                } else if (isSel && idx !== ex.correctIndex) {
                  stateStyle = 'border-[#FF7185] bg-[#FF7185]/15';
                }
              } else if (isSel) {
                stateStyle = 'border-[#6256D9] bg-[#6256D9]/10 font-bold';
              }

              return (
                <button
                  key={opt}
                  onClick={() => setAnswers((prev) => ({ ...prev, [ex.id]: idx }))}
                  className={`text-left px-4 py-3 rounded-xl border text-sm text-[#1E1B3A] transition-colors cursor-pointer ${stateStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCheckExercise(ex)}
              className="px-4 py-2 rounded-xl bg-[#6256D9] text-white text-xs font-bold hover:bg-[#5146c4] transition-colors cursor-pointer"
            >
              Vérifier ma réponse
            </button>
            {isChecked && (
              <button
                onClick={() => handleRetryExercise(ex.id)}
                className="px-3 py-2 rounded-xl border border-[#1E1B3A]/20 text-[#1E1B3A] text-xs font-bold hover:border-[#6256D9] cursor-pointer"
              >
                Réessayer
              </button>
            )}
          </div>

          {isChecked && (
            <div className="text-xs font-medium text-[#1E1B3A]">
              {isCorrect ? (
                <span className="text-[#46C7A5] font-bold">
                  Bravo, tu progresses ! {ex.explanation}
                </span>
              ) : (
                <span className="text-[#1E1B3A]">
                  <strong className="text-[#FF7185]">Tu progresses !</strong> Explication :{' '}
                  {ex.explanation}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const chapterProgressRows = (account?.progress || []).filter(
    (p) => p.chapterSlug === chapter.slug,
  );

  const totalScoreCalc = (() => {
    const total = chapter.exercises.length;
    const ok = chapter.exercises.filter((e) => evaluateExerciseCorrectness(e) === true).length;
    return Math.round((ok / Math.max(1, total)) * 100);
  })();

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* TOP BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#1E1B3A]/10 mb-8">
        <div>
          <button
            onClick={onBack}
            className="text-xs font-bold text-[#6256D9] hover:text-[#1E1B3A] inline-flex items-center gap-1.5 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour aux parcours
          </button>
          <div className="text-xs text-[#1E1B3A]/65 mb-1">
            {gradeInfo.brandName} · {chapter.gradeCode} · {subjectName} · {chapter.durationMinutes} min
          </div>
          <h1 className="font-display font-bold text-2xl lg:text-3xl text-[#1E1B3A]">
            {chapter.title}
          </h1>
        </div>

        <button
          onClick={() =>
            onOpenTutor({
              gradeCode: chapter.gradeCode,
              cycle: gradeInfo.cycle,
              subjectName,
              chapterTitle: chapter.title,
              chapterSummary: chapter.presentation,
            })
          }
          className="px-4 py-2.5 rounded-xl bg-[#6256D9] text-white text-xs font-bold hover:bg-[#5146c4] inline-flex items-center gap-2 self-start cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-[#FFB84D]" />
          Demander à SAVI (Tuteur IA)
        </button>
      </div>

      {/* TWO-COLUMN CHAPTER LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <div className="p-4 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm sticky top-20">
            <p className="text-xs font-bold text-[#1E1B3A]/60 mb-3">
              Parcours complet en 17 étapes
            </p>
            <div className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
              {STEP_LABELS.map((label, idx) => {
                const stepNum = idx + 1;
                const active = activeStep === stepNum;
                return (
                  <button
                    key={label}
                    onClick={() => setActiveStep(stepNum)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#6256D9] text-white'
                        : 'text-[#1E1B3A]/80 hover:bg-[#6256D9]/8'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <SaviaMascot
            cycle={gradeInfo.cycle}
            mood={activeStep >= 15 ? 'celebrating' : activeStep >= 10 ? 'thinking' : 'explaining'}
            message={`Étape ${activeStep}/17 : prends le temps de comprendre chaque étape à ton rythme.`}
          />

          {activeStep === 1 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                1. Présentation et objectifs du chapitre
              </h2>
              <p className="text-base text-[#1E1B3A]/85 leading-relaxed">{chapter.presentation}</p>
              <div>
                <h3 className="font-display font-bold text-sm text-[#6256D9] mb-3">
                  Objectifs d’apprentissage :
                </h3>
                <ul className="space-y-2.5">
                  {chapter.objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2.5 text-sm text-[#1E1B3A]">
                      <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {activeStep === 2 && (
            <section className="space-y-4">
              <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm">
                <h2 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                  2. Test diagnostique initial
                </h2>
                <p className="text-sm text-[#1E1B3A]/75">
                  Vérifie tes prérequis sans pression pour orienter la suite de ton parcours.
                </p>
              </div>
              {chapter.exercises
                .filter((e) => e.difficulty === 'diagnostic')
                .map(renderExerciseCard)}
            </section>
          )}

          {activeStep === 3 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                3. Leçon détaillée du cours
              </h2>
              {chapter.lessonDetailed.map((part) => (
                <div key={part.stepNumber} className="pb-5 border-b border-[#1E1B3A]/10 last:border-0 last:pb-0">
                  <h3 className="font-display font-bold text-lg text-[#1E1B3A] mb-2">
                    {part.title}
                  </h3>
                  <p className="text-base text-[#1E1B3A]/85 leading-relaxed">{part.content}</p>
                </div>
              ))}
            </section>
          )}

          {activeStep === 4 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-[#46C7A5]/15 border border-[#46C7A5]/35 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                4. Explications simplifiées (« En clair »)
              </h2>
              <div className="space-y-4">
                {chapter.lessonDetailed.map((part) => (
                  <div key={part.stepNumber} className="p-5 rounded-xl bg-white border border-[#46C7A5]/30">
                    <h3 className="font-display font-bold text-base text-[#6256D9] mb-1.5">
                      {part.title}
                    </h3>
                    <p className="text-base text-[#1E1B3A] leading-relaxed">{part.simplified}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeStep === 5 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                5. Illustrations et schémas interactifs
              </h2>

              {chapter.visualDiagramType === 'pythagore' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <svg viewBox="0 0 260 220" className="w-full max-w-sm mx-auto bg-[#F5F3EC] rounded-xl border border-[#6256D9]/15 p-3">
                    <polygon points="40,170 40,50 200,170" fill="#46C7A5" fillOpacity="0.25" stroke="#6256D9" strokeWidth="3" />
                    <rect x="40" y="154" width="16" height="16" fill="none" stroke="#FFB84D" strokeWidth="2.5" />
                    <text x="22" y="115" fill="#1E1B3A" fontSize="13" fontWeight="bold">a = {pythA}</text>
                    <text x="112" y="192" fill="#1E1B3A" fontSize="13" fontWeight="bold">b = {pythB}</text>
                    <text x="125" y="98" fill="#6256D9" fontSize="14" fontWeight="bold">
                      c = {Math.sqrt(pythA * pythA + pythB * pythB).toFixed(2)}
                    </text>
                  </svg>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1E1B3A] mb-1">
                        Côté AB = {pythA} cm (aire : {pythA * pythA} cm²)
                      </label>
                      <input type="range" min={2} max={12} value={pythA} onChange={(e) => setPythA(Number(e.target.value))} className="w-full accent-[#6256D9]" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E1B3A] mb-1">
                        Côté AC = {pythB} cm (aire : {pythB * pythB} cm²)
                      </label>
                      <input type="range" min={2} max={12} value={pythB} onChange={(e) => setPythB(Number(e.target.value))} className="w-full accent-[#FFB84D]" />
                    </div>
                    <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 font-mono-num text-sm">
                      BC² = {pythA}² + {pythB}² = <strong>{pythA * pythA + pythB * pythB}</strong>
                    </div>
                  </div>
                </div>
              )}

              {chapter.visualDiagramType === 'fractions' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1E1B3A] mb-1">
                        Numérateur : {fracNum}
                      </label>
                      <input type="range" min={0} max={fracDen * 2} value={fracNum} onChange={(e) => setFracNum(Number(e.target.value))} className="w-full accent-[#6256D9]" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E1B3A] mb-1">
                        Dénominateur : {fracDen}
                      </label>
                      <input type="range" min={2} max={10} value={fracDen} onChange={(e) => setFracDen(Number(e.target.value))} className="w-full accent-[#46C7A5]" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: fracDen }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-12 flex-1 min-w-[36px] rounded-xl border border-[#6256D9]/20 flex items-center justify-center text-xs font-bold ${
                          idx < fracNum ? 'bg-[#6256D9] text-white' : 'bg-[#F5F3EC] text-[#1E1B3A]/50'
                        }`}
                      >
                        1/{fracDen}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(chapter.visualDiagramType === 'argumentation' ||
                chapter.visualDiagramType === 'derivation' ||
                chapter.visualDiagramType === 'generic') && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20">
                    <p className="text-xs font-bold text-[#6256D9] mb-1">Étape A · Notion clé</p>
                    <p className="text-sm text-[#1E1B3A]">
                      {chapter.lessonDetailed[0]?.simplified || chapter.objectives[0]}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#FFB84D]/40">
                    <p className="text-xs font-bold text-[#1E1B3A] mb-1">Étape B · Méthode</p>
                    <p className="text-sm text-[#1E1B3A]">
                      {chapter.lessonDetailed[1]?.simplified || chapter.objectives[1]}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F5F3EC] border border-[#46C7A5]/40">
                    <p className="text-xs font-bold text-[#46C7A5] mb-1">Étape C · Synthèse</p>
                    <p className="text-sm text-[#1E1B3A]">{chapter.synthesisSheet[0]}</p>
                  </div>
                </div>
              )}
            </section>
          )}

          {activeStep === 6 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                  6. Capsule visuelle interactive
                </h2>
                <span className="text-xs font-mono-num font-bold text-[#6256D9]">
                  Séquence {storyboardFrame + 1} / {chapter.lessonDetailed.length}
                </span>
              </div>
              <div className="p-8 rounded-2xl bg-[#6256D9] text-white min-h-[200px] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold text-[#FFB84D] mb-2">
                    {chapter.lessonDetailed[storyboardFrame]?.title}
                  </p>
                  <p className="text-lg leading-relaxed">
                    {chapter.lessonDetailed[storyboardFrame]?.content}
                  </p>
                </div>
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/20">
                  <button
                    onClick={() =>
                      setStoryboardFrame((f) =>
                        f === 0 ? chapter.lessonDetailed.length - 1 : f - 1,
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                  >
                    Précédente
                  </button>
                  <button
                    onClick={() =>
                      setStoryboardFrame((f) => (f + 1) % chapter.lessonDetailed.length)
                    }
                    className="px-4 py-1.5 rounded-xl bg-[#FFB84D] text-[#1E1B3A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Séquence suivante
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeStep === 7 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                7. Exemples rédigés et corrigés
              </h2>
              {chapter.workedExamples.map((ex) => (
                <div key={ex.title} className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                  <h3 className="font-display font-bold text-lg text-[#1E1B3A]">{ex.title}</h3>
                  <p className="text-sm font-bold text-[#6256D9]">{ex.statement}</p>
                  <ol className="space-y-2 list-decimal list-inside text-sm text-[#1E1B3A]/85">
                    {ex.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <p className="text-sm font-bold text-[#1E1B3A] pt-2 border-t border-[#1E1B3A]/10">
                    Conclusion : {ex.conclusion}
                  </p>
                </div>
              ))}
            </section>
          )}

          {activeStep === 8 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                8. Fiche de synthèse
              </h2>
              <ul className="space-y-3">
                {chapter.synthesisSheet.map((item) => (
                  <li key={item} className="p-3.5 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 text-sm text-[#1E1B3A]">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeStep === 9 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                  9. Fiche de révision
                </h2>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl border border-[#1E1B3A]/20 text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 hover:border-[#6256D9] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimer
                </button>
              </div>
              <div className="space-y-3">
                {chapter.revisionPoints.map((pt) => (
                  <div key={pt} className="flex items-start gap-2.5 text-sm text-[#1E1B3A]">
                    <FileText className="w-4 h-4 text-[#FF7185] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeStep === 10 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                10. Flashcards de mémorisation active
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {chapter.flashcards.map((fc) => {
                  const flipped = Boolean(flippedCard[fc.id]);
                  return (
                    <button
                      key={fc.id}
                      onClick={() =>
                        setFlippedCard((prev) => ({ ...prev, [fc.id]: !prev[fc.id] }))
                      }
                      className={`text-left p-6 rounded-2xl border transition-colors min-h-[160px] flex flex-col justify-between cursor-pointer ${
                        flipped
                          ? 'bg-[#6256D9] text-white border-[#6256D9]'
                          : 'bg-white text-[#1E1B3A] border-[#6256D9]/20 hover:border-[#6256D9]'
                      }`}
                    >
                      <div className="text-xs font-bold opacity-75 inline-flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" />
                        {flipped ? 'Réponse' : 'Question (cliquer pour retourner)'}
                      </div>
                      <p className="font-display font-bold text-base my-3">
                        {flipped ? fc.back : fc.front}
                      </p>
                      <p className="text-xs opacity-80">{flipped ? `Astuce : ${fc.tip}` : 'SAVIA Flashcard'}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {(activeStep === 11 || activeStep === 12 || activeStep === 13) && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                {activeStep === 11
                  ? '11. Quiz interactif de vérification'
                  : activeStep === 12
                    ? '12. Exercices progressifs (multi-formats)'
                    : '13. Exercices avancés & problèmes'}
              </h2>
              {chapter.exercises
                .filter((e) =>
                  activeStep === 11
                    ? e.difficulty === 'diagnostic' || e.difficulty === 'progressif'
                    : activeStep === 12
                      ? e.difficulty === 'progressif'
                      : e.difficulty === 'avance' || e.difficulty === 'evaluation',
                )
                .map(renderExerciseCard)}
            </section>
          )}

          {activeStep === 14 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                14. Corrections détaillées
              </h2>
              {chapter.exercises.map((ex, i) => (
                <div key={ex.id} className="p-5 rounded-2xl bg-white border border-[#6256D9]/15 space-y-2">
                  <p className="text-xs font-bold text-[#6256D9]">
                    Exercice {i + 1} · {ex.competencyCode}
                  </p>
                  <p className="font-bold text-sm text-[#1E1B3A]">{ex.prompt}</p>
                  <p className="text-sm text-[#46C7A5] font-bold">
                    Réponse attendue : {ex.expectedText || ex.options[ex.correctIndex] || 'Voir ordre / associations'}
                  </p>
                  <p className="text-sm text-[#1E1B3A]/80">{ex.explanation}</p>
                </div>
              ))}
            </section>
          )}

          {activeStep === 15 && (
            <section className="space-y-4">
              <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                    15. Évaluation finale du chapitre
                  </h2>
                  <p className="text-sm text-[#1E1B3A]/75">
                    Réponds aux exercices puis valide ton bilan.
                  </p>
                </div>
                <div className="font-mono-num text-lg font-bold text-[#6256D9] px-4 py-2 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20">
                  {Math.floor(evalTimerSec / 60)}:{String(evalTimerSec % 60).padStart(2, '0')}
                </div>
              </div>

              {chapter.exercises.map(renderExerciseCard)}

              <div className="p-6 rounded-2xl bg-[#46C7A5]/15 border border-[#46C7A5]/35 flex flex-wrap items-center justify-between gap-4">
                <div>
                  {evalSubmitted ? (
                    <p className="font-display font-bold text-lg text-[#1E1B3A]">
                      Score obtenu : <span className="font-mono-num text-[#6256D9]">{totalScoreCalc}%</span>{' '}
                      {savingMsg && <span className="text-xs font-normal ml-2">({savingMsg})</span>}
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-[#1E1B3A]">
                      Complète les questions ci-dessus pour valider ton évaluation.
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSubmitFinalEvaluation}
                  className="px-5 py-2.5 rounded-xl bg-[#6256D9] text-white text-xs font-bold hover:bg-[#5146c4] cursor-pointer"
                >
                  Valider l’évaluation finale
                </button>
              </div>
            </section>
          )}

          {activeStep === 16 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                16. Bilan adaptatif des compétences
              </h2>
              <p className="text-sm text-[#1E1B3A]/75">
                Une compétence devient « Maîtrisée » après au moins deux réussites consécutives.
              </p>
              <div className="space-y-3">
                {chapter.competencies.map((comp) => {
                  const row = chapterProgressRows.find((p) => p.competencyCode === comp.code);
                  const statusLabel =
                    row?.status === 'mastered'
                      ? 'Maîtrisée'
                      : row?.status === 'in_progress'
                        ? 'En cours d’acquisition'
                        : 'Non abordée';
                  return (
                    <div key={comp.code} className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-num text-[#1E1B3A]/60">{comp.code}</p>
                        <p className="font-bold text-sm text-[#1E1B3A]">{comp.title}</p>
                        <p className="text-xs text-[#1E1B3A]/70">{comp.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-[#6256D9]">{statusLabel}</p>
                        <p className="text-xs font-mono-num text-[#1E1B3A]/65">
                          Score : {row?.masteryScore ?? 0}% · Essais : {row?.attemptsCount ?? 0}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeStep === 17 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                17. Recommandations personnalisées & répétition espacée
              </h2>
              <p className="text-base text-[#1E1B3A] leading-relaxed">
                {totalScoreCalc >= 80
                  ? chapter.recommendations.ifHigh
                  : totalScoreCalc >= 50
                    ? chapter.recommendations.ifMedium
                    : chapter.recommendations.ifLow}
              </p>
            </section>
          )}

          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
              disabled={activeStep === 1}
              className="px-4 py-2 rounded-xl border border-[#1E1B3A]/20 text-xs font-bold text-[#1E1B3A] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Étape précédente
            </button>
            <button
              onClick={() => setActiveStep((s) => Math.min(17, s + 1))}
              disabled={activeStep === 17}
              className="px-4 py-2 rounded-xl bg-[#6256D9] text-white text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Étape suivante <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
