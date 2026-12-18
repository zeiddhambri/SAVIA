import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Download,
  GitBranch,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { COMPLETE_CHAPTERS, GRADES, SUBJECTS } from '../data/curriculumCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  AccountBundle,
  ParentTeacherThreadView,
  TeacherClassAnalyticsPayload,
} from '../types/savia.ts';
import {
  CompetencyStateInline,
  FourStateDistributionBar,
  SecureMessagingPanel,
} from './ProChartsAndBadges.tsx';

interface TeacherProDashboardProps {
  account: AccountBundle;
  onAccountUpdated: (bundle: AccountBundle) => void;
}

type TeacherSection =
  | 'overview'
  | 'students'
  | 'assignments'
  | 'paths'
  | 'messaging'
  | 'security';

export const TeacherProDashboard: React.FC<TeacherProDashboardProps> = ({
  account,
  onAccountUpdated,
}) => {
  const [section, setSection] = useState<TeacherSection>('overview');
  const [selectedClassId, setSelectedClassId] = useState<number | undefined>(undefined);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<number | undefined>(undefined);
  const [analytics, setAnalytics] = useState<TeacherClassAnalyticsPayload | null>(null);
  const [threads, setThreads] = useState<ParentTeacherThreadView[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Create class form
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState('CP');

  // Enroll student form
  const [studentNameInput, setStudentNameInput] = useState('');
  const [studentFamilyCodeInput, setStudentFamilyCodeInput] = useState('');

  // Create assignment/devoir form
  const [assignType, setAssignType] = useState<'devoir' | 'exercice' | 'evaluation'>('devoir');
  const [assignSubject, setAssignSubject] = useState('francais');
  const [assignLessonSlug, setAssignLessonSlug] = useState(COMPLETE_CHAPTERS[0].slug);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('2026-12-28');
  const [assignInstructions, setAssignInstructions] = useState('');
  const [selectedCompCodes, setSelectedCompCodes] = useState<string[]>([]);

  // Grade submission inline state
  const [gradingSubId, setGradingSubId] = useState<number | null>(null);
  const [gradeScore, setGradeScore] = useState<number>(80);
  const [gradeWeakComp, setGradeWeakComp] = useState<string>('');
  const [gradeComment, setGradeComment] = useState<string>('');

  // Personalized Learning Path form
  const [pathTitle, setPathTitle] = useState('');
  const [pathObjective, setPathObjective] = useState('');
  const [pathTargetEnrollmentId, setPathTargetEnrollmentId] = useState<string>('class');
  const [pathSubject, setPathSubject] = useState('francais');
  const [pathDueDate, setPathDueDate] = useState('2026-12-30');

  const isTeacherOrAdmin = account.user.role === 'teacher' || account.user.role === 'admin';

  const loadTeacherData = async (classIdOverride?: number, enrollmentIdOverride?: number) => {
    if (!isTeacherOrAdmin) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams();
      if (classIdOverride ?? selectedClassId) {
        qs.set('classId', String(classIdOverride ?? selectedClassId));
      }
      if (enrollmentIdOverride ?? selectedEnrollmentId) {
        qs.set('enrollmentId', String(enrollmentIdOverride ?? selectedEnrollmentId));
      }

      const [anRes, msgRes] = await Promise.all([
        authFetch(`/api/pro/teacher/analytics?${qs.toString()}`),
        authFetch('/api/pro/messages'),
      ]);
      if (anRes.ok) {
        const data = (await anRes.json()) as TeacherClassAnalyticsPayload;
        setAnalytics(data);
        if (!selectedClassId && data.selectedClassId) {
          setSelectedClassId(data.selectedClassId);
        }
      } else {
        const err = await anRes.json().catch(() => ({}));
        setErrorMsg(err.error || 'Impossible de charger les données enseignants.');
      }
      if (msgRes.ok) {
        const m = await msgRes.json();
        setThreads(m.threads || []);
      }
    } catch {
      setErrorMsg('Erreur réseau lors du chargement de la classe.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacherData(selectedClassId, selectedEnrollmentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTeacherOrAdmin, selectedClassId, selectedEnrollmentId]);

  const handleActivateTeacherRole = async () => {
    setErrorMsg('');
    const res = await authFetch('/api/account/profile', {
      method: 'PATCH',
      body: JSON.stringify({ role: 'teacher' }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setStatusMsg('Espace Enseignants activé sur votre compte.');
    } else {
      setErrorMsg(data.error || 'Impossible d’activer le profil enseignant.');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setErrorMsg('');
    const res = await authFetch('/api/pro/teacher/classes', {
      method: 'POST',
      body: JSON.stringify({ name: newClassName.trim(), gradeCode: newClassGrade }),
    });
    const data = await res.json();
    if (res.ok) {
      setAnalytics(data.analytics);
      if (data.created?.id) setSelectedClassId(data.created.id);
      setNewClassName('');
      setShowCreateClass(false);
      setStatusMsg('Classe créée et isolée dans votre espace enseignant.');
    } else {
      setErrorMsg(data.error || 'Création de classe impossible.');
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const classId = analytics?.selectedClassId;
    if (!classId || !studentNameInput.trim()) return;
    setErrorMsg('');
    const res = await authFetch('/api/pro/teacher/enrollments', {
      method: 'POST',
      body: JSON.stringify({
        classId,
        studentName: studentNameInput.trim(),
        familyLinkCode: studentFamilyCodeInput.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAnalytics(data);
      setStudentNameInput('');
      setStudentFamilyCodeInput('');
      setStatusMsg('Élève inscrit dans la classe.');
    } else {
      setErrorMsg(data.error || 'Inscription impossible.');
    }
  };

  const lessonPool = analytics?.availableLessons || [];
  const activeLessonMeta = lessonPool.find((l) => l.slug === assignLessonSlug);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    const classId = analytics?.selectedClassId;
    if (!classId || !assignTitle.trim()) return;
    setErrorMsg('');

    const availableComps = activeLessonMeta?.competencies || [];
    const chosenComps =
      selectedCompCodes.length > 0
        ? availableComps.filter((c) => selectedCompCodes.includes(c.code))
        : availableComps.slice(0, 2);

    const res = await authFetch('/api/pro/teacher/assignments', {
      method: 'POST',
      body: JSON.stringify({
        classId,
        chapterSlug: assignLessonSlug,
        subjectCode: assignSubject,
        assignmentType: assignType,
        competencies:
          chosenComps.length > 0
            ? chosenComps
            : [{ code: `${assignSubject.toUpperCase()}-1`, title: assignTitle.trim() }],
        maxScore: 100,
        title: assignTitle.trim(),
        dueDate: assignDueDate,
        instructions: assignInstructions.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAnalytics(data);
      setAssignTitle('');
      setAssignInstructions('');
      setSelectedCompCodes([]);
      setStatusMsg('Devoir / évaluation affecté à l’ensemble des élèves de la classe.');
    } else {
      setErrorMsg(data.error || 'Impossible de créer ce devoir.');
    }
  };

  const handleGradeSubmission = async (submissionId: number) => {
    const classId = analytics?.selectedClassId;
    if (!classId) return;
    const res = await authFetch('/api/pro/teacher/submissions/grade', {
      method: 'POST',
      body: JSON.stringify({
        submissionId,
        classId,
        scorePercent: gradeScore,
        weakCompetencies: gradeWeakComp.trim() ? [gradeWeakComp.trim()] : [],
        teacherComment: gradeComment.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAnalytics(data);
      setGradingSubId(null);
      setGradeWeakComp('');
      setGradeComment('');
      setStatusMsg('Résultat enregistré et statistiques de classe actualisées.');
    } else {
      setErrorMsg(data.error || 'Enregistrement impossible.');
    }
  };

  const handleCreateLearningPath = async (e: React.FormEvent) => {
    e.preventDefault();
    const classId = analytics?.selectedClassId;
    if (!classId || !pathTitle.trim()) return;
    const res = await authFetch('/api/pro/teacher/learning-paths', {
      method: 'POST',
      body: JSON.stringify({
        classId,
        enrollmentId: pathTargetEnrollmentId === 'class' ? null : Number(pathTargetEnrollmentId),
        title: pathTitle.trim(),
        objective: pathObjective.trim(),
        subjectCode: pathSubject,
        competencies: analytics?.classCompetencySummary.commonDifficulties
          .slice(0, 2)
          .map((d) => d.competencyTitle) || ['Consolidation ciblée'],
        lessons: lessonPool.filter((l) => l.subjectCode === pathSubject).slice(0, 2).map((l) => l.lessonTitle),
        dueDate: pathDueDate,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAnalytics(data);
      setPathTitle('');
      setPathObjective('');
      setStatusMsg('Parcours personnalisé créé et affecté.');
    } else {
      setErrorMsg(data.error || 'Impossible de créer ce parcours.');
    }
  };

  const handleExportClassCsv = () => {
    if (!analytics) return;
    const activeClass = analytics.classes.find((c) => c.id === analytics.selectedClassId);
    const rows = [
      ['Classe', 'Élève', 'Niveau', 'Maîtrise (%)', 'Acquises', 'En cours', 'À renforcer', 'Non évaluées', 'Devoirs remis'],
      ...analytics.enrollments.map((e) => [
        activeClass?.name || 'Classe',
        e.studentName,
        e.gradeCode,
        e.masteryPercent === null ? 'Non évalué' : String(e.masteryPercent),
        String(e.acquiredCount),
        String(e.inProgressCount),
        String(e.toReinforceCount),
        String(e.notEvaluatedCount),
        String(e.completedAssignmentsCount),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `savia-classe-${(activeClass?.name || 'rapport').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isTeacherOrAdmin) {
    return (
      <div className="font-pro max-w-3xl mx-auto px-6 py-12">
        <div className="border border-[#E2E8F0] rounded-lg bg-white p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#4F46E5]">Séparation stricte des rôles SAVIA</p>
              <h1 className="text-xl font-bold text-[#0F172A]">
                Espace réservé aux comptes Enseignants
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed">
            Votre compte actuel possède le rôle <strong>{account.user.role}</strong>. Pour gérer des classes, inscrire des élèves, affecter des devoirs et suivre les résultats collectifs ou individuels, activez un espace Enseignant isolé.
          </p>
          <button
            type="button"
            onClick={handleActivateTeacherRole}
            className="px-4 py-2.5 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold cursor-pointer"
          >
            Activer mon profil Enseignant
          </button>
        </div>
      </div>
    );
  }

  const activeClass = analytics?.classes.find((c) => c.id === analytics.selectedClassId) || null;
  const navItems: Array<{ id: TeacherSection; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Suivi collectif', Icon: LayoutDashboard },
    { id: 'students', label: 'Élèves & suivi individuel', Icon: Users },
    { id: 'assignments', label: 'Devoirs & évaluations', Icon: ClipboardCheck },
    { id: 'paths', label: 'Parcours personnalisés', Icon: GitBranch },
    { id: 'messaging', label: 'Messagerie parents', Icon: MessageSquare },
    { id: 'security', label: 'Journal & isolation', Icon: ShieldCheck },
  ];

  return (
    <div className="font-pro bg-[#F8FAFC] min-h-[calc(100vh-110px)] border-t border-[#E2E8F0]">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-white border-b lg:border-b-0 lg:border-r border-[#E2E8F0] p-5 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#4F46E5]">SAVIA Pro</p>
              <h2 className="text-base font-bold text-[#0F172A]">Espace Enseignants</h2>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#475569]">Classe active</label>
                <button
                  type="button"
                  onClick={() => setShowCreateClass((v) => !v)}
                  className="text-xs font-semibold text-[#4F46E5] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Créer
                </button>
              </div>
              {analytics && analytics.classes.length > 0 ? (
                <select
                  value={analytics.selectedClassId ?? ''}
                  onChange={(e) => {
                    setSelectedClassId(Number(e.target.value));
                    setSelectedEnrollmentId(undefined);
                  }}
                  className="w-full px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A]"
                >
                  {analytics.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.gradeCode})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-[#64748B]">Aucune classe créée</p>
              )}
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map(({ id, label, Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`px-3 py-2 rounded-md text-xs font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {activeClass && (
            <div className="hidden lg:block pt-4 border-t border-[#E2E8F0] space-y-1.5 text-xs">
              <p className="text-[#64748B]">Code d’invitation classe</p>
              <p className="font-mono-num font-bold text-[#0F172A] bg-[#F1F5F9] px-2.5 py-1.5 rounded border border-[#E2E8F0]">
                {activeClass.inviteCode}
              </p>
              <p className="text-[11px] text-[#64748B]">
                À transmettre aux parents pour lier leur enfant en toute confidentialité.
              </p>
            </div>
          )}
        </aside>

        {/* Main Teacher Workspace */}
        <div className="lg:col-span-9 xl:col-span-10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs text-[#64748B]">
                SAVIA Enseignants <span aria-hidden="true">/</span>{' '}
                {activeClass ? `${activeClass.name} (${activeClass.gradeCode})` : 'Gestion des classes'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5">
                {section === 'overview' && 'Pilotage pédagogique collectif et difficultés communes'}
                {section === 'students' && 'Effectif de classe et suivi individuel des élèves'}
                {section === 'assignments' && 'Devoirs, exercices, évaluations et résultats'}
                {section === 'paths' && 'Parcours personnalisés et remédiation'}
                {section === 'messaging' && 'Messagerie sécurisée avec les familles'}
                {section === 'security' && 'Journal d’audit et protection des données'}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activeClass && (
                <button
                  type="button"
                  onClick={handleExportClassCsv}
                  className="px-4 py-2 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exporter CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreateClass((v) => !v)}
                className="px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouvelle classe</span>
              </button>
            </div>
          </div>

          {(statusMsg || errorMsg) && (
            <div
              className={`px-4 py-3 rounded-md border text-xs font-medium ${
                errorMsg
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              }`}
            >
              {errorMsg || statusMsg}
            </div>
          )}

          {showCreateClass && (
            <form
              onSubmit={handleCreateClass}
              className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">Créer une nouvelle classe</h2>
                <button
                  type="button"
                  onClick={() => setShowCreateClass(false)}
                  className="text-xs text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  Fermer
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Ex. CP B — Groupe Lecture & Maths"
                  required
                  className="sm:col-span-2 px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                />
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(e.target.value)}
                  className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>
                      {g.code} — {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer"
              >
                Créer la classe et générer le code d’invitation
              </button>
            </form>
          )}

          {loading && !analytics ? (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 rounded-lg border border-[#E2E8F0] bg-white animate-pulse" />
              ))}
            </div>
          ) : !activeClass || !analytics ? (
            <div className="border border-[#E2E8F0] rounded-lg bg-white p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#0F172A]">
                Créez votre première classe SAVIA Enseignants
              </p>
              <p className="text-xs text-[#64748B] max-w-lg mx-auto">
                Chaque classe dispose de son propre effectif isolé, de devoirs suivis par compétences, de la détection des difficultés communes et de parcours personnalisés.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateClass(true)}
                className="px-4 py-2 rounded-md bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer"
              >
                Créer une classe
              </button>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {section === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Élèves inscrits</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {analytics.enrollments.length}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">
                        Code classe : <span className="font-mono-num">{activeClass.inviteCode}</span>
                      </p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Moyenne évaluée de classe</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {analytics.classCompetencySummary.classAverageScore === null
                          ? 'Non évaluée'
                          : `${analytics.classCompetencySummary.classAverageScore}%`}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">Hors compétences non évaluées</p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Devoirs & évaluations</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {analytics.assignments.length}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">
                        {analytics.learningPaths.length} parcours personnalisé(s)
                      </p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Difficultés communes</p>
                      <p className="text-2xl font-bold text-[#B45309] font-mono-num mt-1">
                        {analytics.classCompetencySummary.commonDifficulties.length}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">Notions à consolider en groupe</p>
                    </div>
                  </div>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        Cartographie collective des compétences — {activeClass.name}
                      </h2>
                      <span className="text-xs text-[#64748B]">
                        Agrégation respectant le consentement de partage familial
                      </span>
                    </div>
                    <FourStateDistributionBar
                      acquired={analytics.classCompetencySummary.acquiredCount}
                      inProgress={analytics.classCompetencySummary.inProgressCount}
                      toReinforce={analytics.classCompetencySummary.toReinforceCount}
                      notEvaluated={analytics.classCompetencySummary.notEvaluatedCount}
                    />
                  </div>

                  {/* Common Difficulties Panel */}
                  <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                        <h2 className="text-sm font-semibold text-[#0F172A]">
                          Difficultés communes identifiées dans la classe
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSection('paths')}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        Créer un parcours de remédiation
                      </button>
                    </div>

                    {analytics.classCompetencySummary.commonDifficulties.length === 0 ? (
                      <p className="text-xs text-[#64748B]">
                        Aucune difficulté collective détectée sur les évaluations enregistrées pour l’instant.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0]">
                        {analytics.classCompetencySummary.commonDifficulties.map((d) => (
                          <div key={d.competencyCode} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <p className="font-semibold text-[#0F172A]">{d.competencyTitle}</p>
                              <p className="text-[#64748B]">
                                {d.subjectLabel} · <span className="font-mono-num">{d.competencyCode}</span>
                              </p>
                            </div>
                            <span className="font-mono-num font-semibold text-[#B45309]">
                              {d.affectedStudents} élève(s) à renforcer
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STUDENTS & INDIVIDUAL DRILL-DOWN */}
              {section === 'students' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleEnrollStudent}
                    className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-3"
                  >
                    <h2 className="text-sm font-semibold text-[#0F172A] inline-flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#4F46E5]" />
                      Inscrire un élève dans {activeClass.name}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        value={studentNameInput}
                        onChange={(e) => setStudentNameInput(e.target.value)}
                        placeholder="Prénom et nom de l’élève"
                        required
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                      />
                      <input
                        value={studentFamilyCodeInput}
                        onChange={(e) => setStudentFamilyCodeInput(e.target.value)}
                        placeholder="Code famille optionnel (FAM-...)"
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-mono-num"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold cursor-pointer"
                      >
                        Inscrire dans la classe
                      </button>
                    </div>
                  </form>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Liste des élèves ({analytics.enrollments.length})
                      </h3>
                      <span className="text-xs text-[#64748B]">Cliquez sur un élève pour son bilan individuel</span>
                    </div>

                    {analytics.enrollments.length === 0 ? (
                      <p className="p-6 text-xs text-[#64748B]">
                        Aucun élève inscrit pour le moment. Ajoutez un élève ci-dessus ou communiquez le code classe{' '}
                        <strong className="font-mono-num">{activeClass.inviteCode}</strong> aux parents.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                              <th className="py-2.5 px-4 font-medium">Élève</th>
                              <th className="py-2.5 px-4 font-medium text-right">Maîtrise évaluée</th>
                              <th className="py-2.5 px-4 font-medium text-right">Acquises</th>
                              <th className="py-2.5 px-4 font-medium text-right">À renforcer</th>
                              <th className="py-2.5 px-4 font-medium text-right">Non évaluées</th>
                              <th className="py-2.5 px-4 font-medium text-right">Devoirs remis</th>
                              <th className="py-2.5 px-4 font-medium text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0]">
                            {analytics.enrollments.map((enr) => (
                              <tr key={enr.id} className="hover:bg-[#F8FAFC]">
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-[#0F172A]">{enr.studentName}</p>
                                  <p className="text-[11px] text-[#64748B]">
                                    {enr.guardianShareApproved
                                      ? enr.parentUserId
                                        ? 'Dossier familial relié'
                                        : 'Suivi classe actif'
                                      : 'Partage détaillé restreint par le parent'}
                                  </p>
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                                  {enr.masteryPercent === null ? 'Non évalué' : `${enr.masteryPercent}%`}
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num text-[#15803D]">{enr.acquiredCount}</td>
                                <td className="py-3 px-4 text-right font-mono-num text-[#B45309]">{enr.toReinforceCount}</td>
                                <td className="py-3 px-4 text-right font-mono-num text-[#64748B]">{enr.notEvaluatedCount}</td>
                                <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">{enr.completedAssignmentsCount}</td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEnrollmentId(enr.id)}
                                    className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                                  >
                                    Suivi individuel
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Individual Student Drill-Down */}
                  {analytics.selectedStudentDetail && (
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                        <div>
                          <p className="text-xs text-[#4F46E5] font-semibold">Suivi individuel détaillé</p>
                          <h3 className="text-base font-bold text-[#0F172A]">
                            {analytics.selectedStudentDetail.enrollment.studentName} ({analytics.selectedStudentDetail.enrollment.gradeCode})
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedEnrollmentId(undefined)}
                          className="text-xs text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                        >
                          Fermer le détail
                        </button>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-[#0F172A]">Compétences de l’élève</h4>
                          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md max-h-64 overflow-y-auto">
                            {analytics.selectedStudentDetail.competencies.map((c) => (
                              <div key={c.competencyCode} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                <span className="text-[#0F172A] truncate">{c.competencyTitle}</span>
                                <CompetencyStateInline state={c.state} score={c.masteryScore} />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-[#0F172A]">Devoirs et évaluations assignés</h4>
                          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                            {analytics.selectedStudentDetail.submissions.length === 0 ? (
                              <p className="p-3 text-xs text-[#64748B]">Aucun devoir affecté.</p>
                            ) : (
                              analytics.selectedStudentDetail.submissions.map((s) => (
                                <div key={s.assignmentId} className="px-3 py-2 flex items-center justify-between text-xs">
                                  <div>
                                    <p className="font-medium text-[#0F172A]">{s.assignmentTitle}</p>
                                    <p className="text-[#64748B] font-mono-num">Échéance : {s.dueDate}</p>
                                  </div>
                                  <span className="font-mono-num font-semibold text-[#0F172A]">
                                    {s.scorePercent !== null ? `${s.scorePercent}%` : s.status === 'assigned' ? 'À faire' : 'Remis'}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ASSIGNMENTS & EVALUATIONS */}
              {section === 'assignments' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateAssignment}
                    className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4"
                  >
                    <h2 className="text-sm font-semibold text-[#0F172A]">
                      Créer et affecter un devoir, un exercice ou une évaluation à {activeClass.name}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={assignType}
                        onChange={(e) => setAssignType(e.target.value as 'devoir' | 'exercice' | 'evaluation')}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                      >
                        <option value="devoir">Devoir à la maison</option>
                        <option value="exercice">Série d’exercices</option>
                        <option value="evaluation">Évaluation notée</option>
                      </select>
                      <select
                        value={assignSubject}
                        onChange={(e) => setAssignSubject(e.target.value)}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={assignLessonSlug}
                        onChange={(e) => {
                          setAssignLessonSlug(e.target.value);
                          setSelectedCompCodes([]);
                        }}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                      >
                        {lessonPool.map((l) => (
                          <option key={l.slug} value={l.slug}>
                            {l.gradeCode} · {l.lessonTitle}
                          </option>
                        ))}
                        {COMPLETE_CHAPTERS.map((ch) => (
                          <option key={ch.slug} value={ch.slug}>
                            {ch.gradeCode} · {ch.title}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={assignDueDate}
                        onChange={(e) => setAssignDueDate(e.target.value)}
                        required
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-mono-num"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={assignTitle}
                        onChange={(e) => setAssignTitle(e.target.value)}
                        placeholder="Titre du devoir ou de l’évaluation (ex. Contrôle lecture P1)"
                        required
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                      />
                      <input
                        value={assignInstructions}
                        onChange={(e) => setAssignInstructions(e.target.value)}
                        placeholder="Consignes pour les élèves et les parents..."
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                      />
                    </div>

                    {activeLessonMeta && activeLessonMeta.competencies.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-[#475569]">Compétences visées :</p>
                        <div className="flex flex-wrap gap-2">
                          {activeLessonMeta.competencies.map((c) => {
                            const checked = selectedCompCodes.includes(c.code);
                            return (
                              <button
                                key={c.code}
                                type="button"
                                onClick={() =>
                                  setSelectedCompCodes((prev) =>
                                    checked ? prev.filter((x) => x !== c.code) : [...prev, c.code],
                                  )
                                }
                                className={`px-2.5 py-1 rounded border text-xs cursor-pointer ${
                                  checked
                                    ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5] font-semibold'
                                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                                }`}
                              >
                                {c.title}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold cursor-pointer"
                    >
                      Affecter à toute la classe
                    </button>
                  </form>

                  {/* Assigned Homework & Submissions List */}
                  <div className="space-y-4">
                    {analytics.assignments.length === 0 ? (
                      <div className="border border-[#E2E8F0] rounded-lg bg-white p-6 text-xs text-[#64748B]">
                        Aucun devoir ni évaluation assigné à cette classe pour l’instant.
                      </div>
                    ) : (
                      analytics.assignments.map((a) => (
                        <div key={a.id} className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                            <div>
                              <p className="text-xs text-[#64748B]">
                                {a.assignmentType.toUpperCase()} · {a.subjectLabel} · Échéance{' '}
                                <span className="font-mono-num">{a.dueDate}</span>
                              </p>
                              <h3 className="text-base font-bold text-[#0F172A]">{a.title}</h3>
                              {a.instructions && (
                                <p className="text-xs text-[#475569] mt-0.5">{a.instructions}</p>
                              )}
                            </div>
                            <div className="text-right text-xs shrink-0">
                              <p className="font-mono-num font-bold text-[#0F172A]">
                                {a.averageScorePercent === null ? 'Non corrigé' : `Moyenne : ${a.averageScorePercent}%`}
                              </p>
                              <p className="text-[#64748B] font-mono-num">
                                {a.gradedCount}/{a.submissionsTotal} copie(s) évaluée(s)
                              </p>
                            </div>
                          </div>

                          {a.commonDifficulties.length > 0 && (
                            <div className="px-3.5 py-2.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                              <strong>Difficultés communes sur ce devoir :</strong>{' '}
                              {a.commonDifficulties
                                .map((d) => `${d.competencyLabel} (${d.studentsAffected} élève(s))`)
                                .join(' · ')}
                            </div>
                          )}

                          {a.submissions.length > 0 && (
                            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                              {a.submissions.map((sub) => (
                                <div key={sub.id} className="px-3.5 py-2.5 text-xs space-y-2">
                                  <div className="flex items-center justify-between gap-3">
                                    <div>
                                      <span className="font-semibold text-[#0F172A]">{sub.studentName}</span>
                                      <span className="text-[#64748B] ml-2">
                                        {sub.status === 'graded'
                                          ? 'Corrigé'
                                          : sub.status === 'submitted'
                                            ? 'Remis'
                                            : 'Assigné'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span className="font-mono-num font-semibold text-[#0F172A]">
                                        {sub.scorePercent !== null ? `${sub.scorePercent}%` : '—'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setGradingSubId(gradingSubId === sub.id ? null : sub.id);
                                          setGradeScore(sub.scorePercent ?? 75);
                                        }}
                                        className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                                      >
                                        {gradingSubId === sub.id ? 'Fermer' : 'Saisir résultat'}
                                      </button>
                                    </div>
                                  </div>

                                  {gradingSubId === sub.id && (
                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0]">
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={gradeScore}
                                        onChange={(e) => setGradeScore(Number(e.target.value))}
                                        placeholder="Note /100"
                                        className="px-2.5 py-1.5 rounded border border-[#CBD5E1] font-mono-num"
                                      />
                                      <input
                                        value={gradeWeakComp}
                                        onChange={(e) => setGradeWeakComp(e.target.value)}
                                        placeholder="Difficulté repérée (optionnel)"
                                        className="px-2.5 py-1.5 rounded border border-[#CBD5E1]"
                                      />
                                      <input
                                        value={gradeComment}
                                        onChange={(e) => setGradeComment(e.target.value)}
                                        placeholder="Appréciation enseignant"
                                        className="px-2.5 py-1.5 rounded border border-[#CBD5E1]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleGradeSubmission(sub.id)}
                                        className="px-3 py-1.5 rounded bg-[#0F172A] text-white font-semibold cursor-pointer"
                                      >
                                        Valider la note
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* PERSONALIZED LEARNING PATHS */}
              {section === 'paths' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateLearningPath}
                    className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4"
                  >
                    <h2 className="text-sm font-semibold text-[#0F172A]">
                      Créer un parcours personnalisé (individuel ou classe entière)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={pathTargetEnrollmentId}
                        onChange={(e) => setPathTargetEnrollmentId(e.target.value)}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                      >
                        <option value="class">Toute la classe ({activeClass.name})</option>
                        {analytics.enrollments.map((enr) => (
                          <option key={enr.id} value={String(enr.id)}>
                            Élève : {enr.studentName}
                          </option>
                        ))}
                      </select>
                      <select
                        value={pathSubject}
                        onChange={(e) => setPathSubject(e.target.value)}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={pathDueDate}
                        onChange={(e) => setPathDueDate(e.target.value)}
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-mono-num"
                      />
                    </div>
                    <input
                      value={pathTitle}
                      onChange={(e) => setPathTitle(e.target.value)}
                      placeholder="Titre du parcours (ex. Consolidation décodage & compréhension CP)"
                      required
                      className="w-full px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                    />
                    <textarea
                      rows={2}
                      value={pathObjective}
                      onChange={(e) => setPathObjective(e.target.value)}
                      placeholder="Objectifs pédagogiques et recommandations d’accompagnement..."
                      className="w-full px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-md bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer"
                    >
                      Enregistrer le parcours personnalisé
                    </button>
                  </form>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Parcours actifs ({analytics.learningPaths.length})
                      </h3>
                    </div>
                    {analytics.learningPaths.length === 0 ? (
                      <p className="p-5 text-xs text-[#64748B]">
                        Aucun parcours personnalisé créé pour cette classe.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0]">
                        {analytics.learningPaths.map((lp) => (
                          <div key={lp.id} className="p-5 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-semibold text-[#4F46E5]">
                                {lp.targetStudentName ? `Parcours individuel · ${lp.targetStudentName}` : 'Parcours collectif de classe'} · {lp.subjectLabel}
                              </span>
                              <span className="font-mono-num text-[#64748B]">
                                {lp.dueDate ? `Objectif : ${lp.dueDate}` : 'En cours'}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-[#0F172A]">{lp.title}</p>
                            {lp.objective && <p className="text-[#475569]">{lp.objective}</p>}
                            {lp.lessonsJson.length > 0 && (
                              <p className="text-[#64748B] flex items-center gap-1.5 pt-1">
                                <BookOpen className="w-3.5 h-3.5" />
                                Leçons associées : {lp.lessonsJson.join(', ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MESSAGING */}
              {section === 'messaging' && (
                <SecureMessagingPanel
                  viewerRole="teacher"
                  threads={threads}
                  onSendMessage={async (payload) => {
                    const res = await authFetch('/api/pro/messages', {
                      method: 'POST',
                      body: JSON.stringify(payload),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      setThreads(data.threads || []);
                      setStatusMsg('Message envoyé au parent en toute confidentialité.');
                    } else {
                      setErrorMsg(data.error || 'Envoi impossible.');
                    }
                  }}
                />
              )}

              {/* SECURITY LOGS */}
              {section === 'security' && (
                <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Journal d’accès et traçabilité enseignant
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                          <th className="py-2.5 px-4 font-medium">Horodatage</th>
                          <th className="py-2.5 px-4 font-medium">Action</th>
                          <th className="py-2.5 px-4 font-medium">Cible</th>
                          <th className="py-2.5 px-4 font-medium">Détail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {analytics.sensitiveAccessLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 px-4 font-mono-num text-[#64748B] whitespace-nowrap">
                              {new Date(log.createdAt).toLocaleString('fr-FR')}
                            </td>
                            <td className="py-2.5 px-4 font-mono-num font-semibold text-[#0F172A]">
                              {log.actionType}
                            </td>
                            <td className="py-2.5 px-4 text-[#0F172A]">{log.targetLabel}</td>
                            <td className="py-2.5 px-4 text-[#475569]">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
