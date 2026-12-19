import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CreditCard,
  Download,
  FileText,
  Lock,
  Receipt,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AccountBundle,
  BillingCycle,
  BillingOverviewPayload,
  CommercialPlanView,
  PaymentProviderCode,
  PaymentProviderStatus,
} from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { COMPLIANCE_SECTIONS } from '../data/marketingContent.ts';
import type { TranslationDict } from '../i18n/translations.ts';

interface PricingAndPrivacyViewProps {
  mode: 'pricing' | 'privacy';
  t: TranslationDict;
  isAuthenticated: boolean;
  account: AccountBundle | null;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onSignIn: () => void;
  onSignedOutAfterDelete?: () => void;
}

const PROVIDER_STATUS_LABELS: Record<string, string> = {
  en_attente_prestataire: 'En attente de prestataire',
  pending_provider: 'En attente de prestataire',
  draft_unpaid: 'Brouillon non payé',
  paid_verified: 'Payé vérifié',
  non_simule: 'Non simulé',
  voided: 'Annulé',
};

export const PricingAndPrivacyView: React.FC<PricingAndPrivacyViewProps> = ({
  mode,
  t,
  isAuthenticated,
  account,
  onAccountUpdated,
  onSignIn,
  onSignedOutAfterDelete,
}) => {
  const [plans, setPlans] = useState<CommercialPlanView[]>([]);
  const [providers, setProviders] = useState<PaymentProviderStatus[]>([]);
  const [billing, setBilling] = useState<BillingOverviewPayload | null>(null);
  const [currency, setCurrency] = useState<'TND' | 'EUR'>('TND');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderCode>('konnect');
  const [startTrial, setStartTrial] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'warning' | 'error'; text: string } | null>(
    null,
  );
  const [activeLegalTab, setActiveLegalTab] = useState<string>(COMPLIANCE_SECTIONS[0].id);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadCommercial = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, provRes] = await Promise.all([
        fetch('/api/commercial/plans'),
        fetch('/api/commercial/providers'),
      ]);
      if (plansRes.ok) {
        const d = await plansRes.json();
        setPlans(Array.isArray(d.plans) ? d.plans : []);
      }
      if (provRes.ok) {
        const d = await provRes.json();
        setProviders(Array.isArray(d.providers) ? d.providers : []);
      }
      if (isAuthenticated) {
        const bRes = await authFetch('/api/billing/me');
        if (bRes.ok) {
          const bData = (await bRes.json()) as BillingOverviewPayload;
          setBilling(bData);
        }
      } else {
        setBilling(null);
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Impossible de charger le catalogue des offres pour le moment.',
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (mode === 'pricing') {
      void loadCommercial();
    }
  }, [mode, loadCommercial]);

  const handleCheckout = async (plan: CommercialPlanView) => {
    if (!isAuthenticated) {
      onSignIn();
      return;
    }
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          planCode: plan.code,
          billingCycle,
          currency,
          providerCode: selectedProvider,
          startTrial: startTrial && plan.trialDays > 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Opération impossible.' });
        return;
      }
      if (data.bundle) {
        onAccountUpdated(data.bundle);
      }
      if (data.billing) {
        setBilling(data.billing);
      }
      setFeedback({
        type: data.status === 'activated_free' ? 'info' : 'warning',
        text: data.message,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Erreur réseau lors de la demande d’abonnement.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelSubscription = async (immediate: boolean) => {
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/billing/cancel', {
        method: 'POST',
        body: JSON.stringify({ immediate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Annulation impossible.' });
        return;
      }
      if (data.billing) setBilling(data.billing);
      if (data.bundle) onAccountUpdated(data.bundle);
      setFeedback({
        type: 'info',
        text: immediate
          ? 'Votre abonnement a été résilié immédiatement.'
          : 'Le renouvellement automatique a été désactivé.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleMarkNotifRead = async (id: number) => {
    const res = await authFetch(`/api/billing/notifications/${id}/read`, { method: 'PATCH' });
    if (res.ok) {
      const data = await res.json();
      if (data.billing) setBilling(data.billing);
    }
  };

  const handleExportData = async () => {
    if (!isAuthenticated) {
      onSignIn();
      return;
    }
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/account/export');
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Export des données impossible.' });
        return;
      }
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `savia-export-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({
        type: 'info',
        text: 'Votre export portable JSON a été téléchargé (droit d’accès Loi 2004-63 / RGPD).',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!isAuthenticated) return;
    setActionBusy(true);
    try {
      const res = await authFetch('/api/account/me', { method: 'DELETE' });
      if (res.ok) {
        setConfirmDelete(false);
        onSignedOutAfterDelete?.();
      } else {
        setFeedback({ type: 'error', text: 'La suppression du compte a échoué.' });
      }
    } finally {
      setActionBusy(false);
    }
  };

  // ==================== LEGAL & COMPLIANCE HUB ====================
  if (mode === 'privacy') {
    const activeSection =
      COMPLIANCE_SECTIONS.find((s) => s.id === activeLegalTab) || COMPLIANCE_SECTIONS[0];

    return (
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6256D9]">
            <ShieldCheck className="w-4 h-4 text-[#46C7A5]" />
            <span>Tunisie (Loi organique n° 2004-63 / INPDP) &amp; International (principes RGPD)</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">{t.legalTitle}</h1>
          <p className="text-sm text-[#1E1B3A]/75 max-w-3xl">
            Analyse structurée des obligations réglementaires et opérationnelles à valider avant la
            commercialisation effective de SAVIA.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#6256D9]/15 pb-3">
          {COMPLIANCE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveLegalTab(sec.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                activeLegalTab === sec.id
                  ? 'bg-[#6256D9] text-white'
                  : 'bg-white border border-[#6256D9]/15 text-[#1E1B3A]/80 hover:border-[#6256D9]'
              }`}
            >
              {sec.tabLabel}
            </button>
          ))}
        </div>

        <section className="p-7 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">{activeSection.title}</h2>
            <span className="text-xs font-bold text-[#1B4D3E] bg-[#46C7A5]/15 px-3 py-1 rounded-lg self-start">
              {activeSection.scopeBadge}
            </span>
          </div>

          <p className="text-sm text-[#1E1B3A]/85 leading-relaxed">{activeSection.summary}</p>

          {activeSection.warningNote && (
            <div className="p-4 rounded-xl bg-[#FFB84D]/15 border border-[#FFB84D]/50 flex items-start gap-3 text-xs text-[#1E1B3A] leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <span>{activeSection.warningNote}</span>
            </div>
          )}

          <ul className="space-y-3 text-sm text-[#1E1B3A]/85 leading-relaxed">
            {activeSection.obligations.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#46C7A5] shrink-0 mt-1" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Exercer ses droits (Export JSON & Effacement) */}
        <section className="p-7 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-xl text-[#1E1B3A]">
            Exercer vos droits sur vos données personnelles
          </h2>
          <p className="text-xs text-[#1E1B3A]/75 leading-relaxed">
            Exportez l’ensemble des données rattachées à votre compte au format JSON ou demandez
            l’effacement complet de votre dossier. Contact DPO / Support :{' '}
            <strong>contact@savia-edu.tn</strong>
          </p>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold ${
                feedback.type === 'error'
                  ? 'bg-[#FF7185]/15 text-[#9F1239]'
                  : 'bg-[#46C7A5]/15 text-[#1B4D3E]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportData}
              disabled={actionBusy}
              className="px-4 py-2.5 rounded-xl bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {isAuthenticated ? 'Exporter mes données (JSON)' : 'Se connecter pour exporter'}
            </button>

            {isAuthenticated && !confirmDelete && (
              <button
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2.5 rounded-xl border border-[#FF7185]/50 text-[#9F1239] hover:bg-[#FF7185]/10 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Supprimer mon compte
              </button>
            )}
          </div>

          {confirmDelete && (
            <div className="p-4 rounded-xl bg-[#FF7185]/10 border border-[#FF7185]/40 space-y-3">
              <p className="text-xs font-bold text-[#9F1239]">
                Cette action effacera définitivement votre compte, votre progression, vos enfants
                rattachés et vos historiques d’apprentissage.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleDeleteAccount}
                  disabled={actionBusy}
                  className="px-4 py-2 rounded-lg bg-[#9F1239] text-white text-xs font-bold cursor-pointer"
                >
                  Confirmer la suppression définitive
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-lg bg-white border border-[#1E1B3A]/20 text-xs font-bold text-[#1E1B3A] cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ==================== PRICING, SUBSCRIPTIONS & BILLING HUB ====================
  const activeSub = billing?.activeSubscription || null;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            Modèle économique SAVIA · Offres configurables depuis l’administration
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">{t.pricingTitle}</h1>
          <p className="text-sm text-[#1E1B3A]/75 leading-relaxed">{t.pricingSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Monthly / Annual switch */}
          <div className="inline-flex gap-1 p-1 rounded-xl bg-white border border-[#6256D9]/20">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                billingCycle === 'monthly' ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]'
              }`}
            >
              {t.monthlyLabel}
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                billingCycle === 'annual' ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]'
              }`}
            >
              {t.annualLabel} <span className="opacity-85">({t.annualSaveBadge})</span>
            </button>
          </div>

          {/* Currency switch */}
          <div className="inline-flex gap-1 p-1 rounded-xl bg-white border border-[#6256D9]/20">
            <button
              onClick={() => setCurrency('TND')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                currency === 'TND' ? 'bg-[#1E1B3A] text-white' : 'text-[#1E1B3A]'
              }`}
            >
              DT (TND)
            </button>
            <button
              onClick={() => setCurrency('EUR')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                currency === 'EUR' ? 'bg-[#1E1B3A] text-white' : 'text-[#1E1B3A]'
              }`}
            >
              € (EUR)
            </button>
          </div>
        </div>
      </div>

      {/* Zero simulated payment / PCI-DSS notice */}
      <div className="p-4 rounded-2xl bg-[#FFB84D]/15 border border-[#FFB84D]/50 flex items-start gap-3 text-xs text-[#1E1B3A] leading-relaxed">
        <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
        <div>
          <strong>Architecture de paiement honnête :</strong> {t.noSimulatedPaymentNote} Les
          demandes d’offres payantes créent une référence de facture en statut{' '}
          <em>« en attente d’activation du prestataire »</em>.
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold border ${
            feedback.type === 'error'
              ? 'bg-[#FF7185]/15 border-[#FF7185]/40 text-[#9F1239]'
              : feedback.type === 'warning'
                ? 'bg-[#FFB84D]/15 border-[#FFB84D]/40 text-[#78350F]'
                : 'bg-[#46C7A5]/15 border-[#46C7A5]/40 text-[#1B4D3E]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Optional trial toggle */}
      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E1B3A] cursor-pointer">
        <input
          type="checkbox"
          checked={startTrial}
          onChange={(e) => setStartTrial(e.target.checked)}
          className="rounded border-[#6256D9]/40"
        />
        Inclure la période d’essai gratuite facultative (si applicable à l’offre choisie)
      </label>

      {/* 3 Configurable Plans */}
      {loading && plans.length === 0 ? (
        <p className="text-sm text-[#1E1B3A]/70">Chargement des offres...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isFree = plan.priceMonthlyTnd === 0 && plan.priceMonthlyEur === 0;
            const amount =
              currency === 'EUR'
                ? billingCycle === 'annual'
                  ? plan.priceAnnualEur
                  : plan.priceMonthlyEur
                : billingCycle === 'annual'
                  ? plan.priceAnnualTnd
                  : plan.priceMonthlyTnd;
            const equivMonthly =
              billingCycle === 'annual' ? Math.round((amount / 12) * 10) / 10 : amount;
            const currencyUnit = currency === 'EUR' ? '€' : 'DT';
            const isCurrent =
              activeSub?.planCode === plan.code ||
              (plan.code === 'decouverte' && activeSub?.planCode === 'free');

            return (
              <div
                key={plan.code}
                className={`p-7 rounded-3xl border flex flex-col justify-between shadow-sm ${
                  plan.isHighlighted
                    ? 'bg-white border-2 border-[#6256D9]'
                    : 'bg-white border-[#6256D9]/15'
                }`}
              >
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                        {plan.nameFr}
                      </h2>
                      {plan.isHighlighted && (
                        <span className="text-[11px] font-bold text-[#6256D9] bg-[#6256D9]/10 px-2.5 py-1 rounded-lg">
                          Populaire
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#6256D9] mt-1">{plan.taglineFr}</p>
                  </div>

                  <div>
                    <div className="font-display font-bold text-4xl text-[#1E1B3A] font-mono-num">
                      {isFree ? `0 ${currencyUnit}` : `${amount} ${currencyUnit}`}
                      <span className="text-xs font-normal text-[#1E1B3A]/60 ms-1.5">
                        / {billingCycle === 'annual' && !isFree ? 'an' : 'mois'}
                      </span>
                    </div>
                    {!isFree && billingCycle === 'annual' && (
                      <p className="text-xs text-[#1B4D3E] font-semibold mt-1">
                        Soit environ {equivMonthly} {currencyUnit} / mois
                      </p>
                    )}
                    {!isFree && plan.trialDays > 0 && (
                      <p className="text-xs text-[#1E1B3A]/65 mt-1">
                        Essai facultatif : {plan.trialDays} jours
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">{plan.descriptionFr}</p>

                  <div className="p-3.5 rounded-xl bg-[#F5F3EC] grid grid-cols-2 gap-2 text-[11px] font-semibold text-[#1E1B3A]/85">
                    <div>
                      <span className="block text-[#1E1B3A]/55">Profils enfants</span>
                      <span className="font-mono-num font-bold text-[#1E1B3A]">
                        {plan.maxChildren}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#1E1B3A]/55">Quota IA / jour</span>
                      <span className="font-mono-num font-bold text-[#6256D9]">
                        {plan.aiDailyQuota} req.
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs text-[#1E1B3A]/85">
                    {plan.featuresJson.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#46C7A5] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleCheckout(plan)}
                  disabled={actionBusy}
                  className={`mt-6 w-full py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                    isCurrent
                      ? 'bg-[#1E1B3A] text-white'
                      : plan.isHighlighted
                        ? 'bg-[#6256D9] hover:bg-[#5145c7] text-white'
                        : 'bg-[#F5F3EC] hover:bg-[#6256D9]/15 text-[#1E1B3A]'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check className="w-4 h-4" />
                      {activeSub?.status === 'pending_provider'
                        ? 'Demande en attente'
                        : 'Offre actuelle'}
                    </>
                  ) : isFree ? (
                    'Choisir SAVIA Découverte'
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Demander cette offre
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modular Payment Providers Selector */}
      <section className="p-7 rounded-3xl bg-white border border-[#6256D9]/15 space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl text-[#1E1B3A] inline-flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#6256D9]" />
            Passerelles de paiement modulaires (Tunisie &amp; International)
          </h2>
          <p className="text-xs text-[#1E1B3A]/75 mt-1">
            Sélectionnez le prestataire souhaité pour préparer votre demande. Aucune donnée bancaire
            n’est saisie sur SAVIA.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {providers.map((p) => {
            const isSelected = selectedProvider === p.code;
            return (
              <button
                key={p.code}
                type="button"
                onClick={() => setSelectedProvider(p.code)}
                className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#6256D9] bg-[#6256D9]/6'
                    : 'border-[#1E1B3A]/12 bg-[#F5F3EC] hover:border-[#6256D9]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display font-bold text-sm text-[#1E1B3A]">{p.name}</span>
                  <span className="text-[10px] font-bold text-[#1E1B3A]/70">
                    {p.region === 'tunisia' ? 'Tunisie' : 'International'}
                  </span>
                </div>
                <p className="text-[11px] text-[#1E1B3A]/75 leading-relaxed mb-2">{p.description}</p>
                <p className="text-[10px] font-bold text-[#B45309]">
                  {p.configured ? 'Clés détectées — validation requise' : 'Non configuré'} ·{' '}
                  {p.supportedCurrencies.join(' / ')}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Authenticated Billing History, Invoices & Renewal Notifications */}
      {isAuthenticated && billing && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Subscription & AI Quota */}
          <div className="lg:col-span-5 space-y-6">
            <section className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 space-y-4">
              <h2 className="font-display font-bold text-lg text-[#1E1B3A]">Mon abonnement</h2>
              <div className="p-4 rounded-xl bg-[#F5F3EC] space-y-1.5 text-xs">
                <p>
                  Offre : <strong>{billing.activePlan?.nameFr ?? activeSub?.planCode}</strong>
                </p>
                <p>
                  Statut :{' '}
                  <strong>
                    {PROVIDER_STATUS_LABELS[activeSub?.status || ''] ||
                      activeSub?.status ||
                      'active'}
                  </strong>
                </p>
                <p>
                  Cycle :{' '}
                  <strong>{activeSub?.billingCycle === 'annual' ? 'Annuel' : 'Mensuel'}</strong> ·{' '}
                  {activeSub?.maxChildren ?? 1} enfant(s) max
                </p>
                {activeSub?.currentPeriodEnd && (
                  <p>
                    Échéance indicative :{' '}
                    {new Date(activeSub.currentPeriodEnd).toLocaleDateString('fr-FR')}
                  </p>
                )}
                {activeSub?.cancelAtPeriodEnd && (
                  <p className="text-[#9F1239] font-bold">
                    Renouvellement désactivé à la fin de la période.
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Utilisation IA aujourd’hui</span>
                  <span className="font-mono-num">
                    {billing.aiUsageToday} / {billing.activePlan?.aiDailyQuota ?? 5} req.
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F5F3EC] overflow-hidden">
                  <div
                    className="h-full bg-[#6256D9]"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (billing.aiUsageToday /
                            Math.max(1, billing.activePlan?.aiDailyQuota ?? 5)) *
                            100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-[#1E1B3A]/60">
                  Tokens ce mois : {billing.aiUsageMonthTokens.toLocaleString('fr-FR')} /{' '}
                  {(billing.activePlan?.aiMonthlyTokenBudget ?? 20000).toLocaleString('fr-FR')}
                </p>
              </div>

              {activeSub && activeSub.planCode !== 'decouverte' && activeSub.planCode !== 'free' && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1E1B3A]/10">
                  <button
                    onClick={() => handleCancelSubscription(false)}
                    disabled={actionBusy}
                    className="px-3 py-2 rounded-lg border border-[#1E1B3A]/20 text-xs font-bold text-[#1E1B3A] cursor-pointer"
                  >
                    Ne pas renouveler
                  </button>
                  <button
                    onClick={() => handleCancelSubscription(true)}
                    disabled={actionBusy}
                    className="px-3 py-2 rounded-lg border border-[#FF7185]/40 text-xs font-bold text-[#9F1239] cursor-pointer"
                  >
                    Annuler immédiatement
                  </button>
                </div>
              )}
            </section>

            <section className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 space-y-3">
              <h2 className="font-display font-bold text-lg text-[#1E1B3A] inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#6256D9]" /> Notifications de renouvellement
              </h2>
              {billing.notifications.length === 0 ? (
                <p className="text-xs text-[#1E1B3A]/65">Aucune notification pour l’instant.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {billing.notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-xl text-xs border ${
                        n.isRead
                          ? 'bg-[#F5F3EC] border-transparent text-[#1E1B3A]/75'
                          : 'bg-[#EFEBFD] border-[#6256D9]/30 text-[#1E1B3A]'
                      }`}
                    >
                      <p>{n.message}</p>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-[#1E1B3A]/60">
                        <span>{new Date(n.createdAt).toLocaleDateString('fr-FR')}</span>
                        {!n.isRead && (
                          <button
                            onClick={() => handleMarkNotifRead(n.id)}
                            className="font-bold text-[#6256D9] cursor-pointer"
                          >
                            Marquer lu
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Invoices & Payment History */}
          <div className="lg:col-span-7 space-y-6">
            <section className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg text-[#1E1B3A] inline-flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#6256D9]" /> Factures &amp; références
                </h2>
                <button
                  onClick={handleExportData}
                  className="text-xs font-bold text-[#6256D9] inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Export JSON complet
                </button>
              </div>
              {billing.invoices.length === 0 ? (
                <p className="text-xs text-[#1E1B3A]/65">Aucune facture générée pour ce compte.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-[#1E1B3A]/10 text-[#1E1B3A]/60">
                        <th className="py-2 pe-3">Référence</th>
                        <th className="py-2 pe-3">Offre</th>
                        <th className="py-2 pe-3">Montant</th>
                        <th className="py-2 pe-3">Statut</th>
                        <th className="py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billing.invoices.map((inv) => (
                        <tr key={inv.id} className="border-b border-[#1E1B3A]/6">
                          <td className="py-2.5 pe-3 font-mono-num font-bold text-[#6256D9]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-2.5 pe-3">
                            {inv.planCode} ({inv.billingCycle === 'annual' ? 'an' : 'mois'})
                          </td>
                          <td className="py-2.5 pe-3 font-mono-num">
                            {inv.amount} {inv.currency}
                          </td>
                          <td className="py-2.5 pe-3">
                            {PROVIDER_STATUS_LABELS[inv.status] || inv.status}
                          </td>
                          <td className="py-2.5">
                            {new Date(inv.issuedAt).toLocaleDateString('fr-FR')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="p-6 rounded-2xl bg-white border border-[#6256D9]/15 space-y-3">
              <h2 className="font-display font-bold text-lg text-[#1E1B3A]">
                Historique des demandes &amp; paiements
              </h2>
              {billing.payments.length === 0 ? (
                <p className="text-xs text-[#1E1B3A]/65">Aucune opération enregistrée.</p>
              ) : (
                <div className="space-y-2.5">
                  {billing.payments.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-xl bg-[#F5F3EC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#1E1B3A]">{p.description}</p>
                        <p className="text-[#1E1B3A]/60">
                          {p.invoiceRef} · {p.paymentMethodLabel || p.providerCode}
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <p className="font-mono-num font-bold text-[#1E1B3A]">
                          {p.amount} {p.currency}
                        </p>
                        <p className="text-[11px] font-semibold text-[#B45309]">
                          {PROVIDER_STATUS_LABELS[p.status] || p.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {!isAuthenticated && account === null && (
        <div className="p-5 rounded-2xl bg-white border border-[#6256D9]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <span className="text-[#1E1B3A]/80">
            Connectez-vous en tant que Parent ou Élève pour consulter vos factures, suivre vos
            quotas IA ou exporter vos données.
          </span>
          <button
            onClick={onSignIn}
            className="px-5 py-2.5 rounded-xl bg-[#6256D9] text-white font-bold cursor-pointer self-start"
          >
            Connexion / Inscription
          </button>
        </div>
      )}
    </div>
  );
};
