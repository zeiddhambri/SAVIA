import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  CAMPUS_EXAM_PAPERS,
  getSubjectsForCampusGrade,
} from '../data/campusCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  CampusExamPaper,
  CampusExamType,
  CampusGradeCode,
  CampusUserState,
} from '../types/savia.ts';

interface CampusExamCenterProps {
  gradeCode: CampusGradeCode;
  campusState: CampusUserState;
  initialExamType?: CampusExamType;
  onAttemptRecorded: () => Promise<void>;
}

const EXAM_TRACK_META: Array<{
  type: CampusExamType;
  title: string;
  subtitle: string;
  targetGrades: string;
}> = [
  {
    type: 'DNB',
    title: 'Brevet (DNB)',
    subtitle: 'Français, Mathématiques, Histoire-Géo & Sciences',
    targetGrades: '6e à 3e',
  },
  {
    type: 'EAF',
    title: 'Épreuves Anticipées (EAF)',
    subtitle: 'Commentaire, Dissertation & Oral de Première',
    targetGrades: 'Seconde & Première',
  },
  {
    type: 'BAC',
    title: 'Baccalauréat & Grand Oral',
    subtitle: 'Philosophie, Spécialités & Préparation Grand Oral',
    targetGrades: 'Terminale',
  },
];

export const CampusExamCenter: React.FC<CampusExamCenterProps> = ({
  gradeCode,
  campusState,
  initialExamType,
  onAttemptRecorded,
}) => {
  const defaultTrack: CampusExamType =
    initialExamType || (gradeCode === 'Terminale' ? 'BAC' : gradeCode === 'Première' ? 'EAF' : 'DNB');

  const [selectedTrack, setSelectedTrack] = useState<CampusExamType>(defaultTrack);
  const [aiPapers, setAiPapers] = useState<CampusExamPaper[]>([]);
  const [activePaperId, setActivePaperId] = useState<string>(CAMPUS_EXAM_PAPERS[0].id);

  // Timed simulation state
  const [simRunning, setSimRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  // AI mock generator state
  const [aiSubjectCode, setAiSubjectCode] = useState<string>('maths');
  const [aiTheme, setAiTheme] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Brevet / Bac weighted score simulator state (note out of 20 per block)
  const [simGrades, setSimGrades] = useState<Record<string, number>>({
    // Bac blocks (100 coeffs total)
    bac_cc: 14,
    bac_eaf: 13,
    bac_philo: 13,
    bac_spe1: 15,
    bac_spe2: 14,
    bac_grand_oral: 15,
    // DNB blocks (800 pts total)
    dnb_cc: 15,
    dnb_fr: 14,
    dnb_maths: 14,
    dnb_hg: 14,
    dnb_sci: 15,
    dnb_oral: 16,
  });

  const { commonSubjects, activeSpecialties } = useMemo(
    () => getSubjectsForCampusGrade(gradeCode, campusState.preferences.selectedSpecialties),
    [gradeCode, campusState.preferences.selectedSpecialties],
  );
  const availableSubjects = useMemo(
    () => [...commonSubjects, ...activeSpecialties],
    [commonSubjects, activeSpecialties],
  );

  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.some((s) => s.code === aiSubjectCode)) {
      setAiSubjectCode(availableSubjects[0].code);
    }
  }, [availableSubjects, aiSubjectCode]);

  const allPapersForTrack = useMemo(
    () => [...aiPapers, ...CAMPUS_EXAM_PAPERS].filter((p) => p.examType === selectedTrack),
    [aiPapers, selectedTrack],
  );

  const activePaper =
    allPapersForTrack.find((p) => p.id === activePaperId) || allPapersForTrack[0] || CAMPUS_EXAM_PAPERS[0];

  useEffect(() => {
    if (!simRunning || submitted) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [simRunning, submitted]);

  const startTimedSimulation = (paper: CampusExamPaper) => {
    const durationSec = paper.durationMinutes * 60;
    setActivePaperId(paper.id);
    setSimRunning(true);
    setSubmitted(false);
    setAnswers({});
    setSaveNotice('');
    setTotalSeconds(durationSec);
    setSecondsLeft(durationSec);
  };

  const handleSubmitSimulation = async () => {
    setSubmitted(true);
    const total = activePaper.questions.length || 1;
    const correctCount = activePaper.questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0,
    );
    const scorePercent = Math.round((correctCount / total) * 100);
    const elapsed = Math.max(30, totalSeconds - secondsLeft);

    if (campusState.isAuthenticated) {
      try {
        const res = await authFetch('/api/campus/exams/attempt', {
          method: 'POST',
          body: JSON.stringify({
            examType: activePaper.examType,
            gradeCode,
            subjectCode: activePaper.subjectCode,
            subjectTitle: activePaper.title,
            paperSourceType: activePaper.sourceType,
            scorePercent,
            durationSeconds: elapsed,
            totalQuestions: total,
            correctCount,
          }),
        });
        if (res.ok) {
          await onAttemptRecorded();
          setSaveNotice('Simulation enregistrée dans votre historique et vos rapports.');
        }
      } catch {
        setSaveNotice('Résultat affiché localement.');
      }
    }
  };

  const handleGenerateAiPaper = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    setAiLoading(true);
    try {
      const res = await authFetch('/api/campus/exams/generate-ai', {
        method: 'POST',
        body: JSON.stringify({
          gradeCode,
          examType: selectedTrack,
          subjectCode: aiSubjectCode,
          theme: aiTheme.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Génération IA indisponible.');
      } else if (data.paper) {
        setAiPapers((prev) => [data.paper as CampusExamPaper, ...prev]);
        setActivePaperId(data.paper.id);
        setSimRunning(false);
        setSubmitted(false);
      }
    } catch {
      setAiError('Erreur réseau lors de la génération.');
    } finally {
      setAiLoading(false);
    }
  };

  const correctCount = activePaper.questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  );
  const currentPercent = Math.round((correctCount / Math.max(1, activePaper.questions.length)) * 100);
  const currentOutOf20 = ((currentPercent / 100) * 20).toFixed(1);

  return (
    <div className="space-y-7">
      {/* Header & Track Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-1">
            Centre d’examens blancs · Distinction explicite des sources
          </p>
          <h2 className="text-2xl font-bold text-slate-900">
            Brevet (DNB), EAF & Baccalauréat
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Simulations chronométrées, corrections détaillées et suivi des résultats. Chaque sujet indique explicitement s’il provient d’un format officiel de référence ou d’une génération IA.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EXAM_TRACK_META.map((track) => {
          const active = selectedTrack === track.type;
          return (
            <button
              key={track.type}
              type="button"
              onClick={() => {
                setSelectedTrack(track.type);
                setSimRunning(false);
                setSubmitted(false);
                const first = [...aiPapers, ...CAMPUS_EXAM_PAPERS].find((p) => p.examType === track.type);
                if (first) setActivePaperId(first.id);
              }}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-indigo-400'
              }`}
            >
              <p className={`text-xs font-semibold mb-1 ${active ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {track.targetGrades}
              </p>
              <h3 className="text-base font-bold">{track.title}</h3>
              <p className={`text-xs mt-1 ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                {track.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Available papers + AI generator + Results History */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Sujets disponibles ({selectedTrack})</h3>
            <div className="space-y-2">
              {allPapersForTrack.map((paper) => {
                const isActive = paper.id === activePaper.id;
                const sourceTag =
                  paper.sourceType === 'official_reference'
                    ? 'Référence officielle'
                    : paper.sourceType === 'ai_generated'
                      ? 'Généré par IA'
                      : 'Entraînement SAVIA';
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => {
                      setActivePaperId(paper.id);
                      setSimRunning(false);
                      setSubmitted(false);
                      setSaveNotice('');
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      isActive
                        ? 'bg-indigo-50 border-indigo-600'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span
                        className={
                          paper.sourceType === 'official_reference'
                            ? 'text-emerald-700'
                            : paper.sourceType === 'ai_generated'
                              ? 'text-amber-700'
                              : 'text-indigo-700'
                        }
                      >
                        {sourceTag}
                      </span>
                      <span className="font-mono-num text-slate-500">{paper.durationMinutes} min</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900">{paper.title}</p>
                    <p className="text-[11px] text-slate-600">{paper.subjectLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional AI Mock Exam Generator (Explicitly tagged AI) */}
          <form onSubmit={handleGenerateAiPaper} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Générer un sujet blanc par IA</h3>
            </div>
            <p className="text-xs text-slate-600">
              Tout sujet généré ici est explicitement marqué « Généré par IA (non officiel) ».
            </p>
            <select
              value={aiSubjectCode}
              onChange={(e) => setAiSubjectCode(e.target.value)}
              aria-label="Matière du sujet IA"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-900"
            >
              {availableSubjects.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={aiTheme}
              onChange={(e) => setAiTheme(e.target.value)}
              placeholder="Thème ciblé (ex. probabilités, guerre froide...)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
            />
            {aiError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                {aiError}
              </p>
            )}
            <button
              type="submit"
              disabled={aiLoading}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {aiLoading ? 'Génération en cours...' : 'Créer un sujet d’entraînement IA'}
            </button>
          </form>

          {/* Persisted Exam Results */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Historique de vos simulations</h3>
            </div>
            {campusState.examAttempts.length === 0 ? (
              <p className="text-xs text-slate-600">
                Aucune simulation complétée pour le moment. Lancez un examen blanc chronométré pour suivre votre moyenne sur 20.
              </p>
            ) : (
              <div className="space-y-2">
                {campusState.examAttempts.slice(0, 5).map((att) => (
                  <div key={att.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{att.subjectTitle}</p>
                      <p className="text-[11px] text-slate-500">
                        {att.examType} · {att.paperSourceType === 'official_reference' ? 'Réf. officielle' : att.paperSourceType === 'ai_generated' ? 'Généré par IA' : 'Sujet SAVIA'}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-emerald-700 shrink-0">
                      {att.scoreOutOf20}/20
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right: Active Simulation & Detailed Corrections */}
        <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span
                  className={
                    activePaper.sourceType === 'official_reference'
                      ? 'text-emerald-700'
                      : activePaper.sourceType === 'ai_generated'
                        ? 'text-amber-700'
                        : 'text-indigo-700'
                  }
                >
                  {activePaper.sourceLabel}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600">{activePaper.subjectLabel}</span>
                {activePaper.coefficient && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono-num text-slate-600">Coeff. {activePaper.coefficient}</span>
                  </>
                )}
              </div>
              <h3 className="text-xl font-bold text-slate-900">{activePaper.title}</h3>
              <p className="text-xs text-slate-600">{activePaper.sourceDisclaimer}</p>
            </div>

            {simRunning ? (
              <div className="px-4 py-2 rounded-xl bg-slate-900 text-white font-mono-num text-sm font-bold inline-flex items-center gap-2 shrink-0">
                <Clock className="w-4 h-4 text-amber-400" />
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => startTimedSimulation(activePaper)}
                className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4" /> Lancer la simulation chronométrée
              </button>
            )}
          </div>

          {!simRunning && !submitted && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs text-slate-700">
              <GraduationCap className="w-5 h-5 text-indigo-700 shrink-0" />
              <span>
                Vous pouvez parcourir les questions en lecture libre ou cliquer sur « Lancer la simulation chronométrée » pour activer le compte à rebours et enregistrer votre note sur 20.
              </span>
            </div>
          )}

          <div className="space-y-4">
            {activePaper.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>Question {idx + 1}</span>
                  <span className="font-mono-num">{q.points} pts</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{q.prompt}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const picked = answers[q.id] === oIdx;
                    let cls = 'bg-white border-slate-200 hover:border-indigo-400 text-slate-800';
                    if (submitted) {
                      if (oIdx === q.correctIndex) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                      else if (picked) cls = 'bg-rose-50 border-rose-400 text-rose-950';
                    } else if (picked) {
                      cls = 'bg-indigo-50 border-indigo-600 text-indigo-950';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className={`p-3 rounded-xl border text-left text-xs font-medium cursor-pointer transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      {answers[q.id] === q.correctIndex ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <span>Correction détaillée</span>
                    </div>
                    <p className="text-xs text-slate-700">{q.detailedCorrection}</p>
                    <p className="text-[11px] font-medium text-indigo-700">
                      Conseil méthode : {q.methodologyTip}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmitSimulation}
                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
              >
                Terminer l’épreuve et afficher la correction
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between w-full gap-3">
                <div>
                  <p className="font-mono-num text-base font-bold text-slate-900">
                    Note estimée : {currentOutOf20} / 20 ({currentPercent}% · {correctCount}/{activePaper.questions.length})
                  </p>
                  {saveNotice && <p className="text-xs text-emerald-700">{saveNotice}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => startTimedSimulation(activePaper)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:border-indigo-400 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Recommencer une simulation
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Interactive Brevet / Baccalauréat Score & Mention Simulator */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">
              Simulateur d’objectifs · {selectedTrack === 'DNB' ? 'Brevet (DNB / 800 pts)' : 'Baccalauréat Général (100 coeffs)'}
            </p>
            <h3 className="text-lg font-bold text-slate-900">
              Estimez votre moyenne et votre mention cible
            </h3>
          </div>
          {(() => {
            const isDnb = selectedTrack === 'DNB';
            const average20 = isDnb
              ? (
                  (simGrades.dnb_cc * 400 +
                    simGrades.dnb_fr * 100 +
                    simGrades.dnb_maths * 100 +
                    simGrades.dnb_hg * 50 +
                    simGrades.dnb_sci * 50 +
                    simGrades.dnb_oral * 100) /
                  800
                )
              : (
                  (simGrades.bac_cc * 40 +
                    simGrades.bac_eaf * 10 +
                    simGrades.bac_philo * 8 +
                    simGrades.bac_spe1 * 16 +
                    simGrades.bac_spe2 * 16 +
                    simGrades.bac_grand_oral * 10) /
                  100
                );
            const mention =
              average20 >= 16
                ? 'Mention Très Bien'
                : average20 >= 14
                  ? 'Mention Bien'
                  : average20 >= 12
                    ? 'Mention Assez Bien'
                    : average20 >= 10
                      ? 'Admis'
                      : 'En progression vers l’objectif';
            return (
              <div className="text-right">
                <p className="font-mono-num text-xl font-bold text-indigo-700">
                  {average20.toFixed(2)} / 20
                  {isDnb ? ` (${Math.round((average20 / 20) * 800)} / 800 pts)` : ''}
                </p>
                <p className="text-xs font-semibold text-emerald-700">{mention}</p>
              </div>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(selectedTrack === 'DNB'
            ? [
                { key: 'dnb_cc', label: 'Contrôle continu (Socle · 400 pts)' },
                { key: 'dnb_fr', label: 'Épreuve de Français (100 pts)' },
                { key: 'dnb_maths', label: 'Épreuve de Mathématiques (100 pts)' },
                { key: 'dnb_hg', label: 'Histoire-Géo & EMC (50 pts)' },
                { key: 'dnb_sci', label: 'Sciences : SVT / PC / Tech (50 pts)' },
                { key: 'dnb_oral', label: 'Soutenance Orale (100 pts)' },
              ]
            : [
                { key: 'bac_cc', label: 'Contrôle continu (Coeff. 40)' },
                { key: 'bac_eaf', label: 'Français EAF écrit + oral (Coeff. 10)' },
                { key: 'bac_philo', label: 'Philosophie (Coeff. 8)' },
                { key: 'bac_spe1', label: 'Spécialité 1 (Coeff. 16)' },
                { key: 'bac_spe2', label: 'Spécialité 2 (Coeff. 16)' },
                { key: 'bac_grand_oral', label: 'Grand Oral (Coeff. 10)' },
              ]
          ).map((item) => (
            <div key={item.key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>{item.label}</span>
                <span className="font-mono-num text-indigo-700">{simGrades[item.key]}/20</span>
              </div>
              <input
                type="range"
                min={6}
                max={20}
                step={0.5}
                value={simGrades[item.key]}
                onChange={(e) =>
                  setSimGrades((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                }
                aria-label={item.label}
                className="w-full accent-indigo-700 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
