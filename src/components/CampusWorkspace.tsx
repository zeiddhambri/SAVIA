import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  LayoutDashboard,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  CAMPUS_GRADES,
  CAMPUS_WIDGET_META,
  DEFAULT_CAMPUS_WIDGETS,
  getSubjectsForCampusGrade,
  normalizeCampusGrade,
} from '../data/campusCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  CampusDashboardWidget,
  CampusExamType,
  CampusGradeCode,
  CampusUserState,
} from '../types/savia.ts';
import { CampusSubjectHub } from './CampusSubjectHub.tsx';
import { CampusExamCenter } from './CampusExamCenter.tsx';
import { CampusAiAssistant } from './CampusAiAssistant.tsx';
import { CampusOrientationView } from './CampusOrientationView.tsx';

export type CampusSectionTab = 'dashboard' | 'subjects' | 'exams' | 'ai' | 'orientation';

interface CampusWorkspaceProps {
  initialGradeCode?: string;
  initialTab?: CampusSectionTab;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onSwitchToKids: () => void;
  onGradeChanged?: (gradeCode: CampusGradeCode) => void;
}

export const CampusWorkspace: React.FC<CampusWorkspaceProps> = ({
  initialGradeCode = '4e',
  initialTab = 'dashboard',
  isAuthenticated,
  onSignIn,
  onSwitchToKids,
  onGradeChanged,
}) => {
  const [gradeCode, setGradeCode] = useState<CampusGradeCode>(() =>
    normalizeCampusGrade(initialGradeCode),
  );
  const [activeTab, setActiveTab] = useState<CampusSectionTab>(initialTab);
  const [focusedSubjectCode, setFocusedSubjectCode] = useState<string | null>(null);
  const [focusedExamType, setFocusedExamType] = useState<CampusExamType | undefined>(undefined);
  const [aiSubjectPreset, setAiSubjectPreset] = useState<string | undefined>(undefined);
  const [aiDraftPreset, setAiDraftPreset] = useState<string | undefined>(undefined);

  const [campusState, setCampusState] = useState<CampusUserState | null>(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [editorialImgFailed, setEditorialImgFailed] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    setGradeCode(normalizeCampusGrade(initialGradeCode));
  }, [initialGradeCode]);

  const loadCampusState = useCallback(
    async (targetGrade: CampusGradeCode) => {
      try {
        const res = await authFetch(`/api/campus/state?gradeCode=${encodeURIComponent(targetGrade)}`);
        if (res.ok) {
          const data = (await res.json()) as CampusUserState;
          setCampusState(data);
        }
      } catch {
        // Resilient fallback if network blips
      }
    },
    [],
  );

  useEffect(() => {
    loadCampusState(gradeCode);
  }, [gradeCode, isAuthenticated, loadCampusState]);

  const updatePreferences = async (patch: {
    activeGradeCode?: string;
    pinnedSubjects?: string[];
    selectedSpecialties?: string[];
    dashboardWidgets?: CampusDashboardWidget[];
    targetExam?: CampusExamType;
    targetScoreOutOf20?: number;
  }) => {
    if (!campusState) return;
    // Optimistic local state update for responsive UI even before auth
    const optimistic: CampusUserState = {
      ...campusState,
      preferences: {
        ...campusState.preferences,
        activeGradeCode: patch.activeGradeCode
          ? normalizeCampusGrade(patch.activeGradeCode)
          : campusState.preferences.activeGradeCode,
        pinnedSubjects: patch.pinnedSubjects ?? campusState.preferences.pinnedSubjects,
        selectedSpecialties: patch.selectedSpecialties ?? campusState.preferences.selectedSpecialties,
        dashboardWidgets: patch.dashboardWidgets ?? campusState.preferences.dashboardWidgets,
        targetExam: patch.targetExam ?? campusState.preferences.targetExam,
        targetScoreOutOf20: patch.targetScoreOutOf20 ?? campusState.preferences.targetScoreOutOf20,
      },
    };
    setCampusState(optimistic);

    if (!isAuthenticated) {
      setStatusNotice('Personnalisation appliquée. Connectez-vous pour la synchroniser sur votre compte.');
      return;
    }

    try {
      const res = await authFetch('/api/campus/preferences', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.state) setCampusState(data.state);
        setStatusNotice('Tableau de bord enregistré.');
      }
    } catch {
      // ignore transient error
    }
  };

  const handleSelectGrade = async (next: CampusGradeCode) => {
    setGradeCode(next);
    setFocusedSubjectCode(null);
    onGradeChanged?.(next);
    await updatePreferences({ activeGradeCode: next });
  };

  const gradeInfo = CAMPUS_GRADES.find((g) => g.code === gradeCode) || CAMPUS_GRADES[2];
  const { commonSubjects, activeSpecialties } = useMemo(
    () =>
      getSubjectsForCampusGrade(
        gradeCode,
        campusState?.preferences.selectedSpecialties || ['spe-maths', 'spe-pc', 'spe-ses'],
      ),
    [gradeCode, campusState?.preferences.selectedSpecialties],
  );
  const allGradeSubjects = useMemo(
    () => [...commonSubjects, ...activeSpecialties],
    [commonSubjects, activeSpecialties],
  );

  const orderedWidgets = useMemo(() => {
    const raw = campusState?.preferences.dashboardWidgets || DEFAULT_CAMPUS_WIDGETS;
    return [...raw].sort((a, b) => a.order - b.order);
  }, [campusState?.preferences.dashboardWidgets]);

  const toggleWidget = async (id: string) => {
    const updated = orderedWidgets.map((w) =>
      w.id === id ? { ...w, enabled: !w.enabled } : w,
    );
    await updatePreferences({ dashboardWidgets: updated });
  };

  const moveWidget = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= orderedWidgets.length) return;
    const copy = [...orderedWidgets];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    const reindexed = copy.map((w, idx) => ({ ...w, order: idx + 1 }));
    await updatePreferences({ dashboardWidgets: reindexed });
  };

  const masteryAvg = useMemo(() => {
    if (!campusState || campusState.progress.length === 0) return 0;
    const sum = campusState.progress.reduce((acc, p) => acc + p.masteryScore, 0);
    return Math.round(sum / campusState.progress.length);
  }, [campusState]);

  const latestExamOutOf20 =
    campusState?.examAttempts?.[0]?.scoreOutOf20 ?? null;

  return (
    <div className="font-pro min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Mature SAVIA Campus Sub-Header & Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-700" aria-hidden="true" />
              <span className="text-sm font-bold tracking-tight text-slate-900">SAVIA Campus</span>
            </div>
            <span className="text-slate-300">|</span>
            <span className="text-xs font-medium text-slate-500">
              {gradeInfo.cycle === 'lycee' ? 'Lycée' : 'Collège'} · {gradeInfo.tagline}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="text-xs font-semibold text-slate-600" htmlFor="campus-grade-select">
              Classe :
            </label>
            <select
              id="campus-grade-select"
              value={gradeCode}
              onChange={(e) => handleSelectGrade(e.target.value as CampusGradeCode)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 cursor-pointer"
            >
              {CAMPUS_GRADES.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.code} ({g.cycle === 'lycee' ? 'Lycée' : 'Collège'})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onSwitchToKids}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 text-xs font-medium text-slate-600 cursor-pointer"
            >
              SAVIA Kids (CP–CM2)
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-1.5 overflow-x-auto pb-0">
          {(
            [
              { id: 'dashboard', label: 'Tableau de bord', Icon: LayoutDashboard },
              { id: 'subjects', label: 'Matières & Spécialités', Icon: BookOpen },
              { id: 'exams', label: 'Examens (Brevet / EAF / Bac)', Icon: GraduationCap },
              { id: 'ai', label: 'SAVIA IA Campus', Icon: Sparkles },
              { id: 'orientation', label: 'Orientation', Icon: Compass },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id !== 'subjects') setFocusedSubjectCode(null);
                }}
                className={`px-4 py-3 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-700 text-indigo-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {!isAuthenticated && (
          <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              <span className="font-bold text-slate-900">Mode découverte SAVIA Campus :</span> explorez librement les cours, annales et simulations. Connectez-vous pour enregistrer vos notes et votre tableau de bord personnalisé.
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer"
            >
              Se connecter
            </button>
          </div>
        )}

        {statusNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
            {statusNotice}
          </div>
        )}

        {/* TAB 1: CUSTOMIZABLE DASHBOARD */}
        {activeTab === 'dashboard' && campusState && (
          <div className="space-y-6">
            {/* Editorial Welcome Banner */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-700">
                    <span>SAVIA Campus</span>
                    <span>·</span>
                    <span>{gradeInfo.label}</span>
                    <span>·</span>
                    <span>Objectif {campusState.preferences.targetExam}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                    Bonjour {campusState.studentFirstName}, votre espace de travail {gradeCode}
                  </h1>
                  <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
                    Retrouvez vos matières prioritaires, vos devoirs de classe, vos examens blancs chronométrés et votre coach méthodologique dans une interface épurée.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('subjects')}
                    className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Accéder à mes matières
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('exams')}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Lancer un examen blanc
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomizerOpen((v) => !v)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Personnaliser le tableau de bord</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[200px] bg-slate-100">
                {!editorialImgFailed ? (
                  <img
                    src="/src/assets/images/campus_study_editorial_1797602959890.jpg"
                    alt="Bureau d’étude moderne SAVIA Campus"
                    referrerPolicy="no-referrer"
                    onError={() => setEditorialImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-100 to-indigo-50 flex items-center justify-center">
                    <GraduationCap className="w-12 h-12 text-indigo-700" />
                  </div>
                )}
              </div>
            </div>

            {/* Dashboard Customizer Panel */}
            {customizerOpen && (
              <section className="rounded-2xl bg-white border border-indigo-200 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Personnaliser l’agencement et l’objectif
                    </h2>
                    <p className="text-xs text-slate-600">
                      Activez, masquez ou réordonnez les blocs de votre tableau de bord selon vos priorités du trimestre.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomizerOpen(false)}
                    className="text-xs font-semibold text-indigo-700 cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-2">
                    {orderedWidgets.map((w, idx) => {
                      const meta = CAMPUS_WIDGET_META[w.id] || { title: w.id, description: '' };
                      return (
                        <div
                          key={w.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">{meta.title}</p>
                            <p className="text-[11px] text-slate-600">{meta.description}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveWidget(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Monter ce bloc"
                              className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveWidget(idx, 1)}
                              disabled={idx === orderedWidgets.length - 1}
                              aria-label="Descendre ce bloc"
                              className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWidget(w.id)}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                w.enabled
                                  ? 'bg-indigo-700 text-white border-indigo-700'
                                  : 'bg-white text-slate-600 border-slate-200'
                              }`}
                            >
                              {w.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              <span>{w.enabled ? 'Visible' : 'Masqué'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-900 mb-1.5">
                        Examen cible
                      </label>
                      <div className="flex gap-2">
                        {(['DNB', 'EAF', 'BAC'] as const).map((ex) => (
                          <button
                            key={ex}
                            type="button"
                            onClick={() => updatePreferences({ targetExam: ex })}
                            className={`flex-1 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                              campusState.preferences.targetExam === ex
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {ex}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 mb-1.5">
                        <span>Objectif de moyenne</span>
                        <span className="font-mono-num text-indigo-700">
                          {campusState.preferences.targetScoreOutOf20} / 20
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={20}
                        value={campusState.preferences.targetScoreOutOf20}
                        onChange={(e) =>
                          updatePreferences({ targetScoreOutOf20: Number(e.target.value) })
                        }
                        className="w-full accent-indigo-700 cursor-pointer"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        {campusState.preferences.targetScoreOutOf20 >= 16
                          ? 'Cap Mention Très Bien'
                          : campusState.preferences.targetScoreOutOf20 >= 14
                            ? 'Cap Mention Bien'
                            : campusState.preferences.targetScoreOutOf20 >= 12
                              ? 'Cap Mention Assez Bien'
                              : 'Cap Validation sereine'}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Dynamic Ordered Dashboard Widgets */}
            <div className="space-y-6">
              {orderedWidgets
                .filter((w) => w.enabled)
                .map((w) => {
                  if (w.id === 'overview_kpis') {
                    return (
                      <section key={w.id} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
                          <p className="text-xs font-medium text-slate-500">Maîtrise moyenne</p>
                          <p className="font-mono-num text-2xl font-bold text-slate-900">
                            {masteryAvg}%
                          </p>
                          <p className="text-[11px] text-emerald-700">
                            {campusState.progress.filter((p) => p.status === 'mastered').length} compétences validées
                          </p>
                        </div>

                        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
                          <p className="text-xs font-medium text-slate-500">Volume hebdomadaire</p>
                          <p className="font-mono-num text-2xl font-bold text-slate-900">
                            {campusState.weeklyDoneMinutes} min
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Objectif : {campusState.weeklyGoalMinutes} min / sem.
                          </p>
                        </div>

                        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
                          <p className="text-xs font-medium text-slate-500">
                            Cap {campusState.preferences.targetExam}
                          </p>
                          <p className="font-mono-num text-2xl font-bold text-indigo-700">
                            {campusState.preferences.targetScoreOutOf20}/20
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Dernier score blanc :{' '}
                            {latestExamOutOf20 !== null ? `${latestExamOutOf20}/20` : 'à tester'}
                          </p>
                        </div>

                        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-1">
                          <p className="text-xs font-medium text-slate-500">Programme actif</p>
                          <p className="text-2xl font-bold text-slate-900">{gradeCode}</p>
                          <p className="text-[11px] text-slate-500">
                            {allGradeSubjects.length} matières actives
                          </p>
                        </div>
                      </section>
                    );
                  }

                  if (w.id === 'pinned_subjects') {
                    const pinned = allGradeSubjects.filter((s) =>
                      campusState.preferences.pinnedSubjects.includes(s.code),
                    );
                    const displayed = pinned.length > 0 ? pinned : allGradeSubjects.slice(0, 3);
                    return (
                      <section
                        key={w.id}
                        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h2 className="text-base font-bold text-slate-900">
                            Vos matières prioritaires ({gradeCode})
                          </h2>
                          <button
                            type="button"
                            onClick={() => setActiveTab('subjects')}
                            className="text-xs font-semibold text-indigo-700 hover:text-slate-900 cursor-pointer"
                          >
                            Gérer toutes les matières →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {displayed.map((sub) => (
                            <button
                              key={sub.code}
                              type="button"
                              onClick={() => {
                                setFocusedSubjectCode(sub.code);
                                setActiveTab('subjects');
                              }}
                              className="p-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 text-left space-y-2 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: sub.accentHex }}
                                />
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {sub.isSpecialty ? 'Spécialité' : 'Tronc commun'}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-slate-900">{sub.name}</p>
                              <p className="text-xs text-slate-600 line-clamp-2">{sub.description}</p>
                            </button>
                          ))}
                        </div>
                      </section>
                    );
                  }

                  if (w.id === 'teacher_homework') {
                    return (
                      <section
                        key={w.id}
                        className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-indigo-700" />
                            <h2 className="text-base font-bold text-slate-900">
                              Devoirs de classe & travail personnel
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('ai')}
                            className="text-xs font-semibold text-indigo-700 cursor-pointer"
                          >
                            Aide méthodologique IA →
                          </button>
                        </div>
                        {campusState.teacherAssignments.length === 0 ? (
                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                            Aucun devoir assigné par un enseignant pour le moment. Vous pouvez travailler les devoirs guidés disponibles dans chaque onglet Matière.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {campusState.teacherAssignments.slice(0, 4).map((a) => (
                              <div
                                key={a.id}
                                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                              >
                                <p className="text-[11px] font-semibold text-indigo-700">
                                  Échéance : {a.dueDate}
                                </p>
                                <p className="text-xs font-bold text-slate-900">{a.title}</p>
                                <p className="text-xs text-slate-600">{a.instructions}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  }

                  if (w.id === 'exam_readiness') {
                    return (
                      <section
                        key={w.id}
                        className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                            <TrendingUp className="w-4 h-4" />
                            <span>Préparation {campusState.preferences.targetExam}</span>
                          </div>
                          <h2 className="text-base font-bold text-slate-900">
                            Simulations chronométrées & annales corrigées
                          </h2>
                          <p className="text-xs text-slate-600">
                            {campusState.examAttempts.length} simulation(s) enregistrée(s) · Objectif visé :{' '}
                            <span className="font-mono-num font-bold text-slate-900">
                              {campusState.preferences.targetScoreOutOf20}/20
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedExamType(campusState.preferences.targetExam);
                            setActiveTab('exams');
                          }}
                          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Ouvrir l’espace Examens
                        </button>
                      </section>
                    );
                  }

                  if (w.id === 'orientation_focus') {
                    return (
                      <section
                        key={w.id}
                        className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                            <Target className="w-4 h-4" />
                            <span>Orientation progressive ({gradeCode})</span>
                          </div>
                          <h2 className="text-base font-bold text-slate-900">
                            Construisez vos choix de spécialités et de formations sans pression
                          </h2>
                          <p className="text-xs text-slate-600">
                            {campusState.orientation.savedCareers.length} métier(s) suivi(s) ·{' '}
                            {campusState.orientation.checklistDoneIds.length} étape(s) validée(s)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('orientation')}
                          className="px-5 py-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 text-slate-800 text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Explorer l’orientation
                        </button>
                      </section>
                    );
                  }

                  return null;
                })}
            </div>
          </div>
        )}

        {/* TAB 2: SUBJECTS & SPECIALTIES HUB */}
        {activeTab === 'subjects' && campusState && (
          <CampusSubjectHub
            gradeCode={gradeCode}
            campusState={campusState}
            initialSubjectCode={focusedSubjectCode}
            onUpdatePreferences={updatePreferences}
            onStateChanged={() => loadCampusState(gradeCode)}
            onOpenExamCenter={(examType) => {
              setFocusedExamType(examType);
              setActiveTab('exams');
            }}
            onOpenAiCoachWithSubject={(subName, draftText) => {
              setAiSubjectPreset(subName);
              setAiDraftPreset(draftText || undefined);
              setActiveTab('ai');
            }}
          />
        )}

        {/* TAB 3: EXAMS CENTER */}
        {activeTab === 'exams' && campusState && (
          <CampusExamCenter
            gradeCode={gradeCode}
            campusState={campusState}
            initialExamType={focusedExamType}
            onAttemptRecorded={() => loadCampusState(gradeCode)}
          />
        )}

        {/* TAB 4: SAVIA IA CAMPUS */}
        {activeTab === 'ai' && campusState && (
          <CampusAiAssistant
            gradeCode={gradeCode}
            campusState={campusState}
            initialSubjectName={aiSubjectPreset}
            initialDraft={aiDraftPreset}
          />
        )}

        {/* TAB 5: ORIENTATION MODULE */}
        {activeTab === 'orientation' && campusState && (
          <CampusOrientationView
            gradeCode={gradeCode}
            campusState={campusState}
            onOrientationSaved={(nextState) => setCampusState(nextState)}
          />
        )}
      </div>
    </div>
  );
};
