import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, GraduationCap, Play } from 'lucide-react';
import { EXAM_TRACKS, type ExamTrack } from '../data/curriculumCatalog.ts';

interface ExamPrepViewProps {
  onOpenCampusExams?: () => void;
}

export const ExamPrepView: React.FC<ExamPrepViewProps> = ({ onOpenCampusExams }) => {
  const [selectedTrack, setSelectedTrack] = useState<ExamTrack>(EXAM_TRACKS[1]);
  const [simActive, setSimActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!simActive || submitted) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [simActive, submitted]);

  const startSimulation = (track: ExamTrack) => {
    setSelectedTrack(track);
    setSimActive(true);
    setSubmitted(false);
    setAnswers({});
    setSecondsLeft(track.durationMinutes * 60);
  };

  const score = selectedTrack.sampleQuestions.reduce(
    (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
    0,
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-bold text-[#6256D9] mb-1.5">
          Sujets d’entraînement originaux & simulations chronométrées
        </p>
        <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
          Préparation aux examens
        </h1>
        <p className="text-sm text-[#1E1B3A]/75 mt-1 max-w-2xl">
          Évaluations de primaire, entrée en 6e, Diplôme National du Brevet, Épreuves anticipées de
          français et Baccalauréat Général.
        </p>
        {onOpenCampusExams && (
          <div className="mt-4 p-4 rounded-2xl bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-indigo-300">
                SAVIA Campus · Centre d’examens Collège &amp; Lycée
              </p>
              <p className="text-sm font-bold">
                Accédez au simulateur de moyenne Brevet/Bac, à la distinction officiel vs IA et au suivi des scores
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCampusExams}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Ouvrir Examens SAVIA Campus
            </button>
          </div>
        )}
      </div>

      {/* TRACK CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {EXAM_TRACKS.map((track) => {
          const active = selectedTrack.id === track.id;
          return (
            <button
              key={track.id}
              onClick={() => {
                setSelectedTrack(track);
                setSimActive(false);
                setSubmitted(false);
              }}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between shadow-sm ${
                active
                  ? 'bg-[#6256D9] text-white border-[#6256D9]'
                  : 'bg-white text-[#1E1B3A] border-[#6256D9]/15 hover:border-[#6256D9]'
              }`}
            >
              <div>
                <p className={`text-xs font-bold mb-1.5 ${active ? 'text-[#FFB84D]' : 'text-[#6256D9]'}`}>
                  {track.gradeLabel} · {track.durationMinutes} min
                </p>
                <h2 className="font-display font-bold text-base mb-2">{track.title}</h2>
                <p className={`text-xs leading-relaxed ${active ? 'text-white/85' : 'text-[#1E1B3A]/70'}`}>
                  {track.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-current/15 text-xs font-semibold inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" /> Ouvrir le parcours
              </div>
            </button>
          );
        })}
      </div>

      {/* TRACK DETAIL & SIMULATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 p-6 lg:p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                {selectedTrack.title}
              </h2>
              <p className="text-xs text-[#1E1B3A]/65 mt-1">
                Sujet d’entraînement original SAVIA · {selectedTrack.gradeLabel}
              </p>
            </div>
            {simActive ? (
              <div className="px-4 py-2 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/20 font-mono-num text-base font-bold text-[#1E1B3A] inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FFB84D]" />
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </div>
            ) : (
              <button
                onClick={() => startSimulation(selectedTrack)}
                className="px-5 py-2.5 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" /> Lancer la simulation chronométrée
              </button>
            )}
          </div>

          <div className="space-y-5">
            {selectedTrack.sampleQuestions.map((q, qIdx) => (
              <div key={q.prompt} className="p-5 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10 space-y-3">
                <p className="font-semibold text-sm text-[#1E1B3A]">
                  Question {qIdx + 1}. {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isSel = answers[qIdx] === oIdx;
                    let cls = 'border-[#6256D9]/15 bg-white hover:border-[#6256D9]';
                    if (submitted) {
                      if (oIdx === q.correctIndex) cls = 'border-[#46C7A5] bg-[#46C7A5]/15 font-semibold';
                      else if (isSel) cls = 'border-[#FF7185] bg-[#FF7185]/15';
                    } else if (isSel) {
                      cls = 'border-[#6256D9] bg-[#6256D9]/10 font-semibold';
                    }
                    return (
                      <button
                        key={opt}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs text-[#1E1B3A] cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="text-xs text-[#1E1B3A]/85 pt-1">
                    <strong className="text-[#46C7A5]">Corrigé détaillé :</strong> {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {submitted ? (
              <p className="font-display font-bold text-base text-[#1E1B3A] inline-flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#46C7A5]" />
                Tu progresses ! Résultat : <span className="font-mono-num">{score} / {selectedTrack.sampleQuestions.length}</span>
              </p>
            ) : (
              <span className="text-xs text-[#1E1B3A]/65">
                Réponds à toutes les questions pour afficher le corrigé détaillé.
              </span>
            )}
            <button
              onClick={() => setSubmitted(true)}
              className="px-5 py-2.5 rounded-xl bg-[#1E1B3A] text-white text-xs font-semibold hover:bg-[#1E1B3A]/90 cursor-pointer"
            >
              Corriger ma copie
            </button>
          </div>
        </div>

        <aside className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5 self-start">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6256D9]">
            <Calendar className="w-4 h-4" />
            <span>Calendrier de révision conseillé</span>
          </div>
          <div className="space-y-3">
            {selectedTrack.revisionCalendar.map((item) => (
              <div key={item.week} className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/10">
                <p className="text-xs font-bold text-[#1E1B3A] mb-1">{item.week}</p>
                <p className="text-xs text-[#1E1B3A]/75">{item.focus}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
