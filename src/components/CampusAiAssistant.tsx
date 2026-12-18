import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Dumbbell,
  FileEdit,
  GraduationCap,
  Layers,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { getSubjectsForCampusGrade } from '../data/campusCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  CampusAiCoachResponse,
  CampusAiMode,
  CampusGradeCode,
  CampusUserState,
} from '../types/savia.ts';

interface CampusAiAssistantProps {
  gradeCode: CampusGradeCode;
  campusState: CampusUserState;
  initialSubjectName?: string;
  initialDraft?: string;
}

const CAMPUS_AI_MODES: Array<{
  id: CampusAiMode;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'explication', label: 'Explications approfondies', desc: 'Notions & démonstrations', Icon: BookOpen },
  { id: 'methodologie', label: 'Aide méthodologique', desc: 'Problématique & plan', Icon: Compass },
  { id: 'resolution', label: 'Résolution guidée', desc: 'Étapes de raisonnement', Icon: Target },
  { id: 'examens', label: 'Préparation examens', desc: 'DNB, EAF, Bac & Grand Oral', Icon: GraduationCap },
  { id: 'redaction', label: 'Aide à la rédaction', desc: 'Relecture de ton brouillon', Icon: FileEdit },
  { id: 'synthese', label: 'Fiches de synthèse', desc: 'Points clés & pièges', Icon: Layers },
  { id: 'entrainement', label: 'Entraînement ciblé', desc: 'Défi et auto-évaluation', Icon: Dumbbell },
];

