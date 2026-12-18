import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  FileCheck2,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { GRADES } from '../data/curriculumCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  AccountBundle,
  ConsentScope,
  ParentProDashboardPayload,
  ParentTeacherThreadView,
  ReportPeriod,
} from '../types/savia.ts';
import {
  CompetencyStateInline,
  FourStateDistributionBar,
  SecureMessagingPanel,
  TimeAndScoreChart,
} from './ProChartsAndBadges.tsx';

interface ParentProDashboardProps {
  account: AccountBundle;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onSignedOutAfterDelete: () => void;
}

type ParentSection =
  | 'overview'
  | 'reports'
  | 'competencies'
  | 'activities'
  | 'messaging'
  | 'privacy';

export const ParentProDashboard: React.FC<ParentProDashboardProps> = ({
  account,
  onAccountUpdated,
  onSignedOutAfterDelete,
}) => {
  const [section, setSection] = useState<ParentSection>('overview');
  const [period, setPeriod] = useState<ReportPeriod>('weekly');
  const [selectedChildId, setSelectedChildId] = useState<number | undefined>(undefined);
  const [dashboard, setDashboard] = useState<ParentProDashboardPayload | null>(null);
  const [threads, setThreads] = useState<ParentTeacherThreadView[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add child modal / inline panel
  const [showAddChild, setShowAddChild] = useState(false);
  const [childName, setChildName] = useState('');
  const [childGrade, setChildGrade] = useState('CP');
  const [childSchool, setChildSchool] = useState('École Robert Desnos — Tunis');
  const [weeklyGoal, setWeeklyGoal] = useState(150);
  const [inviteCodeJoin, setInviteCodeJoin] = useState('');

  // Filter competencies by state
  const [compFilter, setCompFilter] = useState<
    'all' | 'acquired' | 'in_progress' | 'to_reinforce' | 'not_evaluated'
  >('all');

  const isParentOrAdmin = account.user.role === 'parent' || account.user.role === 'admin';

  const loadParentData = async (childIdOverride?: number, periodOverride?: ReportPeriod, logView = false) => {
    if (!isParentOrAdmin) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams();
      if (childIdOverride ?? selectedChildId) {
        qs.set('childId', String(childIdOverride ?? selectedChildId));
      }
      qs.set('period', periodOverride ?? period);
      if (logView) qs.set('logView', '1');

      const [dashRes, msgRes] = await Promise.all([
        authFetch(`/api/pro/parent/dashboard?${qs.toString()}`),
        authFetch('/api/pro/messages'),
      ]);
      if (dashRes.ok) {
        const data = (await dashRes.json()) as ParentProDashboardPayload;
        setDashboard(data);
        if (!selectedChildId && data.children.length > 0) {
          setSelectedChildId(data.children[0].id);
        }
      } else {
        const err = await dashRes.json().catch(() => ({}));
        setErrorMsg(err.error || 'Impossible de charger votre espace parents.');
      }
      if (msgRes.ok) {
        const mData = await msgRes.json();
        setThreads(mData.threads || []);
      }
    } catch {
      setErrorMsg('Erreur réseau lors du chargement des rapports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParentData(selectedChildId, period, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isParentOrAdmin, selectedChildId, period]);

  const handleActivateParentRole = async () => {
    setErrorMsg('');
    const res = await authFetch('/api/account/profile', {
      method: 'PATCH',
      body: JSON.stringify({ role: 'parent', parentalConsentVerified: true }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setStatusMsg('Espace Parents activé et consentement parental enregistré.');
    } else {
      setErrorMsg(data.error || 'Activation impossible.');
    }
  };

  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim()) return;
    setErrorMsg('');
    const res = await authFetch('/api/pro/parent/children', {
      method: 'POST',
      body: JSON.stringify({
        childName: childName.trim(),
        gradeCode: childGrade,
        schoolName: childSchool,
        weeklyGoalMinutes: weeklyGoal,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setDashboard(data.dashboard);
      if (data.created?.id) setSelectedChildId(data.created.id);
      setChildName('');
      setShowAddChild(false);
      setStatusMsg('Dossier enfant créé avec isolement familial et consentement initialisé.');
    } else {
      setErrorMsg(data.error || 'Impossible d’ajouter cet enfant.');
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const childId = dashboard?.selectedChildReport?.child.id;
    if (!childId || !inviteCodeJoin.trim()) return;
    setErrorMsg('');
    const res = await authFetch(`/api/pro/parent/children/${childId}/join-class`, {
      method: 'POST',
      body: JSON.stringify({ inviteCode: inviteCodeJoin.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setDashboard(data);
      setInviteCodeJoin('');
      setStatusMsg('Enfant rattaché à la classe avec succès.');
      const msgRes = await authFetch('/api/pro/messages');
      if (msgRes.ok) {
        const m = await msgRes.json();
        setThreads(m.threads || []);
      }
    } else {
      setErrorMsg(data.error || 'Code d’invitation invalide.');
    }
  };

  const handleToggleConsent = async (scope: ConsentScope, granted: boolean) => {
    const childId = dashboard?.selectedChildReport?.child.id;
    if (!childId) return;
    const res = await authFetch('/api/pro/parent/consent', {
      method: 'PATCH',
      body: JSON.stringify({ childId, scope, granted }),
    });
    const data = await res.json();
    if (res.ok) {
      setDashboard(data);
      setStatusMsg(`Préférence de consentement mise à jour et journalisée.`);
    } else {
      setErrorMsg(data.error || 'Erreur lors de la mise à jour du consentement.');
    }
  };

  const handleExportCsv = async () => {
    const report = dashboard?.selectedChildReport;
    if (!report) return;
    await authFetch('/api/pro/parent/export-log', {
      method: 'POST',
      body: JSON.stringify({
        childId: report.child.id,
        childName: report.child.childName,
        format: `CSV-${period}`,
      }),
    });

    const rows = [
      ['Enfant', 'Niveau', 'Matière', 'Compétence', 'État', 'Score (%)', 'Tentatives'],
      ...report.competencies.map((c) => [
        report.child.childName,
        report.child.gradeCode,
        c.subjectLabel,
        c.competencyTitle,
        c.state === 'acquired'
          ? 'Acquise'
          : c.state === 'in_progress'
            ? 'En cours d’acquisition'
            : c.state === 'to_reinforce'
              ? 'À renforcer'
              : 'Non encore évaluée',
        c.masteryScore === null ? 'Non évalué' : String(c.masteryScore),
        String(c.attemptsCount),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `savia-rapport-${report.child.childName.toLowerCase()}-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    loadParentData(report.child.id, period, false);
  };

  const handleDeleteAll = async () => {
    const res = await authFetch('/api/account/me', { method: 'DELETE' });
    if (res.ok) onSignedOutAfterDelete();
  };

  if (!isParentOrAdmin) {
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
                Espace réservé aux comptes Parents / Tuteurs légaux
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed">
            Votre session actuelle est enregistrée avec le rôle <strong>{account.user.role}</strong>. Pour protéger les données des mineurs et séparer les environnements, les rapports familiaux, consentements et échanges enseignants nécessitent un profil Parent vérifié.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleActivateParentRole}
              className="px-4 py-2.5 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Activer mon profil Parent & confirmer le consentement parental
            </button>
          </div>
        </div>
      </div>
    );
  }

  const report = dashboard?.selectedChildReport || null;
  const navItems: Array<{ id: ParentSection; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Vue d’ensemble', Icon: LayoutDashboard },
    { id: 'reports', label: 'Rapports périodiques', Icon: BarChart3 },
    { id: 'competencies', label: 'Compétences & difficultés', Icon: BookOpen },
    { id: 'activities', label: 'Évaluations & activités', Icon: FileCheck2 },
    { id: 'messaging', label: 'Messagerie enseignants', Icon: MessageSquare },
    { id: 'privacy', label: 'Consentement & accès', Icon: ShieldCheck },
  ];

  const filteredCompetencies =
    report?.competencies.filter((c) => (compFilter === 'all' ? true : c.state === compFilter)) || [];

  return (
    <div className="font-pro bg-[#F8FAFC] min-h-[calc(100vh-110px)] border-t border-[#E2E8F0]">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12">
        {/* Adult Sidebar (248px equivalent on desktop) */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-white border-b lg:border-b-0 lg:border-r border-[#E2E8F0] p-5 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#4F46E5]">SAVIA Pro</p>
              <h2 className="text-base font-bold text-[#0F172A]">Espace Parents</h2>
            </div>

            {/* Child Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#475569]">Dossier enfant</label>
                <button
                  type="button"
                  onClick={() => setShowAddChild((v) => !v)}
                  className="text-xs font-semibold text-[#4F46E5] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter
                </button>
              </div>
              {dashboard && dashboard.children.length > 0 ? (
                <select
                  value={report?.child.id ?? ''}
                  onChange={(e) => setSelectedChildId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A]"
                >
                  {dashboard.children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.childName} ({c.gradeCode})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-[#64748B]">Aucun enfant enregistré</p>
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

          <div className="hidden lg:block pt-4 border-t border-[#E2E8F0] space-y-2 text-xs text-[#64748B]">
            <p className="font-semibold text-[#0F172A]">Protection des mineurs</p>
            <p className="leading-relaxed">
              Les conversations privées avec l’assistant IA ne sont jamais affichées. Seuls les acquis pédagogiques sont synthétisés.
            </p>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 xl:col-span-10 p-6 sm:p-8 space-y-6">
          {/* Top Workspace Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs text-[#64748B]">
                SAVIA Parents <span aria-hidden="true">/</span>{' '}
                {report ? `${report.child.childName} (${report.child.gradeCode})` : 'Configuration familiale'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5">
                {section === 'overview' && 'Suivi pédagogique et recommandations'}
                {section === 'reports' && 'Rapports quotidiens, hebdomadaires et mensuels'}
                {section === 'competencies' && 'Cartographie des compétences et points à renforcer'}
                {section === 'activities' && 'Évaluations, devoirs et temps d’apprentissage'}
                {section === 'messaging' && 'Communication sécurisée avec les enseignants'}
                {section === 'privacy' && 'Consentements parentaux et journal des accès'}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {report && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-4 py-2 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exporter le bilan CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAddChild((v) => !v)}
                className="px-4 py-2 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Ajouter un enfant</span>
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

          {/* Add Child Form Panel */}
          {showAddChild && (
            <form
              onSubmit={handleCreateChild}
              className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">Créer un dossier élève protégé</h2>
                <button
                  type="button"
                  onClick={() => setShowAddChild(false)}
                  className="text-xs text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  Fermer
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Prénom de l’enfant"
                  required
                  className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                />
                <select
                  value={childGrade}
                  onChange={(e) => setChildGrade(e.target.value)}
                  className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs bg-white"
                >
                  {GRADES.map((g) => (
                    <option key={g.code} value={g.code}>
                      {g.code} — {g.label}
                    </option>
                  ))}
                </select>
                <input
                  value={childSchool}
                  onChange={(e) => setChildSchool(e.target.value)}
                  placeholder="Établissement scolaire"
                  className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs"
                />
                <input
                  type="number"
                  min={30}
                  max={600}
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                  placeholder="Objectif min/sem"
                  className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-mono-num"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer"
              >
                Enregistrer le dossier familial
              </button>
            </form>
          )}

          {loading && !dashboard ? (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 rounded-lg border border-[#E2E8F0] bg-white animate-pulse" />
              ))}
            </div>
          ) : !report ? (
            <div className="border border-[#E2E8F0] rounded-lg bg-white p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#0F172A]">
                Ajoutez votre premier enfant pour démarrer le suivi SAVIA Parents
              </p>
              <p className="text-xs text-[#64748B] max-w-lg mx-auto">
                Chaque dossier enfant dispose de ses propres rapports quotidiens/hebdomadaires/mensuels, d’un code famille sécurisé et de paramètres de consentement parental dédiés.
              </p>
              <button
                type="button"
                onClick={() => setShowAddChild(true)}
                className="px-4 py-2 rounded-md bg-[#4F46E5] text-white text-xs font-semibold cursor-pointer"
              >
                Créer un premier dossier enfant
              </button>
            </div>
          ) : (
            <>
              {/* Toolbar: Report Period + Family Code & Class Join */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-lg px-4 py-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">{report.child.childName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{report.child.gradeCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{report.child.schoolName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Code famille :{' '}
                    <strong className="font-mono-num text-[#0F172A]">{report.child.familyLinkCode}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md self-start lg:self-auto">
                  {(
                    [
                      { id: 'daily', label: 'Quotidien' },
                      { id: 'weekly', label: 'Hebdomadaire' },
                      { id: 'monthly', label: 'Mensuel' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeriod(p.id)}
                      className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        period === p.id
                          ? 'bg-white text-[#0F172A] shadow-xs font-semibold'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* OVERVIEW */}
              {section === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Maîtrise évaluée</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {report.kpis.overallMasteryPercent === null
                          ? 'Non évaluée'
                          : `${report.kpis.overallMasteryPercent}%`}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">
                        Sur les compétences pratiquées
                      </p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Compétences acquises</p>
                      <p className="text-2xl font-bold text-[#15803D] font-mono-num mt-1">
                        {report.kpis.acquiredCount}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1 font-mono-num">
                        {report.kpis.inProgressCount} en cours · {report.kpis.toReinforceCount} à renforcer
                      </p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Temps d’apprentissage</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {report.kpis.totalMinutesInPeriod} min
                      </p>
                      <p className="text-xs text-[#64748B] mt-1 font-mono-num">
                        Objectif hebdo : {report.child.weeklyGoalMinutes} min
                      </p>
                    </div>
                    <div className="border border-[#E2E8F0] rounded-lg bg-white p-4">
                      <p className="text-xs text-[#64748B]">Activités & évaluations</p>
                      <p className="text-2xl font-bold text-[#0F172A] font-mono-num mt-1">
                        {report.kpis.activitiesInPeriod}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1 font-mono-num">
                        {report.kpis.evaluationsCount} évaluation(s) complète(s)
                      </p>
                    </div>
                  </div>

                  {/* 4-state clarity banner */}
                  <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        Répartition des compétences du programme ({report.child.gradeCode})
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Une compétence non encore évaluée n’est jamais considérée comme non maîtrisée.
                      </p>
                    </div>
                    <FourStateDistributionBar
                      acquired={report.kpis.acquiredCount}
                      inProgress={report.kpis.inProgressCount}
                      toReinforce={report.kpis.toReinforceCount}
                      notEvaluated={report.kpis.notEvaluatedCount}
                    />
                  </div>

                  {/* Intelligent Recommendations */}
                  <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#4F46E5]" />
                      <h2 className="text-sm font-semibold text-[#0F172A]">
                        Recommandations pédagogiques personnalisées
                      </h2>
                    </div>
                    <div className="divide-y divide-[#E2E8F0]">
                      {report.recommendations.map((rec) => (
                        <div key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            <span
                              className={`font-semibold ${
                                rec.priority === 'renforcement'
                                  ? 'text-[#B45309]'
                                  : rec.priority === 'consolidation'
                                    ? 'text-[#1D4ED8]'
                                    : 'text-[#475569]'
                              }`}
                            >
                              {rec.priority === 'renforcement'
                                ? 'Priorité : Renforcement'
                                : rec.priority === 'consolidation'
                                  ? 'Consolidation'
                                  : 'Découverte'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{rec.subjectLabel}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#0F172A]">{rec.headline}</p>
                          <p className="text-xs text-[#475569]">{rec.rationale}</p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {rec.suggestedActivities.map((act, idx) => (
                              <span
                                key={idx}
                                className="text-xs text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 rounded"
                              >
                                {act.title} ({act.durationMinutes} min)
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Link to Class via Invite Code */}
                  <form
                    onSubmit={handleJoinClass}
                    className="border border-[#E2E8F0] rounded-lg bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Rattacher {report.child.childName} à la classe de son enseignant
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Saisissez le code classe transmis par l’enseignant (ex. SAVIA-4AB2C) pour activer le suivi des devoirs et la messagerie.
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <input
                        value={inviteCodeJoin}
                        onChange={(e) => setInviteCodeJoin(e.target.value)}
                        placeholder="Code classe SAVIA-..."
                        className="px-3 py-2 rounded-md border border-[#CBD5E1] text-xs font-mono-num"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-[#0F172A] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Rejoindre
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* REPORTS */}
              {section === 'reports' && (
                <div className="space-y-6">
                  <TimeAndScoreChart
                    buckets={report.timeSeries}
                    title={
                      period === 'daily'
                        ? 'Temps d’apprentissage quotidien (7 derniers jours)'
                        : period === 'weekly'
                          ? 'Temps d’apprentissage hebdomadaire (6 semaines)'
                          : 'Temps d’apprentissage mensuel (6 derniers mois)'
                    }
                  />

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Rapport synthétique par matière
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                            <th className="py-2.5 px-4 font-medium">Matière</th>
                            <th className="py-2.5 px-4 font-medium text-right">Acquises</th>
                            <th className="py-2.5 px-4 font-medium text-right">En cours</th>
                            <th className="py-2.5 px-4 font-medium text-right">À renforcer</th>
                            <th className="py-2.5 px-4 font-medium text-right">Non évaluées</th>
                            <th className="py-2.5 px-4 font-medium text-right">Temps cumulé</th>
                            <th className="py-2.5 px-4 font-medium text-right">Score moyen évalué</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {report.subjectBreakdown.map((sb) => (
                            <tr key={sb.subjectCode} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4 font-semibold text-[#0F172A]">{sb.subjectLabel}</td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#15803D]">{sb.acquiredCount}</td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#1D4ED8]">{sb.inProgressCount}</td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#B45309]">{sb.toReinforceCount}</td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#64748B]">{sb.notEvaluatedCount}</td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">{sb.totalMinutes} min</td>
                              <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                                {sb.averageScorePercent === null ? 'Non évalué' : `${sb.averageScorePercent}%`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* COMPETENCIES */}
              {section === 'competencies' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-md overflow-x-auto">
                      {(
                        [
                          { id: 'all', label: 'Toutes' },
                          { id: 'acquired', label: 'Acquises' },
                          { id: 'in_progress', label: 'En cours' },
                          { id: 'to_reinforce', label: 'À renforcer' },
                          { id: 'not_evaluated', label: 'Non encore évaluées' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setCompFilter(f.id)}
                          className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                            compFilter === f.id
                              ? 'bg-[#0F172A] text-white font-semibold'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {filteredCompetencies.length} compétence(s) affichée(s)
                    </p>
                  </div>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                            <th className="py-2.5 px-4 font-medium">Matière</th>
                            <th className="py-2.5 px-4 font-medium">Compétence</th>
                            <th className="py-2.5 px-4 font-medium">État</th>
                            <th className="py-2.5 px-4 font-medium text-right">Essais</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {filteredCompetencies.map((c) => (
                            <tr key={c.competencyCode} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{c.subjectLabel}</td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0F172A]">{c.competencyTitle}</p>
                                <p className="text-[11px] font-mono-num text-[#64748B]">{c.competencyCode}</p>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <CompetencyStateInline state={c.state} score={c.masteryScore} />
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                                {c.attemptsCount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ACTIVITIES & EVALUATIONS */}
              {section === 'activities' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <h3 className="text-sm font-semibold text-[#0F172A]">Évaluations réalisées</h3>
                    </div>
                    {report.evaluations.length === 0 ? (
                      <p className="p-5 text-xs text-[#64748B]">
                        Aucune évaluation finale enregistrée pour le moment.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0]">
                        {report.evaluations.map((ev) => (
                          <div key={ev.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <p className="font-semibold text-[#0F172A]">{ev.title}</p>
                              <p className="text-[#64748B]">
                                {ev.subjectLabel} · {ev.correctCount}/{ev.totalQuestions} réussies ·{' '}
                                {new Date(ev.completedAt).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                            <span className="font-mono-num font-bold text-sm text-[#0F172A]">
                              {ev.scorePercent}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <h3 className="text-sm font-semibold text-[#0F172A]">Journal des activités récentes</h3>
                    </div>
                    {report.recentActivities.length === 0 ? (
                      <p className="p-5 text-xs text-[#64748B]">
                        Les exercices, leçons et devoirs réalisés par l’élève apparaîtront ici avec leur durée.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0]">
                        {report.recentActivities.map((act) => (
                          <div key={act.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0F172A] truncate">{act.title}</p>
                              <p className="text-[#64748B]">
                                {act.subjectLabel} · {act.activityDate}
                              </p>
                            </div>
                            <span className="font-mono-num text-[#475569] shrink-0">
                              {act.durationMinutes} min
                              {act.scorePercent !== null ? ` · ${act.scorePercent}%` : ''}
                            </span>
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
                  viewerRole="parent"
                  threads={threads}
                  onSendMessage={async (payload) => {
                    const res = await authFetch('/api/pro/messages', {
                      method: 'POST',
                      body: JSON.stringify(payload),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      setThreads(data.threads || []);
                      setStatusMsg('Message transmis en toute sécurité à l’enseignant.');
                    } else {
                      setErrorMsg(data.error || 'Envoi impossible.');
                    }
                  }}
                />
              )}

              {/* PRIVACY, CONSENT & ACCESS LOGS */}
              {section === 'privacy' && (
                <div className="space-y-6">
                  <div className="border border-[#E2E8F0] rounded-lg bg-white p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                      <div>
                        <h3 className="text-sm font-semibold text-[#0F172A]">
                          Consentements parentaux granulaires — {report.child.childName}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">{dashboard?.privacyStatement}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDeleteAll}
                        className="px-3.5 py-2 rounded-md border border-[#FECACA] text-[#991B1B] hover:bg-[#FEF2F2] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer les données (RGPD)</span>
                      </button>
                    </div>

                    <div className="divide-y divide-[#E2E8F0]">
                      {report.consents.map((c) => (
                        <div key={c.scope} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-[#0F172A]">{c.label}</p>
                            <p className="text-xs text-[#64748B]">{c.description}</p>
                            <p className="text-[11px] font-mono-num text-[#94A3B8]">
                              Version : {c.consentVersion} · Mis à jour le{' '}
                              {new Date(c.updatedAt).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleConsent(c.scope, !c.granted)}
                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                              c.granted
                                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#15803D]'
                                : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                            }`}
                          >
                            {c.granted ? (
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Autorisé (Révoquer)
                              </span>
                            ) : (
                              'Désactivé (Autoriser)'
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Journal des accès sensibles aux données du mineur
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
                          {(dashboard?.sensitiveAccessLogs || []).map((log) => (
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
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
