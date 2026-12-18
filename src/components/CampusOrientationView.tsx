import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  GraduationCap,
  Info,
  ListChecks,
  Route,
} from 'lucide-react';
import {
  CAMPUS_CAREERS,
  CAMPUS_FORMATIONS,
  CAMPUS_INTEREST_QUESTIONS,
  CAMPUS_ORIENTATION_CHECKLISTS,
  CAMPUS_SUBJECTS,
  computeNonDiagnosticOrientation,
  ORIENTATION_NON_DIAGNOSTIC_NOTICE,
} from '../data/campusCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type { CampusGradeCode, CampusUserState } from '../types/savia.ts';

interface CampusOrientationViewProps {
  gradeCode: CampusGradeCode;
  campusState: CampusUserState;
  onOrientationSaved: (nextState: CampusUserState) => void;
}

export const CampusOrientationView: React.FC<CampusOrientationViewProps> = ({
  gradeCode,
  campusState,
  onOrientationSaved,
}) => {
  const [subTab, setSubTab] = useState<'quiz' | 'careers' | 'formations' | 'checklist'>('quiz');
  const [answers, setAnswers] = useState<Record<string, string>>(
    campusState.orientation.answers || {},
  );
  const [savedCareers, setSavedCareers] = useState<string[]>(
    campusState.orientation.savedCareers || [],
  );
  const [checklistDone, setChecklistDone] = useState<string[]>(
    campusState.orientation.checklistDoneIds || [],
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState('');

  useEffect(() => {
    setAnswers(campusState.orientation.answers || {});
    setSavedCareers(campusState.orientation.savedCareers || []);
    setChecklistDone(campusState.orientation.checklistDoneIds || []);
  }, [campusState.orientation]);

  const localComputed =
    Object.keys(answers).length > 0 ? computeNonDiagnosticOrientation(answers) : null;

  const topAxes =
    campusState.orientation.topAxes.length > 0 &&
    JSON.stringify(answers) === JSON.stringify(campusState.orientation.answers)
      ? campusState.orientation.topAxes
      : localComputed?.topAxes || [];

  const recommendedSpecialties =
    campusState.orientation.recommendedSpecialties.length > 0 &&
    JSON.stringify(answers) === JSON.stringify(campusState.orientation.answers)
      ? campusState.orientation.recommendedSpecialties
      : localComputed?.recommendedSpecialties || [];

  const persistOrientation = async (patch: {
    answers?: Record<string, string>;
    savedCareers?: string[];
    checklistDoneIds?: string[];
  }) => {
    if (!campusState.isAuthenticated) {
      setSavedFeedback('Connectez-vous pour enregistrer durablement votre exploration.');
      return;
    }
    setSaving(true);
    setSavedFeedback('');
    try {
      const res = await authFetch('/api/campus/orientation', {
        method: 'PUT',
        body: JSON.stringify({
          gradeCode,
          answers: patch.answers ?? answers,
          savedCareers: patch.savedCareers ?? savedCareers,
          checklistDoneIds: patch.checklistDoneIds ?? checklistDone,
        }),
      });
      if (res.ok) {
        const nextState = (await res.json()) as CampusUserState;
        onOrientationSaved(nextState);
        setSavedFeedback('Exploration enregistrée dans votre profil.');
      }
    } catch {
      setSavedFeedback('Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const toggleCareerBookmark = async (careerId: string) => {
    const next = savedCareers.includes(careerId)
      ? savedCareers.filter((c) => c !== careerId)
      : [...savedCareers, careerId];
    setSavedCareers(next);
    await persistOrientation({ savedCareers: next });
  };

  const toggleChecklistItem = async (itemId: string) => {
    const next = checklistDone.includes(itemId)
      ? checklistDone.filter((id) => id !== itemId)
      : [...checklistDone, itemId];
    setChecklistDone(next);
    await persistOrientation({ checklistDoneIds: next });
  };

  const gradeChecklist = CAMPUS_ORIENTATION_CHECKLISTS[gradeCode] || CAMPUS_ORIENTATION_CHECKLISTS['4e'];

  return (
    <div className="space-y-6">
      {/* Editorial Orientation Header */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-4 flex flex-col justify-center">
          <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">
            Module d’orientation progressif · Niveau {gradeCode}
          </p>
          <h2 className="text-2xl font-bold text-slate-900">
            Découvrir les métiers, les formations et construire votre projet
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            De la découverte des secteurs au collège jusqu’aux choix de spécialités et de parcours post-Bac au lycée.
          </p>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700">
            <Info className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
            <span>{ORIENTATION_NON_DIAGNOSTIC_NOTICE}</span>
          </div>
        </div>
        <div className="lg:col-span-5 min-h-[190px] bg-slate-100">
          {!imgFailed ? (
            <img
              src="/src/assets/images/campus_orientation_horizon_1797602960971.jpg"
              alt="Horizon d’orientation académique et scientifique SAVIA Campus"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-100 to-indigo-50 flex items-center justify-center p-6">
              <Compass className="w-12 h-12 text-indigo-700" />
            </div>
          )}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'quiz', label: 'Test d’intérêts non diagnostique', Icon: Compass },
            { id: 'careers', label: `Métiers (${CAMPUS_CAREERS.length})`, Icon: Briefcase },
            { id: 'formations', label: 'Formations & Parcours universitaires', Icon: GraduationCap },
            { id: 'checklist', label: `Préparation ${gradeCode}`, Icon: ListChecks },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {savedFeedback && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
          {savedFeedback}
        </div>
      )}

      {/* 1. NON-DIAGNOSTIC INTEREST EXPLORATION */}
      {subTab === 'quiz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {CAMPUS_INTEREST_QUESTIONS.map((q, idx) => (
              <div key={q.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <p className="text-sm font-bold text-slate-900">
                  {idx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.value }))}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                          selected
                            ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              type="button"
              disabled={saving || Object.keys(answers).length === 0}
              onClick={() => persistOrientation({ answers })}
              className="px-6 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Enregistrement...' : 'Calculer et enregistrer mes pistes d’exploration'}
            </button>
          </div>

          <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-5 h-fit">
            <div>
              <h3 className="text-base font-bold text-slate-900">Synthèse indicative d’intérêts</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Outil exploratoire non diagnostique · modifiable à tout moment
              </p>
            </div>

            {topAxes.length === 0 ? (
              <p className="text-xs text-slate-600">
                Répondez aux questions ci-contre pour faire émerger des axes de curiosité et des spécialités à découvrir.
              </p>
            ) : (
              <div className="space-y-3">
                {topAxes.slice(0, 4).map((ax) => (
                  <div key={ax.axis} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                      <span>{ax.label}</span>
                      <span className="font-mono-num text-indigo-700">{ax.score}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-indigo-700 rounded-full"
                        style={{ width: `${Math.max(8, ax.score)}%` }}
                      />
                    </div>
                  </div>
                ))}

                {recommendedSpecialties.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-bold text-slate-900">
                      Spécialités lycée à explorer en priorité :
                    </p>
                    <div className="space-y-1.5">
                      {recommendedSpecialties.map((code) => {
                        const sub = CAMPUS_SUBJECTS.find((s) => s.code === code);
                        return (
                          <div
                            key={code}
                            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800"
                          >
                            {sub?.name || code}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* 2. CAREERS DISCOVERY */}
      {subTab === 'careers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CAMPUS_CAREERS.map((career) => {
            const bookmarked = savedCareers.includes(career.id);
            return (
              <article
                key={career.id}
                className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-semibold text-indigo-700">{career.sector}</span>
                    <button
                      type="button"
                      onClick={() => toggleCareerBookmark(career.id)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        bookmarked
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{bookmarked ? 'Enregistré' : 'Suivre'}</span>
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{career.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{career.summary}</p>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-slate-800">Spécialités conseillées :</p>
                    <p className="text-slate-600">{career.recommendedSpecialties.join(' · ')}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-800">Parcours type :</p>
                  <p>{career.universityPathways.join(' → ')}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 3. FORMATIONS & UNIVERSITY PATHWAYS */}
      {subTab === 'formations' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Route className="w-4 h-4 text-indigo-700" />
              <span>Architecture progressive du parcours (Tunisie & réseau AEFE / France)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              {[
                { step: '3e', title: 'Brevet & Stage', desc: 'Observation professionnelle et choix Seconde GT / Pro.' },
                { step: 'Seconde', title: 'Exploration', desc: 'SES, SNT et sélection de 3 spécialités.' },
                { step: 'Première / Term', title: 'Spécialisation', desc: 'EAF puis 2 spécialités, Philosophie & Grand Oral.' },
                { step: 'Post-Bac', title: 'Supérieur', desc: 'CPGE, Licence, BUT, Santé ou Écoles d’ingénieurs.' },
              ].map((s) => (
                <div key={s.step} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="font-mono-num text-xs font-bold text-indigo-700">{s.step}</span>
                  <p className="font-bold text-slate-900">{s.title}</p>
                  <p className="text-slate-600">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CAMPUS_FORMATIONS.map((f) => (
              <article key={f.id} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
                  <span>{f.levelAfterBac}</span>
                  <span className="text-slate-500">{f.durationLabel}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{f.description}</p>
                <ul className="space-y-1 text-xs text-slate-700 pt-1">
                  {f.keyRequirements.map((req) => (
                    <li key={req} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 4. GRADE CHECKLIST */}
      {subTab === 'checklist' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Préparation à l’orientation · Classe de {gradeCode}
              </h3>
              <p className="text-xs text-slate-600">
                Étapes concrètes recommandées cette année pour avancer sereinement.
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-700">
              {gradeChecklist.filter((i) => checklistDone.includes(i.id)).length}/{gradeChecklist.length} validées
            </span>
          </div>

          <div className="space-y-3">
            {gradeChecklist.map((item) => {
              const done = checklistDone.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`w-full text-left p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                    done
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-slate-50 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      done ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