export const CampusAiAssistant: React.FC<CampusAiAssistantProps> = ({
  gradeCode,
  campusState,
  initialSubjectName,
  initialDraft,
}) => {
  const { commonSubjects, activeSpecialties } = useMemo(
    () => getSubjectsForCampusGrade(gradeCode, campusState.preferences.selectedSpecialties),
    [gradeCode, campusState.preferences.selectedSpecialties],
  );
  const subjectNames = useMemo(
    () => [...commonSubjects, ...activeSpecialties].map((s) => s.name),
    [commonSubjects, activeSpecialties],
  );

  const [mode, setMode] = useState<CampusAiMode>(initialDraft ? 'redaction' : 'methodologie');
  const [subjectName, setSubjectName] = useState<string>(
    initialSubjectName || subjectNames[0] || 'Français',
  );
  const [message, setMessage] = useState(
    initialDraft ? 'Peux-tu relire mon brouillon et me donner des pistes d’amélioration sans le réécrire ?' : '',
  );
  const [studentDraft, setStudentDraft] = useState(initialDraft || '');
  const [showDraftBox, setShowDraftBox] = useState(Boolean(initialDraft));
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState<
    Array<{ prompt: string; mode: CampusAiMode; response: CampusAiCoachResponse }>
  >([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 2) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await authFetch('/api/campus/ai-coach', {
        method: 'POST',
        body: JSON.stringify({
          gradeCode,
          subjectName,
          mode,
          message: message.trim(),
          studentDraft: studentDraft.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'SAVIA IA Campus est momentanément indisponible.');
      } else {
        setHistory((prev) => [
          { prompt: message.trim(), mode, response: data as CampusAiCoachResponse },
          ...prev,
        ]);
        setMessage('');
      }
    } catch {
      setErrorMsg('Erreur réseau lors de la connexion à SAVIA IA Campus.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Academic Integrity Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider mb-1">
            SAVIA IA Campus · Coach méthodologique ({gradeCode})
          </p>
          <h2 className="text-2xl font-bold text-slate-900">
            Assistant d’apprentissage autonome Collège & Lycée
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Conçu pour la rigueur méthodologique : explications structurées, plans guidés, critique de brouillon et fiches de synthèse.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium inline-flex items-center gap-2 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Ne rédige jamais vos devoirs à votre place</span>
        </div>
      </div>

      {/* 7 Modes Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {CAMPUS_AI_MODES.map(({ id, label, desc, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                if (id === 'redaction') setShowDraftBox(true);
              }}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                active
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-indigo-700'}`} />
              <div>
                <p className="text-xs font-bold leading-snug">{label}</p>
                <p className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Form Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 h-fit"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">Matière concernée</label>
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              aria-label="Matière SAVIA IA Campus"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900"
            >
              {subjectNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              Votre question, sujet d’étude ou point de blocage
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ex. : Comment problématiser le sujet « La technique libère-t-elle l’homme ? » sans faire un plan oui/non ?"
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowDraftBox((v) => !v)}
              className="text-xs font-semibold text-indigo-700 hover:text-slate-900 cursor-pointer"
            >
              {showDraftBox
                ? '− Masquer mon brouillon / ma tentative'
                : '+ Joindre mon brouillon ou ma tentative pour critique constructive'}
            </button>
            {showDraftBox && (
              <textarea
                rows={4}
                value={studentDraft}
                onChange={(e) => setStudentDraft(e.target.value)}
                placeholder="Collez votre introduction, votre plan ou vos calculs intermédiaires..."
                className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || message.trim().length < 2}
            className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Analyse méthodologique...' : 'Solliciter SAVIA IA Campus'}</span>
          </button>
        </form>

        {/* Responses Stream */}
        <div className="lg:col-span-7 space-y-4">
          {history.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold">
                <Sparkles className="w-4 h-4" />
                <span>Exemples de sollicitations efficaces</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    m: 'methodologie' as CampusAiMode,
                    q: 'Aide-moi à trouver une problématique et deux axes pour un commentaire sur Baudelaire.',
                  },
                  {
                    m: 'resolution' as CampusAiMode,
                    q: 'Je bloque à la deuxième étape pour prouver que deux vecteurs de l’espace sont orthogonaux.',
                  },
                  {
                    m: 'synthese' as CampusAiMode,
                    q: 'Fais-moi une fiche de synthèse sur les causes de la Première Guerre mondiale (3e / 1re).',
                  },
                  {
                    m: 'examens' as CampusAiMode,
                    q: 'Comment gérer mes 10 minutes d’exposé au Grand Oral sans lire mes notes ?',
                  },
                ].map((ex) => (
                  <button
                    key={ex.q}
                    type="button"
                    onClick={() => {
                      setMode(ex.m);
                      setMessage(ex.q);
                    }}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 text-left text-xs text-slate-800 cursor-pointer"
                  >
                    {ex.q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            history.map((item, idx) => {
              const r = item.response;
              return (
                <article
                  key={`${idx}-${r.headline}`}
                  className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                >
                  <div className="text-xs text-slate-500 border-b border-slate-100 pb-3">
                    <span className="font-semibold text-indigo-700">Votre demande ({item.mode}) :</span>{' '}
                    {item.prompt}
                  </div>

                  {r.academicIntegrityRefusal && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        Règle d’intégrité académique appliquée : SAVIA IA refuse la rédaction complète mais vous propose un plan d’action autonome.
                      </span>
                    </div>
                  )}

                  <h3 className="text-base font-bold text-slate-900">{r.headline}</h3>
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {r.structuredAnswer}
                  </p>

                  {r.methodSteps.length > 0 && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <p className="text-xs font-bold text-slate-900">Étapes méthodologiques :</p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {r.methodSteps.map((s) => (
                          <li key={s}>· {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {r.synthesisCard && r.synthesisCard.bulletPoints?.length > 0 && (
                    <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                      <p className="text-xs font-bold text-indigo-950">
                        Fiche de synthèse · {r.synthesisCard.title}
                      </p>
                      <ul className="space-y-1 text-xs text-slate-800">
                        {r.synthesisCard.bulletPoints.map((b) => (
                          <li key={b}>· {b}</li>
                        ))}
                      </ul>
                      {r.synthesisCard.pitfallsToAvoid?.length > 0 && (
                        <p className="text-[11px] font-medium text-amber-800 pt-1">
                          À éviter : {r.synthesisCard.pitfallsToAvoid.join(' · ')}
                        </p>
                      )}
                    </div>
                  )}

                  {r.guidingQuestions.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-900">Questions pour avancer par vous-même :</p>
                      {r.guidingQuestions.map((q) => (
                        <p key={q} className="text-xs text-indigo-800">
                          → {q}
                        </p>
                      ))}
                    </div>
                  )}

                  <p className="text-xs font-semibold text-emerald-700 pt-1 border-t border-slate-100">
                    Prochaine action conseillée : {r.nextStudyAction}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
