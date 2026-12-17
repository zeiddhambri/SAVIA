import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FilePlus2,
  Flame,
  Home,
  Plus,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { COMPLETE_CHAPTERS, GRADES, SUBJECTS } from '../data/curriculumCatalog.ts';
import { getTierByGrade, getTierCopy } from '../data/saviaTiers.ts';
import type { AccountBundle, CompanionGender } from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviaLogo, SaviaMascot, SaviIllustration } from './SaviaBrand.tsx';

interface RoleDashboardsProps {
  mode: 'student' | 'parent' | 'teacher' | 'content_manager' | 'admin';
  isAuthenticated: boolean;
  account: AccountBundle | null;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onSignIn: () => void;
  onOpenChapter: (slug: string) => void;
  onOpenTutor: () => void;
  onSignedOutAfterDelete: () => void;
  companionGender?: CompanionGender;
  onChangeCompanionGender?: (gender: CompanionGender) => void;
}

export const RoleDashboards: React.FC<RoleDashboardsProps> = ({
  mode,
  isAuthenticated,
  account,
  onAccountUpdated,
  onSignIn,
  onOpenChapter,
  onOpenTutor,
  onSignedOutAfterDelete,
  companionGender = 'girl',
  onChangeCompanionGender,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [studentSection, setStudentSection] = useState<
    'overview' | 'courses' | 'exercises' | 'assessments' | 'progress' | 'achievements' | 'profile'
  >('overview');

  // Parent child form
  const [childName, setChildName] = useState('');
  const [childGrade, setChildGrade] = useState('CM2');
  const [childSchool, setChildSchool] = useState('École Robert Desnos — El Menzah');

  // Teacher forms
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState('4e');
  const [assignClassId, setAssignClassId] = useState<number>(0);
  const [assignChapter, setAssignChapter] = useState(COMPLETE_CHAPTERS[0].slug);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDue, setAssignDue] = useState('2026-12-24');

  // Content Manager / Teacher Lesson Creation form
  const [newChapGrade, setNewChapGrade] = useState('4e');
  const [newChapSubject, setNewChapSubject] = useState('maths');
  const [newChapTitle, setNewChapTitle] = useState('');
  const [newChapSummary, setNewChapSummary] = useState('');

  // Admin & Content Manager overview
  const [adminOverview, setAdminOverview] = useState<{
    chapters: Array<{
      id: number;
      slug: string;
      gradeCode: string;
      title: string;
      publicationStatus: 'published' | 'review' | 'draft';
      isCompleteContent: boolean;
    }>;
    schools: Array<{ id: number; name: string; city: string; curriculumType: string }>;
    curricula: Array<{ id: number; code: string; name: string; country: string }>;
    auditLogs: Array<{ id: number; action: string; targetType: string; details: string; createdAt: string }>;
    users: Array<{ id: number; displayName: string; email: string; role: string }>;
  } | null>(null);

  useEffect(() => {
    if ((mode === 'admin' || mode === 'content_manager') && isAuthenticated) {
      authFetch('/api/admin/overview')
        .then((r) => r.json())
        .then((d) => setAdminOverview(d))
        .catch(() => setErrorMsg('Impossible de charger les données de gestion.'));
    }
  }, [mode, isAuthenticated]);

  useEffect(() => {
    if (account?.teacherClasses && account.teacherClasses.length > 0 && assignClassId === 0) {
      setAssignClassId(account.teacherClasses[0].id);
    }
  }, [account?.teacherClasses, assignClassId]);

  if (!isAuthenticated || !account) {
    const roleNames: Record<string, string> = {
      student: 'Élève',
      parent: 'Parents',
      teacher: 'Enseignants',
      content_manager: 'Gestionnaire de contenus',
      admin: 'Administrateur',
    };
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="p-8 rounded-3xl bg-white border border-[#6256D9]/20 shadow-sm space-y-4">
          <h1 className="font-display font-bold text-2xl text-[#1E1B3A]">
            Connectez-vous pour accéder à l’espace {roleNames[mode]}
          </h1>
          <p className="text-sm text-[#1E1B3A]/75 max-w-lg mx-auto">
            Vos progrès, compétences, classes, fiches et évaluations sont sauvegardés dans votre
            compte sécurisé SAVIA.
          </p>
          <button
            onClick={onSignIn}
            className="px-6 py-3 rounded-full bg-[#6256D9] hover:bg-[#5146c4] text-white font-bold text-sm cursor-pointer"
          >
            Se connecter avec Google
          </button>
        </div>
      </div>
    );
  }

  const sp = account.studentProfile;
  const currentGrade = sp?.gradeCode || '4e';
  const currentCycle = sp?.cycle || 'college';
  const activeTier = getTierByGrade(currentGrade);
  const tierCopy = getTierCopy(activeTier, companionGender);

  const tierKpiLabels =
    activeTier.id === 'explorer'
      ? { lessons: 'Leçons illustrées', practice: 'Jeux & essais', reward: 'Étoiles & Badges', streak: 'Jours d’exploration' }
      : activeTier.id === 'adventurer'
        ? { lessons: 'Quêtes prêtes', practice: 'Défis réalisés', reward: 'Trophées gagnés', streak: 'Série active' }
        : activeTier.id === 'strategist'
          ? { lessons: 'Chapitres clés', practice: 'Sprints & essais', reward: 'Badges méthode', streak: 'Série régularité' }
          : { lessons: 'Fiches & cours', practice: 'Entraînements', reward: 'Paliers validés', streak: 'Régularité hebdo' };

  const masteryAvg =
    account.progress.length > 0
      ? Math.round(
          account.progress.reduce((sum, p) => sum + p.masteryScore, 0) / account.progress.length,
        )
      : Math.min(100, Math.round(((sp?.weeklyDoneMinutes ?? 45) / (sp?.weeklyGoalMinutes ?? 150)) * 100) || 35);

  const recommendedChapter =
    COMPLETE_CHAPTERS.find((c) => c.gradeCode === currentGrade) || COMPLETE_CHAPTERS[0];

  const handleProfileUpdate = async (patch: Record<string, unknown>) => {
    setErrorMsg('');
    try {
      const res = await authFetch('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) setErrorMsg(data.error || 'Erreur de mise à jour.');
      else {
        onAccountUpdated(data);
        setStatusMsg('Profil mis à jour.');
      }
    } catch {
      setErrorMsg('Erreur réseau.');
    }
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim()) return;
    const res = await authFetch('/api/parents/children', {
      method: 'POST',
      body: JSON.stringify({ childName, gradeCode: childGrade, schoolName: childSchool }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setChildName('');
      setStatusMsg('Profil enfant ajouté.');
    } else setErrorMsg(data.error || 'Erreur.');
  };

  const handleToggleChildTutor = async (childId: number, nextVal: boolean) => {
    const res = await authFetch(`/api/parents/children/${childId}`, {
      method: 'PATCH',
      body: JSON.stringify({ tutorAllowed: nextVal }),
    });
    const data = await res.json();
    if (res.ok) onAccountUpdated(data);
  };

  const handleDeleteAccount = async () => {
    const res = await authFetch('/api/account/me', { method: 'DELETE' });
    if (res.ok) onSignedOutAfterDelete();
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    const res = await authFetch('/api/teachers/classes', {
      method: 'POST',
      body: JSON.stringify({ name: className, gradeCode: classGrade }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setClassName('');
      setStatusMsg('Classe créée.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle.trim() || !assignClassId) return;
    const res = await authFetch('/api/teachers/assignments', {
      method: 'POST',
      body: JSON.stringify({
        classId: assignClassId,
        chapterSlug: assignChapter,
        title: assignTitle,
        dueDate: assignDue,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setAssignTitle('');
      setStatusMsg('Devoir assigné.');
    }
  };

  const handleCreateContentChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapTitle.trim()) return;
    const res = await authFetch('/api/admin/chapters', {
      method: 'POST',
      body: JSON.stringify({
        gradeCode: newChapGrade,
        subjectCode: newChapSubject,
        title: newChapTitle,
        summaryText: newChapSummary,
        publicationStatus: 'review',
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAdminOverview(data);
      setNewChapTitle('');
      setNewChapSummary('');
      setStatusMsg('Chapitre soumis pour validation éditoriale.');
    } else setErrorMsg(data.error || 'Erreur.');
  };

  const handleChapterStatusChange = async (
    chapterId: number,
    publicationStatus: 'published' | 'review' | 'draft',
  ) => {
    const res = await authFetch(`/api/admin/chapters/${chapterId}`, {
      method: 'PATCH',
      body: JSON.stringify({ publicationStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setAdminOverview(data);
      setStatusMsg('Statut éditorial mis à jour.');
    }
  };

  const handleExportTeacherReport = () => {
    const rows = [
      ['Classe', 'Niveau', 'Code Invitation', 'Devoirs assignés'],
      ...account.teacherClasses.map((cl) => [
        cl.name,
        cl.gradeCode,
        cl.inviteCode,
        String(account.assignments.filter((a) => a.classId === cl.id).length),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'savia-rapport-classes.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const studentNavItems = [
    { id: 'overview', label: 'Accueil', Icon: Home },
    { id: 'courses', label: 'Mes cours', Icon: BookOpen },
    { id: 'exercises', label: 'Mes exercices', Icon: CheckCircle2 },
    { id: 'assessments', label: 'Mes évaluations', Icon: ClipboardCheck },
    { id: 'progress', label: 'Mes progrès', Icon: BarChart3 },
    { id: 'achievements', label: 'Mes badges', Icon: Award },
    { id: 'profile', label: 'Mon profil', Icon: User },
  ] as const;

  // Ring geometry for circular progress chart
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - masteryAvg / 100);

  const unlockedBadgesCount =
    1 +
    ((sp?.streakDays ?? 1) >= 3 ? 1 : 0) +
    (account.progress.some((p) => p.status === 'mastered') ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {(statusMsg || errorMsg) && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold border ${
            errorMsg
              ? 'bg-[#FF7185]/15 border-[#FF7185]/40 text-[#1E1B3A]'
              : 'bg-[#46C7A5]/20 border-[#46C7A5]/45 text-[#1E1B3A]'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {/* 1. STUDENT DASHBOARD WITH PURPLE SIDEBAR MATCHING THE PHOTO */}
      {mode === 'student' && (
        <div className="rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Purple Gradient Sidebar */}
          <aside className="lg:col-span-3 bg-gradient-to-b from-[#6256D9] to-[#4A3EC0] text-white p-6 flex flex-col justify-between">
            <div>
              <div className="mb-7">
                <SaviaLogo variant="light" size="md" />
              </div>
              <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
                {studentNavItems.map(({ id, label, Icon }) => {
                  const active = studentSection === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setStudentSection(id)}
                      className={`px-4 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-3 whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#6256D9] shadow-sm'
                          : 'text-white/85 hover:bg-white/12'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-[#FFB84D]' : 'text-white/80'}`} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="hidden lg:block mt-8 pt-6 border-t border-white/15 space-y-3">
              <label className="block text-xs font-bold text-white/80">Niveau actuel</label>
              <select
                value={currentGrade}
                onChange={(e) => handleProfileUpdate({ gradeCode: e.target.value })}
                aria-label="Ma classe"
                className="w-full px-3.5 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code} className="text-[#1E1B3A]">
                    Classe : {g.code}
                  </option>
                ))}
              </select>
              <button
                onClick={onOpenTutor}
                className="w-full py-2.5 rounded-full bg-[#FFB84D] hover:bg-[#f2a835] text-[#1E1B3A] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demander à {companionGender === 'girl' ? 'Savia IA' : 'Savi IA'}</span>
              </button>
            </div>
          </aside>

          {/* Main Student Dashboard Canvas */}
          <div className="lg:col-span-9 p-6 sm:p-8 bg-[#FAF9FE] space-y-6">
            {/* Greeting Row + Active Companion Logic */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {currentCycle === 'lycee' ? (
                  <div className="w-12 h-12 rounded-2xl bg-[#6256D9] text-white flex items-center justify-center font-display font-bold text-lg">
                    {account.user.displayName.slice(0, 1).toUpperCase()}
                  </div>
                ) : (
                  <SaviIllustration mood="encouraging" size={56} companion={companionGender} />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFEBFD] text-[#6256D9] text-[11px] font-bold">
                      Palier {activeTier.stepNumber} · {activeTier.name} ({activeTier.gradesRange}
                      {activeTier.examLabel ? ` · ${activeTier.examLabel}` : ''})
                    </span>
                  </div>
                  <h1 className="font-display font-bold text-2xl text-[#1E1B3A]">
                    Bonjour {account.user.displayName} !
                  </h1>
                  <p className="text-sm text-[#1E1B3A]/75 font-semibold">
                    {tierCopy.greeting}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#6256D9]/20">
                  <button
                    type="button"
                    onClick={() => onChangeCompanionGender?.('boy')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      companionGender === 'boy'
                        ? 'bg-[#6256D9] text-white'
                        : 'text-[#1E1B3A]/70 hover:text-[#1E1B3A]'
                    }`}
                  >
                    <img
                      src="/assets/savi/savi_avatar_hd.png"
                      alt="Savi"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span>Savi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCompanionGender?.('girl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      companionGender === 'girl'
                        ? 'bg-[#FF7185] text-white'
                        : 'text-[#1E1B3A]/70 hover:text-[#1E1B3A]'
                    }`}
                  >
                    <img
                      src="/assets/savi/savia_girl_avatar_hd.png"
                      alt="Savia"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span>Savia</span>
                  </button>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF5DF] border border-[#FFB84D]/50">
                  <Star className="w-4 h-4 text-[#FFB84D] fill-[#FFB84D]" />
                  <span className="font-mono-num text-sm font-bold text-[#1E1B3A]">
                    {sp?.xpPoints ?? 0} pts
                  </span>
                </div>
              </div>
            </div>

            {(studentSection === 'overview' || studentSection === 'progress') && (
              <>
                {/* Middle 2-Column Hero Cards matching the photo */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Left: Mint Circular Progress Ring + Continue CTA */}
                  <div className="md:col-span-7 p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm flex items-center gap-5">
                    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r={ringRadius}
                          stroke="#E8F6F2"
                          strokeWidth="10"
                          fill="none"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r={ringRadius}
                          stroke="#46C7A5"
                          strokeWidth="10"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                        />
                      </svg>
                      <span className="absolute font-display font-bold text-xl text-[#1E1B3A] font-mono-num">
                        {masteryAvg}%
                      </span>
                    </div>

                    <div className="space-y-3 min-w-0">
                      <div>
                        <p className="text-xs font-bold text-[#6256D9]">
                          Mon parcours · {recommendedChapter.gradeCode}
                        </p>
                        <h2 className="font-display font-bold text-lg text-[#1E1B3A] leading-snug">
                          {recommendedChapter.title}
                        </h2>
                      </div>
                      <button
                        onClick={() => onOpenChapter(recommendedChapter.slug)}
                        className="px-5 py-2.5 rounded-full bg-[#6256D9] hover:bg-[#5146c4] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Continuer <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Right: Golden Celebration Card matching "Bravo ! +50 pts" */}
                  <div className="md:col-span-5 p-6 rounded-[24px] bg-gradient-to-br from-[#FFF3D6] to-[#FFE19C] border border-[#FFB84D]/50 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-display font-bold text-2xl text-[#1E1B3A]">Bravo !</p>
                      <p className="font-display font-bold text-lg text-[#B56900] font-mono-num">
                        +{sp?.xpPoints ?? 50} pts
                      </p>
                      <p className="text-xs text-[#1E1B3A]/75 mt-1 font-semibold">
                        Niveau {sp?.levelNumber ?? 1} · {sp?.weeklyDoneMinutes ?? 0}/{sp?.weeklyGoalMinutes ?? 150} min
                      </p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-white/75 flex items-center justify-center shrink-0 shadow-sm">
                      <Trophy className="w-9 h-9 text-[#FFB84D]" />
                    </div>
                  </div>
                </div>

                {/* Bottom 4 Pastel KPI Cards matching the photo */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-[20px] bg-[#EEF0FF] border border-[#6256D9]/15 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5 text-[#6256D9]" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-xl text-[#1E1B3A] font-mono-num">
                        {COMPLETE_CHAPTERS.length}
                      </p>
                      <p className="text-xs font-semibold text-[#1E1B3A]/75">{tierKpiLabels.lessons}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-[20px] bg-[#E8F9F3] border border-[#46C7A5]/25 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-[#46C7A5]" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-xl text-[#1E1B3A] font-mono-num">
                        {account.progress.reduce((acc, p) => acc + p.attemptsCount, 0)}
                      </p>
                      <p className="text-xs font-semibold text-[#1E1B3A]/75">{tierKpiLabels.practice}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-[20px] bg-[#FFF5DF] border border-[#FFB84D]/35 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <Star className="w-5 h-5 text-[#FFB84D]" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-xl text-[#1E1B3A] font-mono-num">
                        {unlockedBadgesCount}
                      </p>
                      <p className="text-xs font-semibold text-[#1E1B3A]/75">{tierKpiLabels.reward}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-[20px] bg-[#FFEBEF] border border-[#FF7185]/30 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5 text-[#FF7185]" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-xl text-[#1E1B3A] font-mono-num">
                        {sp?.streakDays ?? 1} j
                      </p>
                      <p className="text-xs font-semibold text-[#1E1B3A]/75">{tierKpiLabels.streak}</p>
                    </div>
                  </div>
                </div>

                {/* Progress by competency */}
                <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                    Mes progrès par compétence
                  </h2>
                  {account.progress.length === 0 ? (
                    <p className="text-sm text-[#1E1B3A]/70">
                      Réalise des exercices dans un chapitre pour afficher ton suivi détaillé ici.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {account.progress.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-xs font-mono-num text-[#1E1B3A]/60">{p.competencyCode}</p>
                            <p className="text-sm font-bold text-[#1E1B3A]">{p.competencyTitle}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-[#6256D9]">
                              {p.status === 'mastered' ? 'Maîtrisée' : 'En cours d’acquisition'}
                            </p>
                            <p className="text-xs font-mono-num text-[#1E1B3A]/70">{p.masteryScore}%</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {(studentSection === 'overview' || studentSection === 'courses' || studentSection === 'exercises') && (
              <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                  Leçons recommandées & exercices interactifs
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {COMPLETE_CHAPTERS.map((ch) => (
                    <button
                      key={ch.slug}
                      onClick={() => onOpenChapter(ch.slug)}
                      className="text-left p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 hover:border-[#6256D9] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#6256D9]">{ch.gradeCode}</p>
                        <p className="text-sm font-bold text-[#1E1B3A]">{ch.title}</p>
                      </div>
                      <BookOpen className="w-4 h-4 text-[#6256D9] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {studentSection === 'assessments' && (
              <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 space-y-3">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Mes évaluations</h2>
                {account.assessments.length === 0 ? (
                  <p className="text-sm text-[#1E1B3A]/70">
                    Aucune évaluation finale enregistrée pour l’instant.
                  </p>
                ) : (
                  account.assessments.map((a) => (
                    <div key={a.id} className="p-4 rounded-xl bg-[#F5F3EC] flex justify-between text-sm">
                      <span className="font-bold text-[#1E1B3A]">{a.title}</span>
                      <span className="font-mono-num font-bold text-[#6256D9]">{a.scorePercent}%</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {studentSection === 'achievements' && (
              <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                  Badges & défis personnels (sans classement compétitif)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { title: 'Premier Pas', desc: 'Première session complétée avec succès', unlocked: true },
                    { title: 'Régularité', desc: '3 jours d’apprentissage consécutifs', unlocked: (sp?.streakDays ?? 1) >= 3 },
                    { title: 'Maîtrise Confirmée', desc: 'Au moins 1 compétence validée à 80%+', unlocked: account.progress.some((p) => p.status === 'mastered') },
                  ].map((b) => (
                    <div
                      key={b.title}
                      className={`p-4 rounded-2xl border ${
                        b.unlocked ? 'bg-[#46C7A5]/15 border-[#46C7A5]' : 'bg-[#F5F3EC] border-[#1E1B3A]/10 opacity-65'
                      }`}
                    >
                      <Award className="w-6 h-6 text-[#FFB84D] mb-2" />
                      <p className="font-bold text-sm text-[#1E1B3A]">{b.title}</p>
                      <p className="text-xs text-[#1E1B3A]/75">{b.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {studentSection === 'profile' && (
              <div className="space-y-4 max-w-xl">
                <SaviaMascot
                  cycle={currentCycle}
                  gradeCode={currentGrade}
                  mood="celebrating"
                  companion={companionGender}
                  message={`${tierCopy.revisionReminder} (Niveau ${sp?.levelNumber ?? 1} · Série ${sp?.streakDays ?? 1} j)`}
                />
                <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Mon profil élève</h2>
                  <p className="text-sm text-[#1E1B3A]/80">
                    Nom : <strong>{account.user.displayName}</strong> · Classe : <strong>{currentGrade}</strong>
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-[#1E1B3A] mb-2">
                      Compagnon d’apprentissage actif
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onChangeCompanionGender?.('boy')}
                        className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                          companionGender === 'boy'
                            ? 'bg-[#EFEBFD] border-[#6256D9] text-[#1E1B3A]'
                            : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A]/75'
                        }`}
                      >
                        <img
                          src="/assets/savi/savi_avatar_hd.png"
                          alt="Savi"
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <span>Garçon connecté → Savi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeCompanionGender?.('girl')}
                        className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                          companionGender === 'girl'
                            ? 'bg-[#FFEBEF] border-[#FF7185] text-[#1E1B3A]'
                            : 'bg-[#F5F3EC] border-[#6256D9]/15 text-[#1E1B3A]/75'
                        }`}
                      >
                        <img
                          src="/assets/savi/savia_girl_avatar_hd.png"
                          alt="Savia"
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <span>Fille connectée → Savia</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E1B3A] mb-1">
                      Objectif hebdomadaire (minutes)
                    </label>
                    <select
                      value={sp?.weeklyGoalMinutes ?? 150}
                      onChange={(e) => handleProfileUpdate({ weeklyGoalMinutes: Number(e.target.value) })}
                      className="px-3 py-2 rounded-xl border border-[#6256D9]/25 bg-[#F5F3EC] text-sm font-semibold"
                    >
                      <option value={90}>90 min / semaine</option>
                      <option value={150}>150 min / semaine</option>
                      <option value={240}>240 min / semaine</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PARENT DASHBOARD */}
      {mode === 'parent' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#6256D9] mb-1">SAVIA Parents</p>
              <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
                Suivi familial & contrôle parental
              </h1>
            </div>
            <button
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-full border border-[#FF7185]/60 text-xs font-bold text-[#1E1B3A] hover:bg-[#FF7185]/15 inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#FF7185]" /> Supprimer mes données (RGPD)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleAddChild}
              className="lg:col-span-4 p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-4 self-start"
            >
              <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Lier un enfant</h2>
              <input
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Prénom de l’enfant"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              />
              <select
                value={childGrade}
                onChange={(e) => setChildGrade(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>{g.code}</option>
                ))}
              </select>
              <input
                value={childSchool}
                onChange={(e) => setChildSchool(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Enregistrer cet enfant
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              {account.children.map((ch) => (
                <div
                  key={ch.id}
                  className="p-5 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-bold text-[#6256D9]">
                      {ch.gradeCode} · {ch.schoolName}
                    </p>
                    <h3 className="font-display font-bold text-lg text-[#1E1B3A]">{ch.childName}</h3>
                    <p className="text-xs text-[#1E1B3A]/70 font-mono-num mt-1">
                      Temps hebdo : {ch.weeklyMinutes} min · Moyenne : {ch.averageScore}%
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleChildTutor(ch.id, !ch.tutorAllowed)}
                    className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                      ch.tutorAllowed
                        ? 'bg-[#46C7A5]/20 border-[#46C7A5] text-[#1E1B3A]'
                        : 'bg-white border-[#1E1B3A]/20 text-[#1E1B3A]/70'
                    }`}
                  >
                    Assistant IA : {ch.tutorAllowed ? 'Autorisé' : 'Désactivé'}
                  </button>
                </div>
              ))}

              <div className="p-5 rounded-[24px] bg-white border border-[#6256D9]/15 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-[#46C7A5]" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B3A]">Consentement parental vérifié</p>
                    <p className="text-xs text-[#1E1B3A]/70">Protection des mineurs (Tunisie & RGPD).</p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    handleProfileUpdate({
                      parentalConsentVerified: !account.user.parentalConsentVerified,
                    })
                  }
                  className="px-4 py-2 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
                >
                  {account.user.parentalConsentVerified ? 'Confirmé' : 'Valider'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. TEACHER DASHBOARD */}
      {mode === 'teacher' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#6256D9] mb-1">SAVIA Enseignants</p>
              <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
                Classes, devoirs & création de leçons
              </h1>
            </div>
            <button
              onClick={handleExportTeacherReport}
              className="px-4 py-2 rounded-full border border-[#1E1B3A]/20 text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Download className="w-4 h-4" /> Rapport CSV
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleCreateClass}
                className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-4"
              >
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Créer une classe</h2>
                <input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Ex. 4e B — Mathématiques"
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                />
                <select
                  value={classGrade}
                  onChange={(e) => setClassGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>{g.code}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
                >
                  Créer la classe
                </button>
              </form>

              <form
                onSubmit={handleCreateAssignment}
                className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-4"
              >
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Assigner un devoir</h2>
                <select
                  value={assignClassId}
                  onChange={(e) => setAssignClassId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                >
                  {account.teacherClasses.length === 0 ? (
                    <option value={0}>Créez d’abord une classe</option>
                  ) : (
                    account.teacherClasses.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name} ({cl.gradeCode})
                      </option>
                    ))
                  )}
                </select>
                <select
                  value={assignChapter}
                  onChange={(e) => setAssignChapter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                >
                  {COMPLETE_CHAPTERS.map((ch) => (
                    <option key={ch.slug} value={ch.slug}>
                      {ch.gradeCode} — {ch.title}
                    </option>
                  ))}
                </select>
                <input
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Titre du devoir"
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                />
                <input
                  type="date"
                  value={assignDue}
                  onChange={(e) => setAssignDue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
                />
                <button
                  type="submit"
                  disabled={account.teacherClasses.length === 0}
                  className="w-full py-2.5 rounded-full bg-[#46C7A5] text-[#1E1B3A] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Assigner aux élèves
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A] inline-flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#6256D9]" /> Mes classes
                </h2>
                {account.teacherClasses.map((cl) => (
                  <div
                    key={cl.id}
                    className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-sm text-[#1E1B3A]">{cl.name}</p>
                      <p className="text-xs text-[#1E1B3A]/65">Niveau {cl.gradeCode}</p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#6256D9]">
                      Code : {cl.inviteCode}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Devoirs assignés</h2>
                {account.assignments.map((a) => (
                  <div key={a.id} className="p-3.5 rounded-xl bg-[#F5F3EC] flex justify-between text-xs">
                    <span className="font-bold text-[#1E1B3A]">{a.title}</span>
                    <span className="font-mono-num text-[#1E1B3A]/70">{a.dueDate}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. CONTENT MANAGER & 5. ADMINISTRATOR */}
      {(mode === 'content_manager' || mode === 'admin') && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-bold text-[#6256D9] mb-1">
              {mode === 'content_manager'
                ? 'Espace Gestionnaire de Contenus · Création & Approbation'
                : 'Administration SAVIA · Gouvernance & Audit'}
            </p>
            <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
              {mode === 'content_manager'
                ? 'Éditeur & validation des ressources pédagogiques'
                : 'Back-office Administrateur'}
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleCreateContentChapter}
              className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-4 self-start"
            >
              <h2 className="font-display font-bold text-lg text-[#1E1B3A] inline-flex items-center gap-2">
                <FilePlus2 className="w-5 h-5 text-[#6256D9]" /> Créer une nouvelle ressource / leçon
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newChapGrade}
                  onChange={(e) => setNewChapGrade(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-xs font-bold"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>{g.code}</option>
                  ))}
                </select>
                <select
                  value={newChapSubject}
                  onChange={(e) => setNewChapSubject(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-xs font-bold"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.code} value={s.code}>{s.name}</option>
                  ))}
                </select>
              </div>
              <input
                value={newChapTitle}
                onChange={(e) => setNewChapTitle(e.target.value)}
                placeholder="Titre du chapitre ou de la leçon"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              />
              <textarea
                rows={3}
                value={newChapSummary}
                onChange={(e) => setNewChapSummary(e.target.value)}
                placeholder="Objectifs pédagogiques et résumé du cours..."
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-[#F5F3EC] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
              >
                Soumettre pour approbation
              </button>
            </form>

            <div className="lg:col-span-7 space-y-6">
              {!adminOverview ? (
                <p className="text-sm text-[#1E1B3A]/70">Chargement des ressources...</p>
              ) : (
                <>
                  <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                    <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                      Workflow de publication des chapitres
                    </h2>
                    {adminOverview.chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="p-4 rounded-xl bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#6256D9]">
                            {ch.gradeCode} · {ch.isCompleteContent ? 'Complet 17 étapes' : 'Module'}
                          </p>
                          <p className="font-bold text-sm text-[#1E1B3A]">{ch.title}</p>
                        </div>
                        <select
                          value={ch.publicationStatus}
                          onChange={(e) =>
                            handleChapterStatusChange(
                              ch.id,
                              e.target.value as 'published' | 'review' | 'draft',
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-[#6256D9]/25 bg-white text-xs font-bold"
                        >
                          <option value="published">Publié</option>
                          <option value="review">En révision</option>
                          <option value="draft">Brouillon</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  {mode === 'admin' && (
                    <div className="p-6 rounded-[24px] bg-white border border-[#6256D9]/15 shadow-sm space-y-3">
                      <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                        Journal d’audit & utilisateurs ({adminOverview.users.length})
                      </h2>
                      {adminOverview.curricula.map((cur) => (
                        <div key={cur.id} className="p-3 rounded-xl bg-[#46C7A5]/15 text-xs text-[#1E1B3A]">
                          <CheckCircle2 className="w-4 h-4 text-[#46C7A5] inline mr-1.5" />
                          <strong>{cur.code}</strong> — {cur.name}
                        </div>
                      ))}
                      <div className="space-y-2 max-h-52 overflow-y-auto pt-2">
                        {adminOverview.auditLogs.map((log) => (
                          <div key={log.id} className="p-2.5 rounded-lg bg-[#F5F3EC] text-xs">
                            <span className="font-mono-num font-bold text-[#6256D9]">{log.action}</span>{' '}
                            <span className="text-[#1E1B3A]">{log.details}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
