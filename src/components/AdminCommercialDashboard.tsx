import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Database,
  Save,
  Shield,
  Users,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type {
  AdminCommercialOverviewPayload,
  AdminUserRow,
  CommercialPlanView,
  SystemMonitoringSnapshot,
  UserRole,
} from '../types/savia.ts';

export const AdminCommercialDashboard: React.FC = () => {
  const [tab, setTab] = useState<'overview' | 'plans' | 'providers' | 'users' | 'monitoring'>(
    'overview',
  );
  const [overview, setOverview] = useState<AdminCommercialOverviewPayload | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [monitoring, setMonitoring] = useState<SystemMonitoringSnapshot | null>(null);
  const [draftPlans, setDraftPlans] = useState<Record<string, CommercialPlanView>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, usersRes, monRes] = await Promise.all([
        authFetch('/api/admin/commercial/overview'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/monitoring'),
      ]);

      if (!ovRes.ok) {
        const d = await ovRes.json().catch(() => ({}));
        setError(
          d.error ||
            'Accès commercial réservé au rôle Administrateur (vérifiez vos permissions de compte).',
        );
        return;
      }

      const ovData = (await ovRes.json()) as AdminCommercialOverviewPayload;
      setOverview(ovData);
      const map: Record<string, CommercialPlanView> = {};
      for (const p of ovData.plans) {
        map[p.code] = { ...p, accessRulesJson: { ...p.accessRulesJson } };
      }
      setDraftPlans(map);

      if (usersRes.ok) {
        const uData = await usersRes.json();
        setUsers(Array.isArray(uData.users) ? uData.users : []);
      }
      if (monRes.ok) {
        const mData = (await monRes.json()) as SystemMonitoringSnapshot;
        setMonitoring(mData);
      }
    } catch {
      setError('Impossible de charger le tableau de bord commercial.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const updateDraftField = <K extends keyof CommercialPlanView>(
    code: string,
    field: K,
    value: CommercialPlanView[K],
  ) => {
    setDraftPlans((prev) => ({
      ...prev,
      [code]: {
        ...prev[code],
        [field]: value,
      },
    }));
  };

  const handleSavePlan = async (code: string) => {
    const plan = draftPlans[code];
    if (!plan) return;
    setSavingCode(code);
    setNotice('');
    setError('');
    try {
      const res = await authFetch(`/api/admin/commercial/plans/${code}`, {
        method: 'PUT',
        body: JSON.stringify(plan),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Échec de mise à jour de l’offre.');
        return;
      }
      setOverview(data as AdminCommercialOverviewPayload);
      setNotice(`Offre « ${plan.nameFr} » enregistrée dans Cloud SQL.`);
    } finally {
      setSavingCode(null);
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    setNotice('');
    setError('');
    const res = await authFetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Impossible de modifier ce rôle.');
      return;
    }
    setUsers(Array.isArray(data.users) ? data.users : []);
    setNotice('Rôle utilisateur mis à jour et journalisé dans l’audit.');
  };

  if (loading) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 text-sm text-[#1E1B3A]/70">
        Chargement du pilotage commercial, des coûts IA et du monitoring...
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="p-6 rounded-2xl bg-[#FF7185]/12 border border-[#FF7185]/40 text-xs font-semibold text-[#9F1239]">
        {error}
      </div>
    );
  }

  if (!overview) return null;
  const k = overview.kpis;
  const totalSplit = Math.max(1, k.kidsUsersCount + k.campusUsersCount + k.otherUsersCount);

  return (
    <section className="p-6 sm:p-7 rounded-[26px] bg-white border border-[#6256D9]/20 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1E1B3A]/10 pb-4">
        <div>
          <p className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" /> Administration commerciale &amp; exploitation
          </p>
          <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
            Revenus, abonnements, coûts IA &amp; monitoring
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'overview', label: 'KPIs & Coûts IA' },
              { id: 'plans', label: 'Offres & Quotas' },
              { id: 'providers', label: 'Paiements' },
              { id: 'users', label: `Utilisateurs (${users.length})` },
              { id: 'monitoring', label: 'Monitoring' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === item.id
                  ? 'bg-[#6256D9] text-white'
                  : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#6256D9]/15'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FF7185]/15 text-xs font-semibold text-[#9F1239]">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-[#46C7A5]/15 text-xs font-semibold text-[#1B4D3E]">
          {notice}
        </div>
      )}

      {/* TAB 1: OVERVIEW KPIs & AI COSTS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Utilisateurs totaux', value: String(k.totalUsers), sub: `Kids ${k.kidsUsersCount} · Campus ${k.campusUsersCount}` },
              { label: 'Abonnements actifs', value: String(k.activeSubscriptions), sub: `${k.pendingProviderSubscriptions} en attente prestataire` },
              {
                label: 'CA réel encaissé',
                value: `${k.realCollectedRevenueTnd} DT`,
                sub: `${k.realCollectedRevenueEur} € (paiements vérifiés uniquement)`,
              },
              {
                label: 'MRR cible configuré',
                value: `${k.configuredTargetMrrTnd} DT`,
                sub: `ARR indicatif : ${k.configuredTargetArrTnd} DT`,
              },
              { label: 'Taux de conversion', value: `${k.conversionRatePercent} %`, sub: `${k.totalSubscribers} abonnés / intentions` },
              { label: 'Résiliations', value: String(k.canceledSubscriptions), sub: `Churn : ${k.churnRatePercent} %` },
              { label: 'Appels SAVIA IA', value: String(k.totalAiCalls), sub: `${k.totalAiTokensEst.toLocaleString('fr-FR')} tokens est.` },
              {
                label: 'Coût IA estimé',
                value: `$${k.estimatedAiCostUsd.toFixed(4)}`,
                sub: 'Estimation indicative cumulée',
              },
            ].map((card) => (
              <div key={card.label} className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/12">
                <p className="text-[11px] font-bold text-[#1E1B3A]/65">{card.label}</p>
                <p className="font-display font-bold text-2xl text-[#1E1B3A] font-mono-num my-1">
                  {card.value}
                </p>
                <p className="text-[10px] text-[#1E1B3A]/60">{card.sub}</p>
              </div>
            ))}
          </div>

          <p className="p-3.5 rounded-xl bg-[#FFB84D]/15 text-xs text-[#78350F] leading-relaxed">
            {overview.revenueNotice}
          </p>

          {/* Kids vs Campus Split */}
          <div className="p-5 rounded-2xl bg-[#F5F3EC] space-y-2.5">
            <p className="text-xs font-bold text-[#1E1B3A]">
              Répartition Kids (primaire) vs Campus (collège &amp; lycée)
            </p>
            <div className="w-full h-3 rounded-full bg-white overflow-hidden flex">
              <div
                className="h-full bg-[#46C7A5]"
                style={{ width: `${Math.round((k.kidsUsersCount / totalSplit) * 100)}%` }}
              />
              <div
                className="h-full bg-[#6256D9]"
                style={{ width: `${Math.round((k.campusUsersCount / totalSplit) * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-[#1E1B3A]/75">
              <span>SAVIA Kids : {k.kidsUsersCount}</span>
              <span>SAVIA Campus : {k.campusUsersCount}</span>
              <span>Autres / non renseigné : {k.otherUsersCount}</span>
            </div>
          </div>

          {/* AI Cost Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-[#1E1B3A]/10 space-y-2">
              <h3 className="text-xs font-bold text-[#1E1B3A]">Consommation IA par module</h3>
              {overview.aiBreakdownByEndpoint.length === 0 ? (
                <p className="text-xs text-[#1E1B3A]/60">Aucun appel IA enregistré pour le moment.</p>
              ) : (
                overview.aiBreakdownByEndpoint.map((row) => (
                  <div
                    key={row.endpoint}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-[#1E1B3A]/6 last:border-0"
                  >
                    <span className="font-mono-num font-bold text-[#6256D9]">{row.endpoint}</span>
                    <span>
                      {row.calls} req. · {row.tokensEst} tok · ${row.costUsd.toFixed(4)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 rounded-2xl border border-[#1E1B3A]/10 space-y-2">
              <h3 className="text-xs font-bold text-[#1E1B3A]">Dernières factures / intentions</h3>
              {overview.recentInvoices.length === 0 ? (
                <p className="text-xs text-[#1E1B3A]/60">Aucune facture émise.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {overview.recentInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between text-[11px] py-1 border-b border-[#1E1B3A]/6"
                    >
                      <span className="truncate max-w-[60%]">
                        <strong className="font-mono-num">{inv.invoiceNumber}</strong> · {inv.userEmail}
                      </span>
                      <span className="font-mono-num font-bold">
                        {inv.amount} {inv.currency}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONFIGURABLE PLANS & QUOTAS */}
      {tab === 'plans' && (
        <div className="space-y-5">
          {overview.plans.map((basePlan) => {
            const draft = draftPlans[basePlan.code] || basePlan;
            return (
              <div
                key={basePlan.code}
                className="p-5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#1E1B3A]">{draft.nameFr}</h3>
                    <p className="text-[11px] font-mono-num text-[#6256D9]">code: {draft.code}</p>
                  </div>
                  <button
                    onClick={() => handleSavePlan(draft.code)}
                    disabled={savingCode === draft.code}
                    className="px-4 py-2 rounded-xl bg-[#6256D9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingCode === draft.code ? 'Enregistrement...' : 'Sauvegarder'}
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Mensuel (DT)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceMonthlyTnd}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'priceMonthlyTnd', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Annuel (DT)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceAnnualTnd}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'priceAnnualTnd', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Mensuel (€)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceMonthlyEur}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'priceMonthlyEur', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Annuel (€)</span>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceAnnualEur}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'priceAnnualEur', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Essai (jours)</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={draft.trialDays}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'trialDays', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Enfants max</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={draft.maxChildren}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'maxChildren', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Quota IA / jour</span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={draft.aiDailyQuota}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'aiDailyQuota', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-[#1E1B3A]/75">Budget tokens / mois</span>
                    <input
                      type="number"
                      min={5000}
                      step={5000}
                      value={draft.aiMonthlyTokenBudget}
                      onChange={(e) =>
                        updateDraftField(draft.code, 'aiMonthlyTokenBudget', Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#1E1B3A]/15"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  {(
                    [
                      ['fullCourses', 'Cours complets'],
                      ['unlimitedExercises', 'Exercices illimités'],
                      ['personalizedPaths', 'Parcours personnalisés'],
                      ['parentReports', 'Rapports parents'],
                      ['examPrep', 'Prépa examens'],
                      ['aiGenerator', 'Générateur IA'],
                    ] as const
                  ).map(([flag, label]) => (
                    <label key={flag} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.accessRulesJson[flag]}
                        onChange={(e) =>
                          updateDraftField(draft.code, 'accessRulesJson', {
                            ...draft.accessRulesJson,
                            [flag]: e.target.checked,
                          })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: PAYMENT PROVIDERS MATRIX */}
      {tab === 'providers' && (
        <div className="space-y-4">
          <p className="text-xs text-[#1E1B3A]/75 inline-flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#6256D9]" />
            État des connecteurs modulaires (les clés privées restent exclusivement côté serveur).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {overview.providers.map((p) => (
              <div
                key={p.code}
                className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#1E1B3A]">{p.name}</span>
                  <span className="font-bold text-[#1E1B3A]/70">
                    {p.region === 'tunisia' ? 'Tunisie' : 'International'}
                  </span>
                </div>
                <p className="text-[#1E1B3A]/80">{p.description}</p>
                <p className="font-semibold text-[#B45309]">{p.modeLabel}</p>
                <p className="font-mono-num text-[11px] text-[#1E1B3A]/70">
                  Variables serveur : {p.envVarsRequired.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: USERS & RBAC */}
      {tab === 'users' && (
        <div className="space-y-3 overflow-x-auto">
          <p className="text-xs text-[#1E1B3A]/75 inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6256D9]" />
            Gestion des rôles et droits d’accès (toute modification est journalisée).
          </p>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#1E1B3A]/15 text-[#1E1B3A]/60">
                <th className="py-2 pe-3">Utilisateur</th>
                <th className="py-2 pe-3">Offre</th>
                <th className="py-2 pe-3">Cycle</th>
                <th className="py-2">Rôle</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[#1E1B3A]/6">
                  <td className="py-2.5 pe-3">
                    <p className="font-bold text-[#1E1B3A]">{u.displayName}</p>
                    <p className="text-[11px] text-[#1E1B3A]/60">{u.email}</p>
                  </td>
                  <td className="py-2.5 pe-3">{u.activePlanCode}</td>
                  <td className="py-2.5 pe-3">{u.preferredCycle || '—'}</td>
                  <td className="py-2.5">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="px-2.5 py-1 rounded-lg bg-[#F5F3EC] border border-[#6256D9]/25 font-bold"
                    >
                      <option value="student">Élève</option>
                      <option value="parent">Parent</option>
                      <option value="teacher">Enseignant</option>
                      <option value="content_manager">Gestionnaire contenus</option>
                      <option value="admin">Administrateur</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: MONITORING & BACKUPS */}
      {tab === 'monitoring' && monitoring && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-[#F5F3EC]">
              <Activity className="w-4 h-4 text-[#46C7A5] mb-1" />
              <p className="text-[#1E1B3A]/60">État global</p>
              <p className="font-bold text-[#1E1B3A]">{monitoring.status}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F3EC]">
              <Database className="w-4 h-4 text-[#6256D9] mb-1" />
              <p className="text-[#1E1B3A]/60">Base Cloud SQL</p>
              <p className="font-bold text-[#1E1B3A]">
                {monitoring.databaseConnected
                  ? `OK (${monitoring.databaseLatencyMs} ms)`
                  : 'Hors ligne'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F3EC]">
              <Shield className="w-4 h-4 text-[#6256D9] mb-1" />
              <p className="text-[#1E1B3A]/60">Mémoire Node</p>
              <p className="font-bold font-mono-num text-[#1E1B3A]">
                {monitoring.memoryHeapUsedMb} / {monitoring.memoryRssMb} Mo
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F5F3EC]">
              <p className="text-[#1E1B3A]/60 mt-5">Coût IA (30 j)</p>
              <p className="font-bold font-mono-num text-[#1E1B3A]">
                ${monitoring.totalAiCostUsd30d.toFixed(4)}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F3EC] space-y-2">
            <h3 className="text-xs font-bold text-[#1E1B3A]">
              Checklist sauvegardes, scalabilité &amp; pré-lancement
            </h3>
            <ul className="space-y-1.5 text-xs text-[#1E1B3A]/85">
              {monitoring.recommendations.map((rec) => (
                <li key={rec} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};
