import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  FileUp,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  COMPLETE_CHAPTERS,
  GRADES,
  TUNISIA_HOMOLOGATED_SCHOOLS,
  type CycleId,
} from '../data/curriculumCatalog.ts';
import type { AppView } from '../types/savia.ts';
import { SaviaLogo } from './SaviaBrand.tsx';

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
  onSelectGrade: (gradeCode: string) => void;
  onOpenChapter: (slug: string) => void;
  onOpenTutor: () => void;
  isAuthenticated: boolean;
  onSignIn: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onSelectGrade,
  onOpenChapter,
  onOpenTutor,
  isAuthenticated,
  onSignIn,
}) => {
  const [activeCycle, setActiveCycle] = useState<CycleId>('college');
  const [currency, setCurrency] = useState<'TND' | 'EUR'>('TND');

  const filteredGrades = GRADES.filter((g) => g.cycle === activeCycle);

  const plans = [
    {
      code: 'free',
      audience: 'Pour découvrir',
      name: 'Découverte',
      priceTnd: 0,
      summary: 'Accès libre aux cours complets de démonstration et aux outils de manipulation.',
      limits: ['Chapitres complets ouverts', '5 questions SAVIA IA / jour', 'Suivi de base'],
    },
    {
      code: 'student',
      audience: 'Pour un élève',
      name: 'Élève Réussite',
      priceTnd: 29,
      highlight: true,
      summary: 'Accompagnement complet CP–Terminale avec moteur adaptatif et préparation examens.',
      limits: ['Tous les parcours CP–Terminale', 'Tuteur IA illimité (quotas équitables)', 'Générateur de fiches IA'],
    },
    {
      code: 'family',
      audience: 'Pour les familles',
      name: 'Famille (jusqu’à 4 enfants)',
      priceTnd: 49,
      summary: 'Un espace parent sécurisé pour suivre plusieurs enfants du primaire au lycée.',
      limits: ['Jusqu’à 4 profils élèves', 'Tableau de bord parent dédié', 'Contrôle parental et consentement'],
    },
    {
      code: 'school',
      audience: 'Pour les établissements',
      name: 'Enseignants & Écoles',
      priceTnd: 450,
      summary: 'Déploiement par classe, devoirs corrigés, analyses collectives et suivi des compétences.',
      limits: ['Classes illimitées', 'Assignation de devoirs & quiz', 'Rapports de remédiation exportables'],
    },
  ];

  const formatPrice = (tnd: number) => {
    if (tnd === 0) return currency === 'TND' ? '0 DT' : '0 €';
    return currency === 'TND' ? `${tnd} DT` : `${Math.round(tnd / 3.35)} €`;
  };

  return (
    <div className="bg-[#FFFDF7] text-[#0B2D5B]">
      {/* HERO SECTION — Single dominant focal carrier */}
      <section className="max-w-7xl mx-auto px-6 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#00B4A6] mb-3">
              Système éducatif français en Tunisie · CP à la Terminale
            </p>
            <h1 className="font-display font-extrabold text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.12] tracking-tight text-[#0B2D5B] mb-5">
              Chaque jour, un pas vers la réussite.
            </h1>
            <p className="text-lg text-[#0B2D5B]/80 leading-relaxed max-w-xl mb-8">
              Toute sa scolarité, un accompagnement intelligent à chaque étape : cours complets,
              exercices progressifs, outils interactifs et tuteur IA bienveillant qui guide sans
              jamais culpabiliser.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => (isAuthenticated ? onNavigate('student') : onOpenChapter('4e-maths-pythagore'))}
                className="px-6 py-3.5 rounded-xl bg-[#00B4A6] hover:bg-[#009b8f] text-white font-semibold text-base transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {isAuthenticated ? 'Ouvrir mon tableau de bord' : 'Explorer un chapitre complet'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('curriculum')}
                className="px-5 py-3.5 rounded-xl border border-[#0B2D5B]/20 hover:border-[#0B2D5B]/40 text-[#0B2D5B] font-semibold text-base transition-colors whitespace-nowrap cursor-pointer"
              >
                Parcourir CP–Terminale
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#0B2D5B]/10 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <div className="font-display font-bold text-2xl text-[#0B2D5B] font-mono-num">12</div>
                <div className="text-xs text-[#0B2D5B]/70 mt-0.5">Niveaux CP à Terminale</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[#00B4A6] font-mono-num">17</div>
                <div className="text-xs text-[#0B2D5B]/70 mt-0.5">Étapes par chapitre complet</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[#FF8C42] font-mono-num">3</div>
                <div className="text-xs text-[#0B2D5B]/70 mt-0.5">Univers adaptés à l’âge</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#0B2D5B]/10 bg-[#D6F5E3]/30">
              <img
                src="/src/assets/images/hero_savia_learning_1797533874561.jpg"
                alt="Élèves étudiant ensemble dans une bibliothèque lumineuse en Tunisie"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D5B]/80 via-[#0B2D5B]/15 to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="text-xs font-semibold text-[#D6F5E3] mb-1">
                    SAVIA Kids · SAVIA Collège · SAVIA Lycée
                  </p>
                  <p className="font-display font-bold text-lg">
                    Une interface qui grandit avec l’élève, sans jamais infantiliser.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THREE AGE-ADAPTED WORLDS */}
      <section className="border-t border-[#0B2D5B]/10 bg-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl lg:text-3xl text-[#0B2D5B] mb-3">
              01. Trois univers pédagogiques pensés pour chaque âge
            </h2>
            <p className="text-[#0B2D5B]/75">
              La pédagogie, le vocabulaire du tuteur IA et la densité visuelle s’adaptent
              naturellement du CP à la Terminale.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <article className="rounded-2xl border border-[#0B2D5B]/12 bg-[#FFFDF7] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#D6F5E3]/30 overflow-hidden">
                <img
                  src="/src/assets/images/savia_kids_world_1797533873986.jpg"
                  alt="Illustration SAVIA Kids pour le primaire"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs font-semibold text-[#FF8C42] mb-1.5">
                  CP à CM2 · 6 à 11 ans
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">SAVIA Kids</h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed mb-5 flex-1">
                  Manipulations visuelles (bandes et disques fractionnaires, droite numérique),
                  défis quotidiens rassurants et mascotte Savi bienveillante.
                </p>
                <button
                  onClick={() => onOpenChapter('cm2-maths-fractions')}
                  className="text-sm font-semibold text-[#00B4A6] hover:text-[#0B2D5B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Voir le chapitre Fractions CM2 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            <article className="rounded-2xl border border-[#0B2D5B]/12 bg-[#FFFDF7] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#D6F5E3]/30 overflow-hidden">
                <img
                  src="/src/assets/images/savia_college_lab_1797533875295.jpg"
                  alt="Illustration scientifique SAVIA Collège"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs font-semibold text-[#00B4A6] mb-1.5">
                  6e à 3e · 11 à 15 ans
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">SAVIA Collège</h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed mb-5 flex-1">
                  Parcours structurés, géométrie dynamique, ateliers d’argumentation et préparation
                  méthodique au Diplôme National du Brevet.
                </p>
                <button
                  onClick={() => onOpenChapter('4e-maths-pythagore')}
                  className="text-sm font-semibold text-[#00B4A6] hover:text-[#0B2D5B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Voir le chapitre Pythagore 4e <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            <article className="rounded-2xl border border-[#0B2D5B]/12 bg-[#FFFDF7] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#D6F5E3]/30 overflow-hidden">
                <img
                  src="/src/assets/images/savia_lycee_prep_1797533876584.jpg"
                  alt="Bureau d'étude Baccalauréat SAVIA Lycée"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs font-semibold text-[#0B2D5B] mb-1.5">
                  Seconde à Terminale · 15 à 18 ans
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">SAVIA Lycée</h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed mb-5 flex-1">
                  Interface sobre orientée performance : spécialités, épreuves anticipées de
                  français, philosophie, simulations chronométrées et Grand Oral.
                </p>
                <button
                  onClick={() => onOpenChapter('term-spe-maths-derivation')}
                  className="text-sm font-semibold text-[#00B4A6] hover:text-[#0B2D5B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Voir Dérivation Terminale <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 12-GRADE EXPLORER */}
      <section className="py-16 lg:py-20 max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-display font-bold text-2xl lg:text-3xl text-[#0B2D5B] mb-2">
              02. Tous les niveaux du CP à la Terminale
            </h2>
            <p className="text-[#0B2D5B]/75 max-w-2xl">
              Programmes de l’Éducation nationale française applicables aux établissements
              homologués en Tunisie, avec distinction claire des chapitres complets et des modules en
              production.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B2D5B]/5 border border-[#0B2D5B]/10 self-start">
            {(
              [
                { id: 'primaire', label: 'Primaire (CP–CM2)' },
                { id: 'college', label: 'Collège (6e–3e)' },
                { id: 'lycee', label: 'Lycée (2nde–Term)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCycle(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeCycle === tab.id
                    ? 'bg-[#0B2D5B] text-white'
                    : 'text-[#0B2D5B]/75 hover:text-[#0B2D5B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredGrades.map((grade) => {
            const completeCount = COMPLETE_CHAPTERS.filter((c) => c.gradeCode === grade.code).length;
            return (
              <button
                key={grade.code}
                onClick={() => {
                  onSelectGrade(grade.code);
                  onNavigate('curriculum');
                }}
                className="text-left p-5 rounded-xl bg-white border border-[#0B2D5B]/12 hover:border-[#00B4A6] transition-colors flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display font-bold text-xl text-[#0B2D5B] group-hover:text-[#00B4A6] transition-colors">
                      {grade.code}
                    </span>
                    <span className="text-xs text-[#0B2D5B]/60 font-medium">{grade.ageLabel}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#00B4A6] mb-2">{grade.label}</p>
                  <p className="text-sm text-[#0B2D5B]/75 leading-relaxed">{grade.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#0B2D5B]/8 text-xs text-[#0B2D5B]/65 flex items-center justify-between">
                  <span>
                    {completeCount > 0
                      ? `${completeCount} chapitre(s) complet(s)`
                      : 'Programme structuré'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00B4A6]" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* CORE CAPABILITIES BENTO */}
      <section className="border-t border-[#0B2D5B]/10 bg-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl lg:text-3xl text-[#0B2D5B] mb-3">
              03. Une pédagogie complète, interactive et sécurisée
            </h2>
            <p className="text-[#0B2D5B]/75">
              Chaque outil travaille ensemble : l’intelligence artificielle accompagne la réflexion
              pendant que les simulations ancrent la compréhension.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
            <div className="md:col-span-4 p-7 rounded-2xl bg-[#FFFDF7] border border-[#0B2D5B]/12 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00B4A6] mb-2">
                  <Sparkles className="w-4 h-4" />
                  <span>SAVIA IA · Pédagogie socratique protégée</span>
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                  Un tuteur personnel qui guide sans donner la réponse toute faite
                </h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed max-w-2xl">
                  Disponible depuis chaque cours, SAVIA IA adapte son vocabulaire à l’âge de
                  l’élève, propose des indices progressifs, vérifie ses raisonnements mathématiques
                  et reste strictement encadré pour la protection des mineurs.
                </p>
              </div>
              <div className="mt-6">
                <button
                  onClick={onOpenTutor}
                  className="px-4 py-2.5 rounded-lg bg-[#0B2D5B] text-white text-sm font-semibold hover:bg-[#0B2D5B]/90 transition-colors cursor-pointer"
                >
                  Essayer le Tuteur IA
                </button>
              </div>
            </div>

            <div className="md:col-span-2 p-7 rounded-2xl bg-[#D6F5E3]/35 border border-[#00B4A6]/25 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B2D5B] mb-2">
                  <Sliders className="w-4 h-4 text-[#00B4A6]" />
                  <span>Laboratoire interactif</span>
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                  Outils manipulables
                </h3>
                <p className="text-sm text-[#0B2D5B]/80 leading-relaxed">
                  Fractions, droite numérique, géométrie de Pythagore, courbe exponentielle,
                  atelier de grammaire et frises historiques.
                </p>
              </div>
              <button
                onClick={() => onNavigate('tools')}
                className="mt-6 text-sm font-semibold text-[#0B2D5B] hover:text-[#00B4A6] inline-flex items-center gap-1.5 cursor-pointer"
              >
                Ouvrir la bibliothèque <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-3 p-7 rounded-2xl bg-[#FFFDF7] border border-[#0B2D5B]/12 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FF8C42] mb-2">
                  <FileUp className="w-4 h-4" />
                  <span>Import sans conservation</span>
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                  Générateur de ressources depuis vos cours
                </h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed">
                  Importez un PDF, une photo de cahier ou un texte : SAVIA génère une fiche de
                  révision, un quiz et des flashcards adaptés au niveau, sans conserver les
                  fichiers importés.
                </p>
              </div>
              <button
                onClick={() => onNavigate('ai-generator')}
                className="mt-6 text-sm font-semibold text-[#00B4A6] hover:text-[#0B2D5B] inline-flex items-center gap-1.5 cursor-pointer"
              >
                Générer une fiche <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-3 p-7 rounded-2xl bg-[#FFFDF7] border border-[#0B2D5B]/12 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00B4A6] mb-2">
                  <Users className="w-4 h-4" />
                  <span>Écosystème complet</span>
                </div>
                <h3 className="font-display font-bold text-xl text-[#0B2D5B] mb-2">
                  Espaces Élève, Parents & Enseignants
                </h3>
                <p className="text-sm text-[#0B2D5B]/75 leading-relaxed">
                  Suivi multi-enfants et consentement parental pour les familles ; gestion de
                  classes, devoirs et remédiation pour les enseignants.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
                <button
                  onClick={() => onNavigate('parent')}
                  className="text-[#0B2D5B] hover:text-[#00B4A6] cursor-pointer"
                >
                  Espace Parents
                </button>
                <button
                  onClick={() => onNavigate('teacher')}
                  className="text-[#0B2D5B] hover:text-[#00B4A6] cursor-pointer"
                >
                  Espace Enseignants
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TUNISIA CONTEXT & TRUST */}
      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="rounded-2xl bg-[#0B2D5B] text-white p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#D6F5E3] mb-2">
              Conçu pour les familles et établissements en Tunisie
            </p>
            <h2 className="font-display font-bold text-2xl lg:text-3xl mb-3">
              Conformité pédagogique et protection des données des mineurs
            </h2>
            <p className="text-sm text-white/80 leading-relaxed max-w-2xl">
              SAVIA applique les principes de minimisation des données, d’absence de publicité
              comportementale, de contrôle parental et de conformité RGPD & loi tunisienne sur la
              protection des données personnelles.
            </p>
            <div className="mt-6 flex flex-wrap gap-6 text-xs text-[#D6F5E3]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Zéro publicité ciblée
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4" /> Référentiel Éducation nationale française
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" /> Droit à l’effacement immédiat
              </span>
            </div>
          </div>
          <div className="lg:col-span-5 bg-white/10 rounded-xl p-5 border border-white/15">
            <p className="text-xs font-semibold text-[#F4C430] mb-3">
              Exemples d’établissements du réseau en Tunisie
            </p>
            <ul className="space-y-2 text-xs text-white/90">
              {TUNISIA_HOMOLOGATED_SCHOOLS.slice(0, 4).map((sc) => (
                <li key={sc.name} className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 last:border-0 last:pb-0">
                  <span className="font-medium">{sc.name}</span>
                  <span className="text-white/65 shrink-0">{sc.city}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* PRICING SECTION — TND & EUR */}
      <section id="tarifs" className="border-t border-[#0B2D5B]/10 bg-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <h2 className="font-display font-bold text-2xl lg:text-3xl text-[#0B2D5B] mb-2">
                04. Offres claires en Dinars Tunisiens et en Euros
              </h2>
              <p className="text-[#0B2D5B]/75">
                Tarification transparente adaptée au marché tunisien. Paiement en ligne via
                prestataire agréé en cours d’intégration (aucune transaction simulée).
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B2D5B]/5 border border-[#0B2D5B]/10 self-start">
              <button
                onClick={() => setCurrency('TND')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  currency === 'TND' ? 'bg-[#0B2D5B] text-white' : 'text-[#0B2D5B]/75'
                }`}
              >
                Dinars (DT)
              </button>
              <button
                onClick={() => setCurrency('EUR')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  currency === 'EUR' ? 'bg-[#0B2D5B] text-white' : 'text-[#0B2D5B]/75'
                }`}
              >
                Euros (€)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.code}
                className={`p-6 rounded-2xl border flex flex-col justify-between ${
                  plan.highlight
                    ? 'border-[#00B4A6] bg-[#D6F5E3]/20'
                    : 'border-[#0B2D5B]/12 bg-[#FFFDF7]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#00B4A6] mb-1">{plan.audience}</p>
                  <h3 className="font-display font-bold text-lg text-[#0B2D5B] mb-2">{plan.name}</h3>
                  <div className="font-display font-extrabold text-3xl text-[#0B2D5B] font-mono-num mb-3">
                    {formatPrice(plan.priceTnd)}
                    <span className="text-xs font-normal text-[#0B2D5B]/60"> / mois</span>
                  </div>
                  <p className="text-xs text-[#0B2D5B]/75 leading-relaxed mb-5">{plan.summary}</p>
                  <ul className="space-y-2 mb-6">
                    {plan.limits.map((lim) => (
                      <li key={lim} className="flex items-start gap-2 text-xs text-[#0B2D5B]/85">
                        <Check className="w-3.5 h-3.5 text-[#00B4A6] shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => (isAuthenticated ? onNavigate('pricing') : onSignIn())}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    plan.highlight
                      ? 'bg-[#00B4A6] hover:bg-[#009b8f] text-white'
                      : 'border border-[#0B2D5B]/20 hover:border-[#0B2D5B] text-[#0B2D5B]'
                  }`}
                >
                  {isAuthenticated ? 'Gérer mon offre' : 'Choisir cette offre'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#0B2D5B]/10 bg-[#FFFDF7] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <SaviaLogo size="sm" />
            <p className="text-xs text-[#0B2D5B]/65 mt-2">
              SAVIA — « Chaque jour, un pas vers la réussite. » · Tunisie & Francophonie
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#0B2D5B]/75">
            <button onClick={() => onNavigate('curriculum')} className="hover:text-[#0B2D5B] cursor-pointer">
              Programmes CP–Terminale
            </button>
            <button onClick={() => onNavigate('exams')} className="hover:text-[#0B2D5B] cursor-pointer">
              Brevet & Bac
            </button>
            <button onClick={() => onNavigate('privacy')} className="hover:text-[#0B2D5B] cursor-pointer">
              Confidentialité & Protection des mineurs
            </button>
            <button onClick={() => onNavigate('admin')} className="hover:text-[#0B2D5B] cursor-pointer">
              Administration
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
