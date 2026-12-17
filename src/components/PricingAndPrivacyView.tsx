import React, { useState } from 'react';
import { Check, Lock, ShieldCheck } from 'lucide-react';
import type { AccountBundle } from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';

interface PricingAndPrivacyViewProps {
  mode: 'pricing' | 'privacy';
  isAuthenticated: boolean;
  account: AccountBundle | null;
  onAccountUpdated: (bundle: AccountBundle) => void;
  onSignIn: () => void;
}

export const PricingAndPrivacyView: React.FC<PricingAndPrivacyViewProps> = ({
  mode,
  isAuthenticated,
  account,
  onAccountUpdated,
  onSignIn,
}) => {
  const [currency, setCurrency] = useState<'TND' | 'EUR'>('TND');
  const [msg, setMsg] = useState('');

  const plans = [
    { code: 'free', name: 'Compte Gratuit', priceTnd: 0, desc: 'Découverte des cours complets et outils de base.' },
    { code: 'student', name: 'Abonnement Élève', priceTnd: 29, desc: 'CP à Terminale complet + SAVIA IA + Examens.' },
    { code: 'family', name: 'Abonnement Familial', priceTnd: 49, desc: 'Jusqu’à 4 enfants + Espace Parents.' },
    { code: 'premium', name: 'Offre Premium', priceTnd: 69, desc: 'Générateur IA illimité + simulations avancées.' },
    { code: 'teacher', name: 'Offre Enseignant', priceTnd: 39, desc: 'Classes, devoirs et analyses collectives.' },
    { code: 'school', name: 'Offre Établissement', priceTnd: 450, desc: 'Déploiement multi-classes en Tunisie.' },
  ];

  const handleSelectPlan = async (planCode: string) => {
    if (!isAuthenticated) {
      onSignIn();
      return;
    }
    const res = await authFetch('/api/subscriptions/select', {
      method: 'POST',
      body: JSON.stringify({ planCode, currency }),
    });
    const data = await res.json();
    if (res.ok) {
      onAccountUpdated(data);
      setMsg(
        `Offre « ${planCode} » enregistrée dans votre dossier (${currency}). Aucune transaction bancaire n’est simulée : l’intégration du prestataire de paiement tunisien est prête pour la mise en production.`,
      );
    }
  };

  if (mode === 'privacy') {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <div className="p-8 rounded-2xl bg-white border border-[#0B2D5B]/12 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00B4A6]">
            <ShieldCheck className="w-4 h-4" />
            <span>Conformité RGPD & Loi tunisienne sur les données personnelles</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
            Sécurité et protection des élèves mineurs
          </h1>
          <ul className="space-y-3 text-sm text-[#0B2D5B]/85 leading-relaxed">
            <li>
              <strong>Privacy by Design & Minimisation :</strong> SAVIA collecte uniquement les
              données indispensables au suivi pédagogique (niveau, progression, évaluations).
            </li>
            <li>
              <strong>Zéro publicité comportementale :</strong> aucune donnée d’élève n’est vendue
              ou exploitée à des fins publicitaires.
            </li>
            <li>
              <strong>Documents importés éphémères :</strong> les photos de cours et PDF transmis au
              générateur IA sont analysés en mémoire et ne sont jamais conservés sur disque.
            </li>
            <li>
              <strong>Droit à l’effacement :</strong> chaque parent ou titulaire majeur peut
              supprimer immédiatement son compte et ses enregistrements depuis l’Espace Parents.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#00B4A6] mb-1">Modèle SaaS SAVIA · Tunisie & International</p>
          <h1 className="font-display font-extrabold text-3xl text-[#0B2D5B]">
            Abonnements et gestion des offres
          </h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-white border border-[#0B2D5B]/15 self-start">
          <button
            onClick={() => setCurrency('TND')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              currency === 'TND' ? 'bg-[#0B2D5B] text-white' : 'text-[#0B2D5B]'
            }`}
          >
            Dinars (DT)
          </button>
          <button
            onClick={() => setCurrency('EUR')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              currency === 'EUR' ? 'bg-[#0B2D5B] text-white' : 'text-[#0B2D5B]'
            }`}
          >
            Euros (€)
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-[#D6F5E3]/45 border border-[#00B4A6]/35 text-xs font-semibold text-[#0B2D5B]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((p) => {
          const isCurrent = account?.subscription?.planCode === p.code;
          const displayPrice =
            p.priceTnd === 0
              ? currency === 'TND'
                ? '0 DT'
                : '0 €'
              : currency === 'TND'
                ? `${p.priceTnd} DT`
                : `${Math.round(p.priceTnd / 3.35)} €`;
          return (
            <div
              key={p.code}
              className={`p-6 rounded-2xl border flex flex-col justify-between ${
                isCurrent ? 'border-[#00B4A6] bg-[#D6F5E3]/20' : 'border-[#0B2D5B]/12 bg-white'
              }`}
            >
              <div>
                <h2 className="font-display font-bold text-lg text-[#0B2D5B]">{p.name}</h2>
                <div className="font-display font-extrabold text-3xl text-[#0B2D5B] font-mono-num my-3">
                  {displayPrice} <span className="text-xs font-normal text-[#0B2D5B]/60">/ mois</span>
                </div>
                <p className="text-xs text-[#0B2D5B]/75 mb-5">{p.desc}</p>
              </div>
              <button
                onClick={() => handleSelectPlan(p.code)}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isCurrent
                    ? 'bg-[#0B2D5B] text-white'
                    : 'bg-[#00B4A6] hover:bg-[#009b8f] text-white'
                }`}
              >
                {isCurrent ? <Check className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                {isCurrent ? 'Offre active' : 'Sélectionner cette offre'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
