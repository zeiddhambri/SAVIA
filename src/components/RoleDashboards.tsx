import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { COMPLETE_CHAPTERS, GRADES } from '../data/curriculumCatalog.ts';
import type { AccountBundle } from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviaMascot } from './SaviaBrand.tsx';

interface RoleDashboardsProps {
  mode: 'student' | 'parent' | 'teacher' | 'admin';
  isAuthenticated: boolean;
  account: AccountBundle | null;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onSignIn: () => void;
  onOpenChapter: (slug: string) => void;
  onOpenTutor: () => void;
  onSignedOutAfterDelete: () => void;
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
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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

  // Admin state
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
    if (mode === 'admin' && isAuthenticated) {
      authFetch('/api/admin/overview')
        .then((r) => r.json())
        .then((d) => setAdminOverview(d))
        .catch(() => setErrorMsg('Impossible de charger les données administrateur.'));
    }
  }, [mode, isAuthenticated]);

  useEffect(() => {
    if (account?.teacherClasses && account.teacherClasses.length > 0 && assignClassId === 0) {
      setAssignClassId(account.teacherClasses[0].id);
    }
  }, [account?.teacherClasses, assignClassId]);

  if (!isAuthenticated || !account) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-5">
        <div className="p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
          <h1 className="font-display font-extrabold text-2xl text-[#0B2D5B]">
            Connectez-vous pour accéder à votre espace {mode === 'student' ? 'Élève' : mode === 'parent' ? 'Parents' : mode === 'teacher' ? 'Enseignants' : 'Administrateur'}
          </h1>
          <p className="text-sm text-[#0B2D5B]/75 max-w-lg mx-auto">
            Vos progrès, compétences, classes, profils enfants et évaluations sont sauvegardés en
            sécurité dans votre base PostgreSQL SAVIA dès votre connexion.
          </p>
          <button
            onClick={onSignIn}
            className="px-6 py-3 rounded-xl bg-[#00B4A6] hover:bg-[#009b8f] text-white font-semibold text-sm cursor-pointer"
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
    try {
      const res = await authFetch('/api/parents/children', {
        method: 'POST',
        body: JSON.stringify({ childName, gradeCode: childGrade, schoolName: childSchool }),
      });
      const data = await res.json();
      if (res.ok) {
        onAccountUpdated(data);
        setChildName('');
        setStatusMsg('Profil enfant ajouté.');
      } else {
        setErrorMsg(data.error || 'Erreur.');
      }
    } catch {
      setErrorMsg('Erreur réseau.');
    }
  };

  const handleToggleChildTutor = async (childId: number, nextVal: boolean) => {
    try {
      const res = await authFetch(`/api/parents/children/${childId}`, {
        method: 'PATCH',
        body: JSON.stringify({ tutorAllowed: nextVal }),
      });
      const data = await res.json();
      if (res.ok) onAccountUpdated(data);
    } catch {
      setErrorMsg('Impossible de modifier l’autorisation.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await authFetch('/api/account/me', { method: 'DELETE' });
      if (res.ok) {
        onSignedOutAfterDelete();
      }
    } catch {
      setErrorMsg('Impossible de supprimer les données.');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    try {
      const res = await authFetch('/api/teachers/classes', {
        method: 'POST',
        body: JSON.stringify({ name: className, gradeCode: classGrade }),
      });
      const data = await res.json();
      if (res.ok) {
        onAccountUpdated(data);
        setClassName('');
        setStatusMsg('Classe créée avec code d’invitation.');
      }
    } catch {
      setErrorMsg('Erreur réseau.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle.trim() || !assignClassId) return;
    try {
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
        setStatusMsg('Devoir assigné à la classe.');
      }
    } catch {
      setErrorMsg('Erreur réseau.');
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

  const handleChapterStatusChange = async (
    chapterId: number,
    publicationStatus: 'published' | 'review' | 'draft',
  ) => {
    try {
      const res = await authFetch(`/api/admin/chapters/${chapterId}`, {
        method: 'PATCH',
        body: JSON.stringify({ publicationStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setAdminOverview(data);
        setStatusMsg('Statut éditorial mis à jour.');
      }
    } catch {
      setErrorMsg('Impossible de mettre à jour le chapitre.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {(statusMsg || errorMsg) && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            errorMsg
              ? 'bg-[#FF8C42]/15 border-[#FF8C42]/40 text-[#0B2D5B]'
              : 'bg-[#D6F5E3]/45 border-[#00B4A6]/35 text-[#0B2D5B]'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {/* ESPACE ÉLÈVE */}
      {mode === 'student' && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#00B4A6] mb-1">
                {currentCycle === 'primaire'
                  ? 'SAVIA Kids · Espace élève'
                  : currentCycle === 'lycee'
                    ? 'SAVIA Lycée · Espace performance'
                    : 'SAVIA Collège · Espace élève'}
              </p>
              <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
                Bonjour, {account.user.displayName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={currentGrade}
                onChange={(e) => handleProfileUpdate({ gradeCode: e.target.value })}
                aria-label="Ma classe"
                className="px-3.5 py-2 rounded-xl border border-[#0B2D5B]/20 bg-white text-xs font-bold text-[#0B2D5B]"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>
                    Classe : {g.code}
                  </option>
                ))}
              </select>
              <button
                onClick={onOpenTutor}
                className="px-4 py-2 rounded-xl bg-[#0B2D5B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F4C430]" /> Tuteur IA
              </button>
            </div>
          </div>

          <SaviaMascot
            cycle={currentCycle}
            message={`Tu es au niveau ${sp?.levelNumber ?? 1} avec ${sp?.xpPoints ?? 0} XP. Continue à ton rythme !`}
          />

          {/* KPI STRIP */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-[#0B2D5B]/12">
              <p className="text-xs text-[#0B2D5B]/65">Points d’apprentissage</p>
              <p className="font-display font-extrabold text-2xl text-[#00B4A6] font-mono-num mt-1">
                {sp?.xpPoints ?? 0} XP
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#0B2D5B]/12">
              <p className="text-xs text-[#0B2D5B]/65">Étoiles obtenues</p>
              <p className="font-display font-extrabold text-2xl text-[#F4C430] font-mono-num mt-1">
                {sp?.starsCount ?? 0}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#0B2D5B]/12">
              <p className="text-xs text-[#0B2D5B]/65">Objectif semaine</p>
              <p className="font-display font-extrabold text-2xl text-[#0B2D5B] font-mono-num mt-1">
                {sp?.weeklyDoneMinutes ?? 0} / {sp?.weeklyGoalMinutes ?? 150} min
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#0B2D5B]/12">
              <p className="text-xs text-[#0B2D5B]/65">Compétences maîtrisées</p>
              <p className="font-display font-extrabold text-2xl text-[#0B2D5B] font-mono-num mt-1">
                {account.progress.filter((p) => p.status === 'mastered').length}
              </p>
            </div>
          </div>

          {/* ADAPTIVE ENGINE + MISSIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#0B2D5B]">
                Suivi adaptatif des compétences & répétition espacée
              </h2>
              {account.progress.length === 0 ? (
                <p className="text-sm text-[#0B2D5B]/70">
                  Complète des exercices dans un chapitre pour activer ton suivi adaptatif
                  personnalisé.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {account.progress.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-mono-num text-[#0B2D5B]/60">{p.competencyCode}</p>
                        <p className="text-sm font-semibold text-[#0B2D5B]">{p.competencyTitle}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-[#00B4A6]">
                          {p.status === 'mastered' ? 'Maîtrisée' : 'En cours d’acquisition'}
                        </p>
                        <p className="text-xs font-mono-num text-[#0B2D5B]/65">{p.masteryScore}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#0B2D5B]">
                Missions & chapitres recommandés
              </h2>
              <div className="space-y-3">
                {COMPLETE_CHAPTERS.map((ch) => (
                  <button
                    key={ch.slug}
                    onClick={() => onOpenChapter(ch.slug)}
                    className="w-full text-left p-3.5 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 hover:border-[#00B4A6] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#00B4A6]">{ch.gradeCode}</p>
                      <p className="text-sm font-bold text-[#0B2D5B]">{ch.title}</p>
                    </div>
                    <BookOpen className="w-4 h-4 text-[#00B4A6] shrink-0" />
                  </button>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-[#D6F5E3]/35 border border-[#00B4A6]/25 flex items-center gap-3">
                <Award className="w-5 h-5 text-[#FF8C42] shrink-0" />
                <p className="text-xs text-[#0B2D5B]">
                  Défi du jour : réalise 1 quiz complet pour progresser sans pression.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ESPACE PARENTS */}
      {mode === 'parent' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#00B4A6] mb-1">SAVIA Parents</p>
              <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
                Accompagnement familial & contrôle parental
              </h1>
            </div>
            <button
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-xl border border-[#FF8C42]/50 text-xs font-semibold text-[#0B2D5B] hover:bg-[#FF8C42]/10 inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#FF8C42]" /> Supprimer mes données (RGPD)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleAddChild}
              className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4 self-start"
            >
              <h2 className="font-display font-bold text-lg text-[#0B2D5B]">Ajouter un enfant</h2>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Prénom</label>
                <input
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Ex. Yasmine"
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Classe</label>
                <select
                  value={childGrade}
                  onChange={(e) => setChildGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>{g.code}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2D5B] mb-1">Établissement</label>
                <input
                  value={childSchool}
                  onChange={(e) => setChildSchool(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#00B4A6] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Enregistrer cet enfant
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              {account.children.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 text-sm text-[#0B2D5B]/75">
                  Aucun profil enfant ajouté pour l’instant. Ajoute un ou plusieurs enfants pour
                  suivre leur temps d’apprentissage et gérer l’accès au tuteur IA.
                </div>
              ) : (
                account.children.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-5 rounded-2xl bg-white border border-[#0B2D5B]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#00B4A6]">
                        {ch.gradeCode} · {ch.schoolName}
                      </p>
                      <h3 className="font-display font-bold text-lg text-[#0B2D5B]">{ch.childName}</h3>
                      <p className="text-xs text-[#0B2D5B]/70 font-mono-num mt-1">
                        Temps hebdo : {ch.weeklyMinutes} min · Moyenne : {ch.averageScore}%
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleChildTutor(ch.id, !ch.tutorAllowed)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        ch.tutorAllowed
                          ? 'bg-[#D6F5E3]/50 border-[#00B4A6] text-[#0B2D5B]'
                          : 'bg-white border-[#0B2D5B]/20 text-[#0B2D5B]/70'
                      }`}
                    >
                      Tuteur IA : {ch.tutorAllowed ? 'Autorisé' : 'Désactivé'}
                    </button>
                  </div>
                ))
              )}

              <div className="p-5 rounded-2xl bg-[#FFFDF7] border border-[#0B2D5B]/12 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-[#00B4A6]" />
                  <div>
                    <p className="text-sm font-bold text-[#0B2D5B]">Consentement parental vérifié</p>
                    <p className="text-xs text-[#0B2D5B]/70">
                      Conformité RGPD & protection des mineurs en Tunisie.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    handleProfileUpdate({
                      parentalConsentVerified: !account.user.parentalConsentVerified,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-[#0B2D5B] text-white text-xs font-semibold cursor-pointer"
                >
                  {account.user.parentalConsentVerified ? 'Confirmé' : 'Valider le consentement'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ESPACE ENSEIGNANTS */}
      {mode === 'teacher' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#00B4A6] mb-1">SAVIA Enseignants</p>
              <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
                Gestion de classes, devoirs & remédiation
              </h1>
            </div>
            <button
              onClick={handleExportTeacherReport}
              className="px-4 py-2 rounded-xl border border-[#0B2D5B]/20 text-xs font-semibold text-[#0B2D5B] inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Download className="w-4 h-4" /> Télécharger le rapport CSV
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleCreateClass}
                className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4"
              >
                <h2 className="font-display font-bold text-lg text-[#0B2D5B]">Créer une classe</h2>
                <input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Ex. 4e B — Mathématiques"
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
                <select
                  value={classGrade}
                  onChange={(e) => setClassGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>{g.code}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#00B4A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Créer la classe
                </button>
              </form>

              <form
                onSubmit={handleCreateAssignment}
                className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4"
              >
                <h2 className="font-display font-bold text-lg text-[#0B2D5B]">Assigner un devoir</h2>
                <select
                  value={assignClassId}
                  onChange={(e) => setAssignClassId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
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
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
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
                  placeholder="Titre du devoir ou quiz"
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
                <input
                  type="date"
                  value={assignDue}
                  onChange={(e) => setAssignDue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0B2D5B]/20 bg-[#FFFDF7] text-sm"
                />
                <button
                  type="submit"
                  disabled={account.teacherClasses.length === 0}
                  className="w-full py-2.5 rounded-xl bg-[#0B2D5B] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Assigner aux élèves
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-3">
                <h2 className="font-display font-bold text-lg text-[#0B2D5B] inline-flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#00B4A6]" /> Mes classes
                </h2>
                {account.teacherClasses.length === 0 ? (
                  <p className="text-sm text-[#0B2D5B]/70">Aucune classe créée pour le moment.</p>
                ) : (
                  account.teacherClasses.map((cl) => (
                    <div
                      key={cl.id}
                      className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#0B2D5B]">{cl.name}</p>
                        <p className="text-xs text-[#0B2D5B]/65">
                          Niveau {cl.gradeCode} · {cl.schoolYear}
                        </p>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#00B4A6]">
                        Code : {cl.inviteCode}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-3">
                <h2 className="font-display font-bold text-lg text-[#0B2D5B]">Devoirs assignés</h2>
                {account.assignments.length === 0 ? (
                  <p className="text-sm text-[#0B2D5B]/70">Aucun devoir assigné.</p>
                ) : (
                  account.assignments.map((a) => (
                    <div key={a.id} className="p-3.5 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 flex justify-between text-xs">
                      <span className="font-bold text-[#0B2D5B]">{a.title}</span>
                      <span className="font-mono-num text-[#0B2D5B]/70">Pour le {a.dueDate}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ESPACE ADMINISTRATEUR */}
      {mode === 'admin' && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-semibold text-[#00B4A6] mb-1">Back-office éditorial & conformité</p>
            <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
              Administration SAVIA
            </h1>
          </div>

          {!adminOverview ? (
            <p className="text-sm text-[#0B2D5B]/70">Chargement du back-office...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-4">
                <h2 className="font-display font-bold text-lg text-[#0B2D5B]">
                  Validation pédagogique des chapitres
                </h2>
                <div className="space-y-3">
                  {adminOverview.chapters.map((ch) => (
                    <div
                      key={ch.id}
                      className="p-4 rounded-xl bg-[#FFFDF7] border border-[#0B2D5B]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#00B4A6]">
                          {ch.gradeCode} · {ch.isCompleteContent ? 'Complet 17 étapes' : 'Module'}
                        </p>
                        <p className="font-bold text-sm text-[#0B2D5B]">{ch.title}</p>
                      </div>
                      <select
                        value={ch.publicationStatus}
                        onChange={(e) =>
                          handleChapterStatusChange(
                            ch.id,
                            e.target.value as 'published' | 'review' | 'draft',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#0B2D5B]/20 bg-white text-xs font-semibold"
                      >
                        <option value="published">Publié</option>
                        <option value="review">En validation</option>
                        <option value="draft">Brouillon</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-3">
                  <h2 className="font-display font-bold text-lg text-[#0B2D5B]">
                    Référentiels & Établissements ({adminOverview.schools.length})
                  </h2>
                  {adminOverview.curricula.map((cur) => (
                    <div key={cur.id} className="p-3 rounded-xl bg-[#D6F5E3]/30 text-xs text-[#0B2D5B]">
                      <CheckCircle2 className="w-4 h-4 text-[#00B4A6] inline mr-1.5" />
                      <strong>{cur.code}</strong> — {cur.name}
                    </div>
                  ))}
                </div>

                <div className="p-6 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-3">
                  <h2 className="font-display font-bold text-lg text-[#0B2D5B]">
                    Journal des opérations récentes
                  </h2>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {adminOverview.auditLogs.map((log) => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-[#FFFDF7] border border-[#0B2D5B]/8 text-xs">
                        <span className="font-mono-num font-bold text-[#00B4A6]">{log.action}</span>{' '}
                        <span className="text-[#0B2D5B]">{log.details}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
