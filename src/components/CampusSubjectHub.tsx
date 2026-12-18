import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Lightbulb,
  Pin,
  PinOff,
  RotateCw,
  ScrollText,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CAMPUS_SPECIALTIES,
  getCampusChapterForSubject,
  getSubjectsForCampusGrade,
} from '../data/campusCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  CampusChapterDetail,
  CampusGradeCode,
  CampusSubjectDef,
  CampusSubjectFeatureTab,
  CampusUserState,
} from '../types/savia.ts';

interface CampusSubjectHubProps {
  gradeCode: CampusGradeCode;
  campusState: CampusUserState;
  onUpdatePreferences: (patch: {
    pinnedSubjects?: string[];
    selectedSpecialties?: string[];
  }) => Promise<void>;
  onStateChanged: () => Promise<void>;
  onOpenExamCenter: (examType?: 'DNB' | 'EAF' | 'BAC') => void;
  onOpenAiCoachWithSubject: (subjectName: string, draftText?: string) => void;
  initialSubjectCode?: string | null;
}

const FEATURE_TABS: Array<{
  id: CampusSubjectFeatureTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'cours', label: 'Cours structurés', Icon: BookOpen },
  { id: 'fiches', label: 'Fiches de révision', Icon: Layers },
  { id: 'exercices', label: 'Exercices corrigés', Icon: Target },
  { id: 'quiz', label: 'Quiz', Icon: HelpCircle },
  { id: 'devoirs', label: 'Devoirs', Icon: FileText },
  { id: 'evaluations', label: 'Évaluations', Icon: ClipboardCheck },
  { id: 'annales', label: 'Annales', Icon: ScrollText },
  { id: 'examens', label: 'Préparation examens', Icon: GraduationCap },
];

