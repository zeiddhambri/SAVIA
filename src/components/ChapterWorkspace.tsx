import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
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
}) => {
  const chapter: ChapterData =
    COMPLETE_CHAPTERS.find((c) => c.slug === chapterSlug) || COMPLETE_CHAPTERS[0];

  const gradeInfo = GRADES.find((g) => g.code === chapter.gradeCode) || GRADES[7];
  const subjectName =
    SUBJECTS.find((s) => s.code === chapter.subjectCode)?.name || chapter.subjectCode;

  const [activeStep, setActiveStep] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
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
  }, [chapter.slug]);

  useEffect(() => {
    if (activeStep === 15 && !evalSubmitted) {
      const id = setInterval(() => setEvalTimerSec((s) => s + 1), 1000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [activeStep, evalSubmitted]);

  const handleCheckExercise = async (ex: ExerciseItem) => {
    const selected = answers[ex.id];
    if (selected === undefined) return;
    setChecked((prev) => ({ ...prev, [ex.id]: true }));
    const isCorrect = selected === ex.correctIndex;

    if (isAuthenticated) {
      const comp = chapter.competencies.find((c) => c.code === ex.competencyCode) ||
        chapter.competencies[0];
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
        // Non-blocking: exercise feedback stays visible locally
      }
    }
  };

  const handleSubmitFinalEvaluation = async () => {
    const total = chapter.exercises.length;
    let correctCount = 0;
    for (const ex of chapter.exercises) {
      if (answers[ex.id] === ex.correctIndex) correctCount++;
      setChecked((prev) => ({ ...prev, [ex.id]: true }));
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
          setSavingMsg('Bilan enregistré dans PostgreSQL.');
        }
      } catch {
        setSavingMsg('Bilan calculé localement.');
      }
    }
  };

  const renderExerciseCard = (ex: ExerciseItem) => {
    const selected = answers[ex.id];
    const isChecked = Boolean(checked[ex.id]);
    const isCorrect = isChecked && selected === ex.correctIndex;

    return (
      <div key={ex.id} className="p-5 rounded-xl bg-white border border-[#0B2D5B]/12 space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#0B2D5B]/65">
          <span>
            Compétence : {ex.competencyCode} · Niveau {ex.difficulty}
          </span>
          <button
            onClick={() => setHintsShown((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))}
            className="text-[#00B4A6] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" /> Indice
          </button>
        </div>

        <p className="font-semibold text-[#0B2D5B] text-base">{ex.prompt}</p>

        {hintsShown[ex.id] && (
          <div className="p-3 rounded-lg bg-[#F4C430]/15 border border-[#F4C430]/40 text-xs text-[#0B2D5B]">
            <strong>Indice SAVIA :</strong> {ex.hint}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ex.options.map((opt, idx) => {
            const isSel = selected === idx;
            let stateStyle = 'border-[#0B2D5B]/15 bg-[#FFFDF7] hover:border-[#00B4A6]';
            if (isChecked) {
              if (idx === ex.correctIndex) {
                stateStyle = 'border-[#00B4A6] bg-[#D6F5E3]/60 font-semibold';
              } else if (isSel && idx !== ex.correctIndex) {
                stateStyle = 'border-[#FF8C42] bg-[#FF8C42]/15';
              }
            } else if (isSel) {
              stateStyle = 'border-[#0B2D5B] bg-[#0B2D5B]/5 font-semibold';
            }

            return (
              <button
                key={opt}
                onClick={() => setAnswers((prev) => ({ ...prev, [ex.id]: idx }))}
                className={`text-left px-4 py-3 rounded-xl border text-sm text-[#0B2D5B] transition-colors cursor-pointer ${stateStyle}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            onClick={() => handleCheckExercise(ex)}
            disabled={selected === undefined}
            className="px-4 py-2 rounded-lg bg-[#00B4A6] disabled:opacity-40 text-white text-xs font-semibold hover:bg-[#009b8f] transition-colors cursor-pointer"
          >
            Vérifier ma réponse
          </button>

          {isChecked && (
            <div className="text-xs font-medium text-[#0B2D5B]">
              {isCorrect ? (
                <span className="text-[#00B4A6] font-bold">
                  Bravo, tu progresses ! {ex.explanation}
                </span>
              ) : (
                <span className="text-[#0B2D5B]">
                  <strong className="text-[#FF8C42]">Tu progresses !</strong> Astuce :{' '}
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
    const ok = chapter.exercises.filter((e) => answers[e.id] === e.correctIndex).length;
    return Math.round((ok / Math.max(1, total)) * 100);
  })();

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* TOP BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#0B2D5B]/10 mb-8">
        <div>
          <button
            onClick={onBack}
            className="text-xs font-semibold text-[#00B4A6] hover:text-[#0B2D5B] inline-flex items-center gap-1.5 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour aux parcours
          </button>
          <div className="text-xs text-[#0B2D5B]/65 mb-1">
            {gradeInfo.brandName} · {chapter.gradeCode} · {subjectName} · {chapter.durationMinutes} min
          </div>
          <h1 className="font-display font-extrabold text-2xl lg:text-3xl text-[#0B2D5B]">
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
          className="px-4 py-2.5 rounded-xl bg-[#0B2D5B] text-white text-xs font-semibold hover:bg-[#0B2D5B]/90 inline-flex items-center gap-2 self-start cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-[#F4C430]" />
          Poser une question à SAVIA IA
        </button>
      </div>

      {/* TWO-COLUMN CHAPTER LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT: 17-STEP SIDEBAR */}
        <aside className="lg:col-span-3">
          <div className="p-4 rounded-2xl bg-white border border-[#0B2D5B]/12 sticky top-20">
            <p className="text-xs font-bold text-[#0B2D5B]/60 mb-3">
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
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00B4A6] text-white'
                        : 'text-[#0B2D5B]/80 hover:bg-[#0B2D5B]/5'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RIGHT: ACTIVE STEP VIEWPORT */}
        <main className="lg:col-span-9 space-y-6">
          <SaviaMascot
            cycle={gradeInfo.cycle}
            message={`Étape ${activeStep}/17 : prends le temps de comprendre chaque étape à ton rythme.`}
          />

          {/* STEP 1: PRÉSENTATION & OBJECTIFS */}
          {activeStep === 1 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                1. Présentation et objectifs du chapitre
              </h2>
              <p className="text-base text-[#0B2D5B]/85 leading-relaxed">{chapter.presentation}</p>
              <div>
                <h3 className="font-display font-bold text-sm text-[#00B4A6] mb-3">
                  Ce que tu vas maîtriser :
                </h3>
                <ul className="space-y-2.5">
                  {chapter.objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2.5 text-sm text-[#0B2D5B]">
                      <CheckCircle2 className="w-4 h-4 text-[#00B4A6] shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* STEP 2: TEST DIAGNOSTIQUE */}
          {activeStep === 2 && (
            <section className="space-y-4">
              <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12">
                <h2 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                  2. Test diagnostique initial
                </h2>
                <p className="text-sm text-[#0B2D5B]/75">
                  Ce mini-diagnostic vérifie tes prérequis sans aucune pression pour adapter tes
                  prochains exercices.
                </p>
              </div>
              {chapter.exercises
                .filter((e) => e.difficulty === 'diagnostic')
                .map(renderExerciseCard)}
            </section>
          )}

          {/* STEP 3: LEÇON DÉTAILLÉE */}
          {activeStep === 3 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                3. Leçon détaillée du cours
              </h2>
              {chapter.lessonDetailed.map((part) => (
                <div key={part.stepNumber} className="pb-5 border-b border-[#0B2D5B]/10 last:border-0 last:pb-0">
                  <h3 className="font-display font-bold text-lg text-[#0B2D5B] mb-2">
                    {part.title}
                  </h3>
                  <p className="text-base text-[#0B2D5B]/85 leading-relaxed">{part.content}</p>
                </div>
              ))}
            </section>
          )}

          {/* STEP 4: EXPLICATIONS SIMPLIFIÉES */}
          {activeStep === 4 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-[#D6F5E3]/30 border border-[#00B4A6]/30 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                4. Explications simplifiées (« En clair »)
              </h2>
              <p className="text-sm text-[#0B2D5B]/75">
                L’essentiel expliqué avec des mots simples et des repères visuels concrets.
              </p>
              <div className="space-y-4">
                {chapter.lessonDetailed.map((part) => (
                  <div key={part.stepNumber} className="p-5 rounded-xl bg-white border border-[#00B4A6]/20">
                    <h3 className="font-display font-bold text-base text-[#00B4A6] mb-1.5">
                      {part.title}
                    </h3>
                    <p className="text-base text-[#0B2D5B] leading-relaxed">{part.simplified}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* STEP 5: ILLUSTRATIONS ET SCHÉMAS INTERACTIFS */}
          {activeStep === 5 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-6">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                5. Illustrations et schémas interactifs
              </h2>

              {chapter.visualDiagramType === 'pythagore' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <svg viewBox="0 0 260 220" className="w-full max-w-sm mx-auto bg-[#FFFDF7] rounded-xl border border-[#0B2D5B]/10 p-3">
                    <polygon points="40,170 40,50 200,170" fill="#D6F5E3" stroke="#0B2D5B" strokeWidth="3" />
                    <rect x="40" y="154" width="16" height="16" fill="none" stroke="#FF8C42" strokeWidth="2.5" />
                    <text x="22" y="115" fill="#0B2D5B" fontSize="13" fontWeight="bold">a = {pythA}</text>
                    <text x="112" y="192" fill="#0B2D5B" fontSize="13" fontWeight="bold">b = {pythB}</text>
                    <text x="125" y="98" fill="#00B4A6" fontSize="14" fontWeight="bold">
                      c = {Math.sqrt(pythA * pythA + pythB * pythB).toFixed(2)}
                    </text>
                  </svg>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                        Côté AB = {pythA} cm (aire du carré : {pythA * pythA} cm²)
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={12}
                        value={pythA}
                        onChange={(e) => setPythA(Number(e.target.value))}
                        className="w-full accent-[#00B4A6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                        Côté AC = {pythB} cm (aire du carré : {pythB * pythB} cm²)
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={12}
                        value={pythB}
                        onChange={(e) => setPythB(Number(e.target.value))}
                        className="w-full accent-[#FF8C42]"
                      />
                    </div>
                    <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/12 font-mono-num text-sm">
                      BC² = {pythA}² + {pythB}² = {pythA * pythA} + {pythB * pythB} ={' '}
                      <strong>{pythA * pythA + pythB * pythB}</strong>
                    </div>
                  </div>
                </div>
              )}

              {chapter.visualDiagramType === 'fractions' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                        Numérateur (parts coloriées) : {fracNum}
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={fracDen * 2}
                        value={fracNum}
                        onChange={(e) => setFracNum(Number(e.target.value))}
                        className="w-full accent-[#00B4A6]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">
                        Dénominateur (parts égales par unité) : {fracDen}
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={10}
                        value={fracDen}
                        onChange={(e) => setFracDen(Number(e.target.value))}
                        className="w-full accent-[#0B2D5B]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: fracDen }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-12 flex-1 min-w-[36px] rounded-lg border border-[#0B2D5B]/20 flex items-center justify-center text-xs font-bold ${
                          idx < fracNum ? 'bg-[#00B4A6] text-white' : 'bg-[#FFFDF7] text-[#0B2D5B]/50'
                        }`}
                      >
                        1/{fracDen}
                      </div>
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-[#0B2D5B]">
                    Fraction représentée : <span className="font-mono-num">{fracNum}/{fracDen}</span>{' '}
                    ({fracNum < fracDen ? 'inférieure à 1' : fracNum === fracDen ? 'égale à 1' : 'supérieure à 1'}).
                  </p>
                </div>
              )}

              {(chapter.visualDiagramType === 'argumentation' ||
                chapter.visualDiagramType === 'derivation' ||
                chapter.visualDiagramType === 'generic') && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#00B4A6]/30">
                    <p className="text-xs font-bold text-[#00B4A6] mb-1">Étape A · Notion clé</p>
                    <p className="text-sm text-[#0B2D5B]">
                      {chapter.lessonDetailed[0]?.simplified || chapter.objectives[0]}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#FF8C42]/30">
                    <p className="text-xs font-bold text-[#FF8C42] mb-1">Étape B · Méthode</p>
                    <p className="text-sm text-[#0B2D5B]">
                      {chapter.lessonDetailed[1]?.simplified || chapter.objectives[1]}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/20">
                    <p className="text-xs font-bold text-[#0B2D5B] mb-1">Étape C · Conclusion</p>
                    <p className="text-sm text-[#0B2D5B]">
                      {chapter.synthesisSheet[0]}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* STEP 6: CAPSULE VISUELLE PÉDAGOGIQUE */}
          {activeStep === 6 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                    6. Capsule visuelle interactive (séquence guidée)
                  </h2>
                  <p className="text-xs text-[#0B2D5B]/65 mt-1">
                    Aucune vidéo externe cassée : parcours visuel étape par étape.
                  </p>
                </div>
                <span className="text-xs font-mono-num font-bold text-[#00B4A6]">
                  Séquence {storyboardFrame + 1} / {chapter.lessonDetailed.length}
                </span>
              </div>

              <div className="p-8 rounded-2xl bg-[#0B2D5B] text-white min-h-[200px] flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#F4C430] mb-2">
                    {chapter.lessonDetailed[storyboardFrame]?.title}
                  </p>
                  <p className="text-lg leading-relaxed">
                    {chapter.lessonDetailed[storyboardFrame]?.content}
                  </p>
                </div>
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/15">
                  <button
                    onClick={() =>
                      setStoryboardFrame((f) =>
                        f === 0 ? chapter.lessonDetailed.length - 1 : f - 1,
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                  >
                    Séquence précédente
                  </button>
                  <button
                    onClick={() =>
                      setStoryboardFrame((f) => (f + 1) % chapter.lessonDetailed.length)
                    }
                    className="px-4 py-1.5 rounded-lg bg-[#00B4A6] hover:bg-[#009b8f] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Séquence suivante
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* STEP 7: EXEMPLES CORRIGÉS */}
          {activeStep === 7 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                7. Exemples rédigés et corrigés
              </h2>
              {chapter.workedExamples.map((ex) => (
                <div key={ex.title} className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-3">
                  <h3 className="font-display font-bold text-lg text-[#0B2D5B]">{ex.title}</h3>
                  <p className="text-sm font-semibold text-[#00B4A6]">{ex.statement}</p>
                  <ol className="space-y-2 list-decimal list-inside text-sm text-[#0B2D5B]/85">
                    {ex.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <p className="text-sm font-bold text-[#0B2D5B] pt-2 border-t border-[#0B2D5B]/10">
                    Conclusion : {ex.conclusion}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* STEP 8: FICHE DE SYNTHÈSE */}
          {activeStep === 8 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                8. Fiche de synthèse du chapitre
              </h2>
              <ul className="space-y-3">
                {chapter.synthesisSheet.map((item) => (
                  <li key={item} className="p-3.5 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 text-sm text-[#0B2D5B]">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* STEP 9: FICHE DE RÉVISION */}
          {activeStep === 9 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                  9. Fiche de révision avant contrôle
                </h2>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-lg border border-[#0B2D5B]/20 text-xs font-semibold text-[#0B2D5B] inline-flex items-center gap-1.5 hover:border-[#0B2D5B] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimer la fiche
                </button>
              </div>
              <div className="space-y-3">
                {chapter.revisionPoints.map((pt) => (
                  <div key={pt} className="flex items-start gap-2.5 text-sm text-[#0B2D5B]">
                    <FileText className="w-4 h-4 text-[#FF8C42] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* STEP 10: FLASHCARDS */}
          {activeStep === 10 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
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
                          ? 'bg-[#0B2D5B] text-white border-[#0B2D5B]'
                          : 'bg-white text-[#0B2D5B] border-[#0B2D5B]/15 hover:border-[#00B4A6]'
                      }`}
                    >
                      <div className="text-xs font-semibold opacity-70 inline-flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" />
                        {flipped ? 'Réponse (cliquer pour retourner)' : 'Question (cliquer pour révéler)'}
                      </div>
                      <p className="font-display font-bold text-base my-3">
                        {flipped ? fc.back : fc.front}
                      </p>
                      <p className="text-xs opacity-75">{flipped ? `Astuce : ${fc.tip}` : 'SAVIA Flashcard'}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEPS 11, 12, 13: QUIZ, EXERCICES PROGRESSIFS, EXERCICES AVANCÉS */}
          {(activeStep === 11 || activeStep === 12 || activeStep === 13) && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                {activeStep === 11
                  ? '11. Quiz interactif de vérification'
                  : activeStep === 12
                    ? '12. Exercices progressifs guidés'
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

          {/* STEP 14: CORRECTIONS DÉTAILLÉES */}
          {activeStep === 14 && (
            <section className="space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                14. Corrections détaillées de tous les exercices
              </h2>
              {chapter.exercises.map((ex, i) => (
                <div key={ex.id} className="p-5 rounded-xl bg-white border border-[#0B2D5B]/12 space-y-2">
                  <p className="text-xs font-semibold text-[#00B4A6]">
                    Exercice {i + 1} · {ex.competencyCode}
                  </p>
                  <p className="font-semibold text-sm text-[#0B2D5B]">{ex.prompt}</p>
                  <p className="text-sm text-[#0B2D5B]/85">
                    <strong>Réponse attendue :</strong> {ex.options[ex.correctIndex]}
                  </p>
                  <p className="text-sm text-[#0B2D5B]/75">{ex.explanation}</p>
                </div>
              ))}
            </section>
          )}

          {/* STEP 15: ÉVALUATION FINALE CHRONOMÉTRÉE */}
          {activeStep === 15 && (
            <section className="space-y-4">
              <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                    15. Évaluation finale du chapitre
                  </h2>
                  <p className="text-sm text-[#0B2D5B]/75">
                    Valide l’ensemble des questions puis enregistre ton bilan dans ton espace.
                  </p>
                </div>
                <div className="font-mono-num text-lg font-bold text-[#0B2D5B] px-4 py-2 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/15">
                  {Math.floor(evalTimerSec / 60)}:{String(evalTimerSec % 60).padStart(2, '0')}
                </div>
              </div>

              {chapter.exercises.map(renderExerciseCard)}

              <div className="p-6 rounded-2xl bg-[#D6F5E3]/35 border border-[#00B4A6]/30 flex flex-wrap items-center justify-between gap-4">
                <div>
                  {evalSubmitted ? (
                    <p className="font-display font-bold text-lg text-[#0B2D5B]">
                      Score obtenu : <span className="font-mono-num text-[#00B4A6]">{totalScoreCalc}%</span>{' '}
                      {savingMsg && <span className="text-xs font-normal ml-2">({savingMsg})</span>}
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-[#0B2D5B]">
                      Sélectionne une réponse pour chaque question puis valide ton évaluation.
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSubmitFinalEvaluation}
                  className="px-5 py-2.5 rounded-xl bg-[#0B2D5B] text-white text-sm font-semibold hover:bg-[#0B2D5B]/90 cursor-pointer"
                >
                  Valider l’évaluation finale
                </button>
              </div>
            </section>
          )}

          {/* STEP 16: BILAN DES COMPÉTENCES */}
          {activeStep === 16 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                16. Bilan adaptatif des compétences
              </h2>
              <p className="text-sm text-[#0B2D5B]/75">
                Règle pédagogique SAVIA : une compétence devient « Maîtrisée » uniquement après au
                moins deux réussites consécutives (jamais sur un seul exercice).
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
                    <div key={comp.code} className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-num text-[#0B2D5B]/60">{comp.code}</p>
                        <p className="font-semibold text-sm text-[#0B2D5B]">{comp.title}</p>
                        <p className="text-xs text-[#0B2D5B]/70">{comp.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-[#00B4A6]">{statusLabel}</p>
                        <p className="text-xs font-mono-num text-[#0B2D5B]/65">
                          Score : {row?.masteryScore ?? 0}% · Essais : {row?.attemptsCount ?? 0}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 17: RECOMMANDATIONS PERSONNALISÉES */}
          {activeStep === 17 && (
            <section className="p-6 lg:p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-5">
              <h2 className="font-display font-bold text-2xl text-[#0B2D5B]">
                17. Recommandations personnalisées & répétition espacée
              </h2>
              <p className="text-base text-[#0B2D5B] leading-relaxed">
                {totalScoreCalc >= 80
                  ? chapter.recommendations.ifHigh
                  : totalScoreCalc >= 50
                    ? chapter.recommendations.ifMedium
                    : chapter.recommendations.ifLow}
              </p>
              <div className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 text-sm text-[#0B2D5B]/80">
                Prochaine révision conseillée par le moteur adaptatif :{' '}
                <strong>dans 3 jours</strong> via les flashcards et 2 exercices ciblés.
              </div>
            </section>
          )}

          {/* FOOTER STEP NAVIGATION */}
          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
              disabled={activeStep === 1}
              className="px-4 py-2 rounded-xl border border-[#0B2D5B]/20 text-xs font-semibold text-[#0B2D5B] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Étape précédente
            </button>
            <button
              onClick={() => setActiveStep((s) => Math.min(17, s + 1))}
              disabled={activeStep === 17}
              className="px-4 py-2 rounded-xl bg-[#00B4A6] text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Étape suivante <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
