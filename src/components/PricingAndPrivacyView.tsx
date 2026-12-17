import React, { useState } from 'react';
import { Check, Lock, ShieldCheck, Sliders } from 'lucide-react';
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
    { code: 'free', name: 'Gratuit', priceTnd: 0, desc: 'Découverte des cours complets et outils de base.' },
    { code: 'student', name: 'Élève', priceTnd: 29, desc: 'CP à Terminale complet + SAVI IA + Examens.' },
    { code: 'family', name: 'Famille', priceTnd: 49, desc: 'Jusqu’à 4 enfants + Espace Parents.' },
    { code: 'premium', name: 'Premium', priceTnd: 69, desc: 'Générateur IA illimité + simulations avancées.' },
    { code: 'teacher', name: 'Enseignant', priceTnd: 39, desc: 'Classes, devoirs et analyses collectives.' },
    { code: 'school', name: 'Établissement', priceTnd: 450, desc: 'Déploiement multi-classes en Tunisie.' },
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
        `Offre « ${planCode} » enregistrée dans votre dossier (${currency}). Aucune transaction bancaire n’est simulée : les tarifs affichés sont configurables avant activation commerciale.`,
      );
    }
  };

  if (mode === 'privacy') {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <div className="p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6256D9]">
            <ShieldCheck className="w-4 h-4 text-[#46C7A5]" />
            <span>Conformité RGPD & Loi tunisienne sur les données personnelles</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
            Sécurité et protection des élèves mineurs
          </h1>
          <ul className="space-y-3 text-sm text-[#1E1B3A]/85 leading-relaxed">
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

        <div id="conditions" className="p-8 rounded-2xl bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
            Conditions d’utilisation & Contact
          </h2>
          <p className="text-sm text-[#1E1B3A]/80 leading-relaxed">
            SAVIA est une plateforme éducative destinée aux élèves du CP à la Terminale, à leurs
            parents et aux enseignants. Les contenus pédagogiques et assistants IA ont pour vocation
            d’accompagner l’apprentissage dans un cadre bienveillant et respectueux des utilisateurs
            mineurs.
          </p>
          <p className="text-sm text-[#1E1B3A]/80">
            Contact équipe pédagogique & support : <strong>contact@savia-edu.tn</strong>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#6256D9] mb-1 inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            Modèle SaaS SAVIA · Tarifs indicatifs configurables (Tunisie & International)
          </p>
          <h1 className="font-display font-bold text-3xl text-[#1E1B3A]">
            Abonnements et gestion des offres
          </h1>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-white border border-[#6256D9]/20 self-start">
          <button
            onClick={() => setCurrency('TND')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              currency === 'TND' ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]'
            }`}
          >
            Dinars (DT)
          </button>
          <button
            onClick={() => setCurrency('EUR')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
              currency === 'EUR' ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]'
            }`}
          >
            Euros (€)
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-[#46C7A5]/15 border border-[#46C7A5]/40 text-xs font-semibold text-[#1E1B3A]">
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
              className={`p-6 rounded-2xl border shadow-sm flex flex-col justify-between ${
                isCurrent ? 'border-[#6256D9] bg-[#6256D9]/6' : 'border-[#6256D9]/15 bg-white'
              }`}
            >
              <div>
                <h2 className="font-display font-bold text-lg text-[#1E1B3A]">{p.name}</h2>
                <div className="font-display font-bold text-3xl text-[#1E1B3A] font-mono-num my-3">
                  {displayPrice} <span className="text-xs font-normal text-[#1E1B3A]/60">/ mois</span>
                </div>
                <p className="text-xs text-[#1E1B3A]/75 mb-5">{p.desc}</p>
              </div>
              <button
                onClick={() => handleSelectPlan(p.code)}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isCurrent
                    ? 'bg-[#1E1B3A] text-white'
                    : 'bg-[#6256D9] hover:bg-[#5145c7] text-white'
                }`}
              >
                {isCurrent ? <Check className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                {isCurrent ? 'Offre active' : 'Sélectionner cette offre'}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-[#1E1B3A]/60">
        Tarifs indicatifs modifiables depuis la console d’administration avant l’ouverture des
        paiements en ligne.
      </p>
    </div>
  );
};