export const CampusSubjectHub: React.FC<CampusSubjectHubProps> = ({
  gradeCode,
  campusState,
  onUpdatePreferences,
  onStateChanged,
  onOpenExamCenter,
  onOpenAiCoachWithSubject,
  initialSubjectCode,
}) => {
  const { commonSubjects, activeSpecialties, allAvailableSpecialties } = useMemo(
    () => getSubjectsForCampusGrade(gradeCode, campusState.preferences.selectedSpecialties),
    [gradeCode, campusState.preferences.selectedSpecialties],
  );

  const visibleSubjects = useMemo(
    () => [...commonSubjects, ...activeSpecialties],
    [commonSubjects, activeSpecialties],
  );

  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string | null>(
    initialSubjectCode || null,
  );
  const [activeTab, setActiveTab] = useState<CampusSubjectFeatureTab>('cours');

  // Interactive workspace state
  const [flippedCardIdx, setFlippedCardIdx] = useState<number | null>(null);
  const [exerciseAnswers, setExerciseAnswers] = useState<Record<string, string>>({});
  const [exerciseResults, setExerciseResults] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [evalAnswers, setEvalAnswers] = useState<Record<string, number>>({});
  const [evalResult, setEvalResult] = useState<{ scorePercent: number; saved: boolean } | null>(null);
  const [homeworkNotes, setHomeworkNotes] = useState('');
  const [savingMsg, setSavingMsg] = useState('');

  const activeSubject: CampusSubjectDef | undefined = visibleSubjects.find(
    (s) => s.code === selectedSubjectCode,
  );

  const chapter: CampusChapterDetail | null = useMemo(() => {
    if (!activeSubject) return null;
    return getCampusChapterForSubject(gradeCode, activeSubject.code);
  }, [activeSubject, gradeCode]);

  const togglePinSubject = async (code: string) => {
    const current = campusState.preferences.pinnedSubjects;
    const next = current.includes(code)
      ? current.filter((c) => c !== code)
      : [...current, code].slice(0, 6);
    await onUpdatePreferences({ pinnedSubjects: next });
  };

  const toggleSpecialty = async (code: string) => {
    const maxCount = gradeCode === 'Première' ? 3 : 2;
    const current = campusState.preferences.selectedSpecialties;
    let next: string[];
    if (current.includes(code)) {
      next = current.filter((c) => c !== code);
    } else if (current.length >= maxCount) {
      next = [...current.slice(1), code];
    } else {
      next = [...current, code];
    }
    await onUpdatePreferences({ selectedSpecialties: next });
  };

  const openSubjectWorkspace = (code: string) => {
    setSelectedSubjectCode(code);
    setActiveTab('cours');
    setFlippedCardIdx(null);
    setExerciseAnswers({});
    setExerciseResults({});
    setRevealedHints({});
    setQuizAnswers({});
    setQuizSubmitted(false);
    setEvalAnswers({});
    setEvalResult(null);
    setSavingMsg('');
  };

  const handleSubmitExercise = async (
    ex: CampusChapterDetail['correctedExercises'][number],
  ) => {
    const ans = exerciseAnswers[ex.id] || '';
    if (!ans) return;
    const isCorrect = ans.trim().toLowerCase() === ex.expectedAnswer.trim().toLowerCase();
    setExerciseResults((prev) => ({ ...prev, [ex.id]: isCorrect ? 'correct' : 'wrong' }));

    if (campusState.isAuthenticated && chapter) {
      try {
        await authFetch('/api/pedagogy/attempt', {
          method: 'POST',
          body: JSON.stringify({
            gradeCode,
            subjectCode: chapter.subjectCode,
            domainCode: 'campus',
            chapterSlug: chapter.slug,
            competencyCode: ex.competencyCode,
            competencyTitle: ex.competencyTitle,
            isCorrect,
            xpEarned: isCorrect ? 20 : 8,
          }),
        });
        await onStateChanged();
        setSavingMsg(isCorrect ? 'Compétence mise à jour (+20 XP).' : 'Tentative enregistrée.');
      } catch {
        // non-blocking
      }
    }
  };

  const handleSubmitEvaluation = async () => {
    if (!chapter) return;
    const qs = chapter.evaluationTest.questions;
    const correctCount = qs.reduce(
      (acc, q, idx) => (evalAnswers[q.id ?? String(idx)] === q.correctIndex ? acc + 1 : acc),
      0,
    );
    const scorePercent = Math.round((correctCount / Math.max(1, qs.length)) * 100);
    let saved = false;
    if (campusState.isAuthenticated) {
      try {
        const res = await authFetch('/api/pedagogy/evaluation', {
          method: 'POST',
          body: JSON.stringify({
            gradeCode,
            subjectCode: chapter.subjectCode,
            domainCode: 'campus',
            lessonSlug: chapter.slug,
            title: chapter.evaluationTest.title,
            scorePercent,
            totalQuestions: qs.length,
            correctCount,
            durationSeconds: 300,
          }),
        });
        if (res.ok) {
          saved = true;
          await onStateChanged();
        }
      } catch {
        // non-blocking
      }
    }
    setEvalResult({ scorePercent, saved });
  };

  // SUBJECT CATALOG LIST VIEW
  if (!activeSubject || !chapter) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-1">
              Espaces disciplinaires · Niveau {gradeCode}
            </p>
            <h2 className="text-2xl font-bold text-slate-900">
              Matières et spécialités applicables en {gradeCode}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Chaque matière donne accès à 8 outils complets : cours, fiches, exercices corrigés, quiz, devoirs, évaluations, annales et préparation aux examens.
            </p>
          </div>
          {campusState.isAuthenticated && (
            <span className="text-xs font-medium text-slate-500">
              {campusState.preferences.pinnedSubjects.length}/6 matières épinglées au tableau de bord
            </span>
          )}
        </div>

        {(gradeCode === 'Première' || gradeCode === 'Terminale') && allAvailableSpecialties.length > 0 && (
          <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Enseignements de spécialité ({gradeCode === 'Première' ? '3 choix actifs' : '2 choix actifs'})
                </h3>
                <p className="text-xs text-slate-600">
                  Sélectionnez vos spécialités pour adapter votre espace de révision et vos examens blancs.
                </p>
              </div>
              <span className="font-mono-num text-xs font-semibold text-indigo-700">
                {activeSpecialties.length} / {gradeCode === 'Première' ? 3 : 2} sélectionnées
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CAMPUS_SPECIALTIES.map((sp) => {
                const selected = activeSpecialties.some((a) => a.code === sp.code);
                return (
                  <button
                    key={sp.code}
                    type="button"
                    onClick={() => toggleSpecialty(sp.code)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-400'
                    }`}
                  >
                    {sp.shortLabel}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleSubjects.map((sub) => {
            const isPinned = campusState.preferences.pinnedSubjects.includes(sub.code);
            return (
              <article
                key={sub.code}
                className="rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 transition-colors p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sub.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-slate-500">
                        {sub.isSpecialty ? 'Spécialité' : 'Tronc commun'} · {gradeCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePinSubject(sub.code)}
                      title={isPinned ? 'Retirer du tableau de bord' : 'Épingler au tableau de bord'}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isPinned
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{sub.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{sub.description}</p>
                  {sub.examRelevance && (
                    <p className="text-[11px] font-medium text-indigo-700 pt-1">
                      {sub.examRelevance}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">8 modules disponibles</span>
                  <button
                    type="button"
                    onClick={() => openSubjectWorkspace(sub.code)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Ouvrir l’espace
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const subjectAssignments = campusState.teacherAssignments.filter(
    (a) =>
      a.chapterSlug.includes(activeSubject.code) ||
      a.title.toLowerCase().includes(activeSubject.shortLabel.toLowerCase()),
  );

  // INDIVIDUAL SUBJECT 8-TAB WORKSPACE
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedSubjectCode(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-slate-900 cursor-pointer mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Toutes les matières ({gradeCode})
          </button>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-500">
            <span>{activeSubject.name}</span>
            <span>·</span>
            <span>{gradeCode}</span>
            <span>·</span>
            <span>{chapter.periodLabel}</span>
            <span>·</span>
            <span className="font-mono-num">{chapter.durationMinutes} min</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{chapter.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAiCoachWithSubject(activeSubject.name)}
            className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Coach IA sur cette matière
          </button>
        </div>
      </div>

      {/* 8-Feature Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FEATURE_TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {savingMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
          {savingMsg}
        </div>
      )}

      {/* 1. COURS STRUCTURÉS */}
      {activeTab === 'cours' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-1.5">Synthèse du chapitre</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{chapter.summary}</p>
              </div>
              <div className="space-y-4 pt-3 border-t border-slate-100">
                {chapter.courseSections.map((sec) => (
                  <div key={sec.heading} className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-900">{sec.heading}</h4>
                    <p className="text-sm text-slate-700 leading-relaxed">{sec.content}</p>
                    {sec.keyFormulaOrConcept && (
                      <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-mono-num text-xs font-semibold text-indigo-800">
                        {sec.keyFormulaOrConcept}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Objectifs de maîtrise</h3>
              <ul className="space-y-2">
                {chapter.objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-3">
              <p className="text-xs font-semibold text-indigo-300">Passage à la pratique</p>
              <p className="text-sm font-semibold">
                Valide ces notions sur nos exercices corrigés étape par étape.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('exercices')}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold cursor-pointer"
              >
                Passer aux exercices corrigés
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* 2. FICHES DE RÉVISION */}
      {activeTab === 'fiches' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3">Points essentiels à retenir</h3>
              <ul className="space-y-2.5">
                {chapter.revisionSheet.essentialPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-bold text-amber-800 mb-2.5">Pièges fréquents en copie</h4>
              <ul className="space-y-2">
                {chapter.revisionSheet.commonPitfalls.map((pit) => (
                  <li key={pit} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    {pit}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Flashcards actives (cliquer pour retourner)</h3>
            {chapter.revisionSheet.flashcards.map((fc, idx) => {
              const flipped = flippedCardIdx === idx;
              return (
                <button
                  key={fc.front}
                  type="button"
                  onClick={() => setFlippedCardIdx(flipped ? null : idx)}
                  className={`w-full text-left p-5 rounded-2xl border transition-colors cursor-pointer space-y-2 ${
                    flipped
                      ? 'bg-indigo-50 border-indigo-300'
                      : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>{flipped ? 'Réponse / Méthode' : `Question clé #${idx + 1}`}</span>
                    <RotateCw className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {flipped ? fc.back : fc.front}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. EXERCICES CORRIGÉS */}
      {activeTab === 'exercices' && (
        <div className="space-y-5">
          {chapter.correctedExercises.map((ex, idx) => {
            const selected = exerciseAnswers[ex.id] || '';
            const status = exerciseResults[ex.id];
            const hintsShown = revealedHints[ex.id] || 0;
            return (
              <article key={ex.id} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-indigo-700">
                    Exercice {idx + 1} · {ex.difficulty} · {ex.competencyTitle}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHints((prev) => ({
                        ...prev,
                        [ex.id]: Math.min(ex.hints.length, (prev[ex.id] || 0) + 1),
                      }))
                    }
                    className="text-xs font-semibold text-slate-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                    Indice ({hintsShown}/{ex.hints.length})
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900">{ex.title}</h3>
                <p className="text-sm text-slate-800">{ex.prompt}</p>

                {hintsShown > 0 && (
                  <div className="space-y-1.5">
                    {ex.hints.slice(0, hintsShown).map((h, i) => (
                      <div key={h} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                        Indice {i + 1} : {h}
                      </div>
                    ))}
                  </div>
                )}

                {ex.options && ex.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ex.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setExerciseAnswers((prev) => ({ ...prev, [ex.id]: opt }))}
                        className={`p-3 rounded-xl border text-left text-xs font-medium cursor-pointer transition-colors ${
                          selected === opt
                            ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!selected}
                    onClick={() => handleSubmitExercise(ex)}
                    className="px-5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    Vérifier et voir le corrigé détaillé
                  </button>
                  {status && (
                    <span
                      className={`text-xs font-bold ${
                        status === 'correct' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {status === 'correct'
                        ? 'Réponse exacte.'
                        : `Réponse attendue : ${ex.expectedAnswer}`}
                    </span>
                  )}
                </div>

                {status && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs font-bold text-slate-900">Corrigé détaillé pas à pas :</p>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                      {ex.detailedSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 4. QUIZ */}
      {activeTab === 'quiz' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Quiz rapide de vérification</h3>
            {quizSubmitted && (
              <span className="font-mono-num text-sm font-bold text-indigo-700">
                Score :{' '}
                {chapter.quiz.reduce(
                  (acc, q) => (quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
                  0,
                )}
                /{chapter.quiz.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {chapter.quiz.map((q, qIdx) => (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const picked = quizAnswers[q.id] === oIdx;
                    let cls = 'bg-white border-slate-200 hover:border-indigo-400';
                    if (quizSubmitted) {
                      if (oIdx === q.correctIndex) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                      else if (picked) cls = 'bg-rose-50 border-rose-400 text-rose-950';
                    } else if (picked) {
                      cls = 'bg-indigo-50 border-indigo-600 text-indigo-950';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className={`p-3 rounded-xl border text-left text-xs font-medium cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-xs text-slate-700">Explication : {q.explanation}</p>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setQuizSubmitted(true)}
            className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer"
          >
            Valider le quiz
          </button>
        </div>
      )}

      {/* 5. DEVOIRS */}
      {activeTab === 'devoirs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Devoir guidé autonome</span>
              <span className="font-mono-num inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {chapter.guidedHomework.estimatedMinutes} min
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{chapter.guidedHomework.title}</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{chapter.guidedHomework.instructions}</p>
            <div className="space-y-1.5 pt-2">
              <p className="text-xs font-bold text-slate-900">Critères d’évaluation attendus :</p>
              {chapter.guidedHomework.evaluationCriteria.map((c) => (
                <div key={c} className="flex items-start gap-2 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{c}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                Brouillon de réflexion / Plan personnel
              </label>
              <textarea
                rows={4}
                value={homeworkNotes}
                onChange={(e) => setHomeworkNotes(e.target.value)}
                placeholder="Notez vos idées, formules ou votre plan avant de demander une relecture méthodologique à SAVIA IA Campus..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() => onOpenAiCoachWithSubject(activeSubject.name, homeworkNotes)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Faire relire ma démarche par SAVIA IA Campus
              </button>
            </div>
          </div>

          <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Devoirs assignés par vos enseignants</h3>
            {subjectAssignments.length === 0 ? (
              <p className="text-xs text-slate-600">
                Aucun devoir professeur en attente pour cette matière. Les travaux assignés dans vos classes apparaîtront automatiquement ici.
              </p>
            ) : (
              subjectAssignments.map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700">
                    <span>Échéance : {a.dueDate}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-600">{a.instructions}</p>
                </div>
              ))
            )}
          </aside>
        </div>
      )}

      {/* 6. ÉVALUATIONS */}
      {activeTab === 'evaluations' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">{chapter.evaluationTest.title}</h3>
              <p className="text-xs text-slate-600">
                Seuil de maîtrise : {chapter.evaluationTest.passingScore}% · Durée conseillée : {chapter.evaluationTest.durationMinutes} min
              </p>
            </div>
            {evalResult && (
              <span className="font-mono-num text-sm font-bold text-emerald-700">
                Résultat : {evalResult.scorePercent}% {evalResult.saved ? '· Enregistré' : ''}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {chapter.evaluationTest.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="text-sm font-semibold text-slate-900">
                  Question {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEvalAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                      className={`p-3 rounded-xl border text-left text-xs font-medium cursor-pointer ${
                        evalAnswers[q.id] === oIdx
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {evalResult && (
                  <p className="text-xs text-slate-700">Corrigé : {q.explanation}</p>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSubmitEvaluation}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
          >
            Soumettre l’évaluation
          </button>
        </div>
      )}

      {/* 7. ANNALES */}
      {activeTab === 'annales' && (
        <div className="space-y-4">
          {chapter.pastPapers.map((ann) => (
            <article key={ann.id} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-indigo-700">
                  {ann.sourceType === 'official_reference'
                    ? 'Référence format officiel'
                    : ann.sourceType === 'ai_generated'
                      ? 'Généré par IA (non officiel)'
                      : 'Sujet original SAVIA (non officiel)'}{' '}
                  · {ann.sessionLabel} · {ann.year}
                </span>
                <span className="font-mono-num text-slate-600">{ann.durationMinutes} min</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{ann.title}</h3>
              <p className="text-xs text-slate-600">{ann.sourceNote}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-900">Notions évaluées</p>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {ann.keyTopics.map((t) => (
                      <li key={t}>· {t}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-900">Plan de traitement recommandé</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                    {ann.methodOutline.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 8. PRÉPARATION AUX EXAMENS */}
      {activeTab === 'examens' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Préparation ciblée aux examens · {activeSubject.name}
          </h3>
          <ul className="space-y-2">
            {chapter.examTips.map((tip) => (
              <li key={tip} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800">
                {tip}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              onOpenExamCenter(
                gradeCode === 'Terminale' ? 'BAC' : gradeCode === 'Première' ? 'EAF' : 'DNB',
              )
            }
            className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer"
          >
            Ouvrir le Centre d’examens blancs chronométrés
          </button>
        </div>
      )}
    </div>
  );
};
