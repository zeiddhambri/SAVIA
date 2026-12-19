import React, { useState } from 'react';
import {
  ArrowRight,
  Atom,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  FlaskConical,
  Globe2,
  GraduationCap,
  Languages,
  Leaf,
  Lightbulb,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { TUNISIA_HOMOLOGATED_SCHOOLS } from '../data/curriculumCatalog.ts';
import { SAVIA_TIERS } from '../data/saviaTiers.ts';
import type { AppView, CompanionGender } from '../types/savia.ts';
import type { Locale, TranslationDict } from '../i18n/translations.ts';
import {
  SaviaLogo,
  SaviaTreasureChest,
  SaviHeroScene,
  SaviIllustration,
  type CompanionMode,
  type SaviMood,
} from './SaviaBrand.tsx';

interface LandingPageProps {
  t: TranslationDict;
  locale: Locale;
  onChangeLocale: (loc: Locale) => void;
  onNavigate: (view: AppView) => void;
  onSelectGrade: (gradeCode: string) => void;
  onOpenChapter: (slug: string) => void;
  onOpenTutor: () => void;
  isAuthenticated: boolean;
  onSignIn: () => void;
  companionGender: CompanionGender;
  onChangeCompanionGender: (gender: CompanionGender) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  t,
  locale,
  onChangeLocale,
  onNavigate,
  onSelectGrade,
  onOpenChapter,
  onOpenTutor,
  isAuthenticated,
  companionGender,
  onChangeCompanionGender,
}) => {
  const [activeChallengeTab, setActiveChallengeTab] = useState<
    'daily' | 'stars' | 'badges' | 'missions' | 'milestones'
  >('daily');
  const [celebratePreview, setCelebratePreview] = useState(false);
  const [activeSaviExpr, setActiveSaviExpr] = useState<number>(0);
  const [companionPreview, setCompanionPreview] = useState<CompanionMode>('duo');
  const [selectedTierIdx, setSelectedTierIdx] = useState<number>(0);
  const [showEvolutionBoard, setShowEvolutionBoard] = useState<boolean>(false);
  const [paceLevel, setPaceLevel] = useState<'decouverte' | 'entrainement' | 'defi'>('entrainement');

  const universeDoors = [
    {
      title: 'Les explorateurs',
      grades: 'CP à CM2',
      cta: 'Je découvre !',
      bg: 'bg-[#FFF5DF]',
      border: 'border-[#FFB84D]/50 hover:border-[#FFB84D]',
      btnBg: 'bg-[#FFB84D] hover:bg-[#f2a835] text-[#1E1B3A]',
      img: '/src/assets/images/savia_kids_world_1797533873986.jpg',
      alt: 'Les explorateurs — SAVIA Primaire CP à CM2',
      desc: 'Jeux visuels, lecture accompagnée et premiers défis ludiques avec SAVI.',
      onClick: () => {
        onSelectGrade('CP');
        onNavigate('programme-cp');
      },
    },
    {
      title: 'Les aventuriers',
      grades: '6e à 3e',
      cta: 'Accéder à SAVIA Campus',
      bg: 'bg-[#E8F9F3]',
      border: 'border-[#46C7A5]/50 hover:border-[#46C7A5]',
      btnBg: 'bg-[#46C7A5] hover:bg-[#38b594] text-white',
      img: '/src/assets/images/savia_college_lab_1797533875295.jpg',
      alt: 'Les aventuriers — SAVIA Campus Collège 6e à 3e',
      desc: 'Interface Collège moderne : fiches, exercices corrigés, Brevet (DNB) et orientation.',
      onClick: () => {
        onSelectGrade('4e');
        onNavigate('campus');
      },
    },
    {
      title: 'Les conquérants',
      grades: 'Seconde à Terminale',
      cta: 'Ouvrir SAVIA Campus Lycée',
      bg: 'bg-[#EFEBFD]',
      border: 'border-[#6256D9]/40 hover:border-[#6256D9]',
      btnBg: 'bg-[#6256D9] hover:bg-[#5146c4] text-white',
      img: '/src/assets/images/savia_lycee_prep_1797533876584.jpg',
      alt: 'Les conquérants — SAVIA Campus Lycée Seconde à Terminale',
      desc: 'Interface épurée orientée objectifs, spécialités, EAF, Baccalauréat et Grand Oral.',
      onClick: () => {
        onSelectGrade('Terminale');
        onNavigate('campus');
      },
    },
  ];

  const gradeCards = [
    {
      range: 'CP – CE1',
      targetGrade: 'CP',
      stage: 'Primaire · Premiers pas',
      tier: 'primary' as const,
      bg: 'bg-[#FFF5DF]',
      border: 'border-[#FFB84D]/45 hover:border-[#FFB84D]',
      accent: '#D97706',
      desc: 'Jeux de lecture, premiers nombres et découvertes illustrées avec SAVI.',
      Icon: Star,
    },
    {
      range: 'CE2 – CM2',
      targetGrade: 'CM2',
      stage: 'Primaire · Explorateurs',
      tier: 'primary' as const,
      bg: 'bg-[#E8F9F3]',
      border: 'border-[#46C7A5]/45 hover:border-[#46C7A5]',
      accent: '#0E9F7E',
      desc: 'Fractions visuelles, problèmes guidés, grammaire et passage en 6e.',
      Icon: Rocket,
    },
    {
      range: '6e – 3e',
      targetGrade: '4e',
      stage: 'Collège · Aventure & Défis',
      tier: 'middle' as const,
      bg: 'bg-[#EFEBFD]',
      border: 'border-[#6256D9]/35 hover:border-[#6256D9]',
      accent: '#6256D9',
      desc: 'Géométrie interactive, argumentation, sciences et préparation au Brevet.',
      Icon: Compass,
    },
    {
      range: 'Seconde',
      targetGrade: 'Seconde',
      stage: 'Lycée · Fondations solides',
      tier: 'high' as const,
      bg: 'bg-[#FFFFFF]',
      border: 'border-[#1E1B3A]/15 hover:border-[#6256D9]',
      accent: '#1E1B3A',
      desc: 'Méthodologie rigoureuse, fonctions, dissertation et choix de spécialités.',
      Icon: Target,
    },
    {
      range: 'Première',
      targetGrade: 'Première',
      stage: 'Lycée · Spécialités & EAF',
      tier: 'high' as const,
      bg: 'bg-[#FFFFFF]',
      border: 'border-[#1E1B3A]/15 hover:border-[#6256D9]',
      accent: '#6256D9',
      desc: 'Entraînement ciblé pour les épreuves anticipées de français et spécialités.',
      Icon: BarChart3,
    },
    {
      range: 'Terminale',
      targetGrade: 'Terminale',
      stage: 'Lycée · Cap sur le Bac',
      tier: 'high' as const,
      bg: 'bg-[#FFFFFF]',
      border: 'border-[#1E1B3A]/15 hover:border-[#6256D9]',
      accent: '#1E1B3A',
      desc: 'Dérivation, philosophie, simulations d’examen et Grand Oral.',
      Icon: GraduationCap,
    },
  ];

  const subjectAdventures = [
    {
      title: 'Français',
      slogan: 'Les mots sont tes super-pouvoirs !',
      color: '#6256D9',
      softBg: 'bg-[#EFEBFD]',
      Icon: BookOpen,
      action: () => onOpenChapter('4e-francais-argumentation'),
    },
    {
      title: 'Mathématiques',
      slogan: 'Les défis n’attendent que toi !',
      color: '#FFB84D',
      softBg: 'bg-[#FFF5DF]',
      Icon: Calculator,
      action: () => onOpenChapter('4e-maths-pythagore'),
    },
    {
      title: 'Sciences',
      slogan: 'Explore les secrets du monde !',
      color: '#46C7A5',
      softBg: 'bg-[#E8F9F3]',
      Icon: Atom,
      action: () => onNavigate('tools'),
    },
    {
      title: 'Histoire-Géographie',
      slogan: 'Voyage dans le temps et l’espace !',
      color: '#FF7185',
      softBg: 'bg-[#FFEBEF]',
      Icon: Globe2,
      action: () => onNavigate('tools'),
    },
    {
      title: 'Anglais',
      slogan: 'Ouvre les portes du monde !',
      color: '#3B82F6',
      softBg: 'bg-[#EBF3FE]',
      Icon: Languages,
      action: () => onNavigate('subjects'),
    },
    {
      title: 'Physique-Chimie',
      slogan: 'Perce les lois de la matière !',
      color: '#6256D9',
      softBg: 'bg-[#F3F1FC]',
      Icon: FlaskConical,
      action: () => onNavigate('tools'),
    },
    {
      title: 'SVT',
      slogan: 'Comprends le vivant et la Terre !',
      color: '#46C7A5',
      softBg: 'bg-[#E8F9F3]',
      Icon: Leaf,
      action: () => onNavigate('subjects'),
    },
  ];

  const challengePreviews = {
    daily: {
      label: 'Défi du jour',
      title: 'Prêt à relever le défi du jour ?',
      desc: 'Chaque défi terminé te permet de gagner des étoiles, débloquer des badges et avancer à ton rythme sur un format court de 10 minutes.',
      badge: 'Mode aventure · Exemple de défi quotidien',
      rewardA: '⭐ 20 Points à gagner',
      rewardB: '🏅 1 Badge à débloquer',
      Icon: Sparkles,
      accent: '#FFB84D',
    },
    stars: {
      label: 'Étoiles & Points',
      title: 'Chaque essai te rapporte des points d’effort',
      desc: 'Les étoiles récompensent ta persévérance et ta compréhension, même lorsque tu prends le temps de réessayer.',
      badge: 'Aperçu · Système d’encouragement',
      rewardA: '⭐ Points d’effort cumulés',
      rewardB: '🔥 Régularité récompensée',
      Icon: Star,
      accent: '#6256D9',
    },
    badges: {
      label: 'Badges d’aventure',
      title: 'Débloque des insignes au fil de tes découvertes',
      desc: 'Collectionne des badges personnels (Premier Pas, Explorateur Curieux, Maîtrise Confirmée) dans ton espace élève.',
      badge: 'Aperçu · Sans classement compétitif',
      rewardA: '🏅 Badges personnels',
      rewardB: '🎯 Zéro pression inutile',
      Icon: Award,
      accent: '#46C7A5',
    },
    missions: {
      label: 'Missions par chapitre',
      title: 'Transforme chaque notion en quête structurée',
      desc: 'De la découverte visuelle jusqu’à la synthèse finale, chaque étape débloque la suivante.',
      badge: 'Aperçu · 17 étapes guidées',
      rewardA: '🧭 17 étapes progressives',
      rewardB: '💡 Indices SAVI intégrés',
      Icon: Compass,
      accent: '#FF7185',
    },
    milestones: {
      label: 'Paliers de progrès',
      title: 'Visualise tes compétences maîtrisées',
      desc: 'Suis ta progression chapitre par chapitre avec un historique clair consultable avec tes parents.',
      badge: 'Aperçu · Suivi transparent',
      rewardA: '📈 Compétences validées',
      rewardB: '👨‍👩‍👧 Partageable avec les parents',
      Icon: Trophy,
      accent: '#FFB84D',
    },
  };

  const saviExpressions: Array<{
    label: string;
    mood: SaviMood;
    quote: string;
  }> = [
    {
      label: 'Joyeux',
      mood: 'encouraging',
      quote: 'Prêt pour une nouvelle aventure ? On commence doucement et on progresse ensemble !',
    },
    {
      label: 'Curieux',
      mood: 'tablet',
      quote: 'Tu te poses une question sur ton cours ? Explorons l’idée étape par étape !',
    },
    {
      label: 'Réfléchi',
      mood: 'thinking',
      quote: 'Prends le temps d’observer les indices avant de répondre, c’est comme ça qu’on comprend vraiment.',
    },
    {
      label: 'Encourageant',
      mood: 'primary',
      quote: 'Une erreur ? Ce n’est jamais grave : tu progresses à chaque nouvel essai !',
    },
    {
      label: 'Célébrant',
      mood: 'celebrating',
      quote: 'Bravo ! Chaque petite victoire compte sur le chemin de la réussite !',
    },
    {
      label: 'Pédagogue',
      mood: 'explaining',
      quote: 'Je t’explique la méthode sans jamais faire l’exercice à ta place.',
    },
  ];

  const activeChallenge = challengePreviews[activeChallengeTab];
  const currentExpr = saviExpressions[activeSaviExpr];

  return (
    <div className="bg-[#F5F3EC] text-[#1E1B3A] overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="max-w-7xl mx-auto px-6 pt-8 pb-14 lg:pt-12 lg:pb-16">
        <div className="rounded-[36px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-bold tracking-wide text-[#46C7A5] mb-2 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#FFB84D]" />
              <span>{t.heroBadge}</span>
            </p>

            <h1 className="font-display font-bold text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.1] tracking-tight text-[#1E1B3A] mb-3">
              {t.heroTitle}
            </h1>

            <p className="font-display font-semibold text-lg sm:text-xl text-[#6256D9] mb-4">
              {t.heroSecondaryTitle}
            </p>

            <p className="text-base sm:text-lg text-[#1E1B3A]/80 leading-relaxed max-w-xl mb-8">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => (isAuthenticated ? onNavigate('student') : onNavigate('auth'))}
                className="px-7 py-3.5 rounded-full bg-[#6256D9] hover:bg-[#5146c4] active:scale-95 text-white font-bold text-base shadow-sm transition-transform duration-200 hover:-translate-y-0.5 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{t.heroPrimaryCta}</span>
              </button>
              <button
                onClick={() => {
                  const el = document.getElementById('universes');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onNavigate('curriculum');
                }}
                className="px-6 py-3.5 rounded-full bg-white border-2 border-[#6256D9]/30 hover:border-[#6256D9] active:scale-95 text-[#6256D9] font-bold text-base transition-all duration-200 whitespace-nowrap cursor-pointer"
              >
                {t.heroSecondaryCta}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <SaviHeroScene />
          </div>
        </div>
      </section>

      {/* 2. CHOISIS TON UNIVERS — 3 ILLUSTRATED ENTRANCE DOORS (FROM SAVIA_2 INSPIRATION) */}
      <section id="universes" className="max-w-7xl mx-auto px-6 pb-16">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A] mb-2">
            Choisis ton univers
          </h2>
          <p className="text-base text-[#1E1B3A]/75">
            Un même univers SAVIA qui évolue avec ton âge : ludique en primaire, dynamique au collège,
            sobre et orienté objectifs au lycée.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {universeDoors.map((door) => (
            <article
              key={door.title}
              className={`group relative rounded-[30px] border-2 ${door.bg} ${door.border} shadow-sm overflow-hidden transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between`}
            >
              {/* Hover Star Sparkle */}
              <span
                className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 text-[#FFB84D] flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 pointer-events-none shadow-sm"
                aria-hidden="true"
              >
                <Star className="w-4 h-4 fill-current" />
              </span>

              <div className="aspect-[4/3] overflow-hidden bg-white">
                <img
                  src={door.img}
                  alt={door.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold text-[#6256D9] mb-1">{door.grades}</p>
                  <h3 className="font-display font-bold text-2xl text-[#1E1B3A] mb-2">
                    {door.title}
                  </h3>
                  <p className="text-sm text-[#1E1B3A]/80 leading-relaxed mb-5">{door.desc}</p>
                </div>

                <button
                  onClick={door.onClick}
                  className={`w-full py-3 px-5 rounded-full text-sm font-bold ${door.btnBg} active:scale-95 transition-transform duration-200 inline-flex items-center justify-center gap-2 cursor-pointer`}
                >
                  <span>{door.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. GRADE SELECTION ("Tu es en quelle classe ?") */}
      <section className="py-16 bg-white border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A] mb-2">
              {t.gradesTitle}
            </h2>
            <p className="text-base text-[#1E1B3A]/75">{t.gradesSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {gradeCards.map(({ range, targetGrade, stage, tier, bg, border, accent, desc, Icon }) => (
              <button
                key={range}
                onClick={() => {
                  onSelectGrade(targetGrade);
                  onNavigate(
                    targetGrade === 'CP' || targetGrade === 'CM2' ? 'programme-cp' : 'campus',
                  );
                }}
                className={`group relative text-left p-6 rounded-[28px] border-2 ${bg} ${border} shadow-sm transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between cursor-pointer`}
              >
                <span
                  className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[#FFB84D]"
                  aria-hidden="true"
                >
                  <Sparkles className="w-4 h-4" />
                </span>

                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="text-xs font-bold" style={{ color: accent }}>
                      {stage}
                    </span>
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        tier === 'high' ? 'bg-[#F5F3EC]' : 'bg-white shadow-sm'
                      }`}
                    >
                      <Icon className="w-6 h-6" style={{ color: accent }} />
                    </div>
                  </div>
                  <h3 className="font-display font-bold text-2xl text-[#1E1B3A] mb-2">{range}</h3>
                  <p className="text-sm text-[#1E1B3A]/80 leading-relaxed mb-5">{desc}</p>
                </div>

                <div
                  className="pt-4 border-t border-[#1E1B3A]/10 text-sm font-bold flex items-center justify-between"
                  style={{ color: accent }}
                >
                  <span>Explorer ce parcours</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SUBJECT DISCOVERY ("Découvre toutes les aventures qui t'attendent !") */}
      <section className="py-16 bg-[#F5F3EC] border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A] mb-2">
                {t.subjectsTitle}
              </h2>
              <p className="text-base text-[#1E1B3A]/75">{t.subjectsSubtitle}</p>
            </div>
            <button
              onClick={() => onNavigate('subjects')}
              className="text-sm font-bold text-[#6256D9] hover:text-[#1E1B3A] inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              Toutes les matières <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {subjectAdventures.map(({ title, slogan, color, softBg, Icon, action }) => (
              <button
                key={title}
                onClick={action}
                className="group relative text-left p-6 rounded-[26px] bg-white border border-[#6256D9]/15 hover:border-[#6256D9] shadow-sm transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
              >
                <span
                  className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[#FFB84D]"
                  aria-hidden="true"
                >
                  <Star className="w-4 h-4 fill-current" />
                </span>
                <div>
                  <div
                    className={`w-14 h-14 rounded-2xl ${softBg} flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="w-7 h-7" style={{ color }} />
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-1.5">{title}</h3>
                  <p className="text-sm text-[#1E1B3A]/75 leading-relaxed mb-4">{slogan}</p>
                </div>
                <span
                  className="text-xs font-bold inline-flex items-center gap-1"
                  style={{ color }}
                >
                  Découvrir <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. GAMIFICATION SECTION ("Les défis SAVIA") */}
      <section className="py-16 bg-white border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="relative rounded-[34px] bg-gradient-to-br from-[#EFEBFD] via-[#F9F8FE] to-[#FFF6E5] border border-[#6256D9]/20 p-6 sm:p-10 lg:p-12 overflow-hidden">
            {/* Optional celebration sparkle burst on preview click */}
            {celebratePreview && (
              <div
                className="pointer-events-none absolute inset-x-0 top-4 flex justify-center gap-6 z-20"
                aria-hidden="true"
              >
                <Star className="w-6 h-6 text-[#FFB84D] fill-current animate-savia-float" />
                <Sparkles className="w-6 h-6 text-[#46C7A5] animate-savia-twinkle" />
                <Star className="w-5 h-5 text-[#FF7185] fill-current animate-savia-float-alt" />
                <Trophy className="w-6 h-6 text-[#6256D9] animate-savia-float" />
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
                <p className="text-xs font-bold text-[#6256D9] mb-2">
                  Motivation bienveillante · Aperçu interactif
                </p>
                <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A] mb-3">
                  {t.gamificationTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#1E1B3A]/80 leading-relaxed mb-6">
                  {t.gamificationSubtitle}
                </p>
                <SaviaTreasureChest />
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap gap-2">
                  {(
                    Object.keys(challengePreviews) as Array<keyof typeof challengePreviews>
                  ).map((key) => {
                    const active = activeChallengeTab === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setActiveChallengeTab(key)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#6256D9] text-white shadow-sm'
                            : 'bg-white text-[#1E1B3A]/80 border border-[#6256D9]/20 hover:border-[#6256D9]'
                        }`}
                      >
                        {challengePreviews[key].label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-6 sm:p-8 rounded-[28px] bg-white border border-[#6256D9]/15 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-[#6256D9]">{activeChallenge.badge}</span>
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center bg-[#F5F3EC]"
                      style={{ color: activeChallenge.accent }}
                    >
                      <activeChallenge.Icon className="w-6 h-6" />
                    </div>
                  </div>
                  <h3 className="font-display font-bold text-2xl text-[#1E1B3A]">
                    {activeChallenge.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#1E1B3A]/80 leading-relaxed">
                    {activeChallenge.desc}
                  </p>
                  <div className="flex flex-wrap items-center gap-6 py-2 text-xs font-bold text-[#1E1B3A]">
                    <span className="text-[#6256D9]">{activeChallenge.rewardA}</span>
                    <span className="text-[#0E9F7E]">{activeChallenge.rewardB}</span>
                  </div>
                  <div className="pt-1 flex flex-wrap gap-3">
                    <button
                      onClick={() => {
                        setCelebratePreview(true);
                        setTimeout(() => setCelebratePreview(false), 2200);
                      }}
                      className="px-5 py-2.5 rounded-full bg-[#FFB84D] hover:bg-[#f2a835] active:scale-95 text-[#1E1B3A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-transform"
                    >
                      Simuler une réussite <Sparkles className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onOpenChapter('cm2-maths-fractions')}
                      className="px-5 py-2.5 rounded-full bg-[#6256D9] hover:bg-[#5146c4] active:scale-95 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-transform"
                    >
                      Relever un vrai défi <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MEET SAVI & SAVIA DUO + CONNECTION LOGIC */}
      <section id="meet-savi" className="py-16 bg-[#F5F3EC] border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="rounded-[34px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col items-center justify-center gap-4">
              <div className="p-3 rounded-[28px] bg-[#FAF9FE] border border-[#6256D9]/15 transition-transform duration-200 hover:scale-[1.02]">
                <SaviIllustration mood={currentExpr.mood} size={280} companion={companionPreview} />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {(
                  [
                    { id: 'duo', label: 'Duo Savi & Savia' },
                    { id: 'boy', label: 'Savi (Garçon)' },
                    { id: 'girl', label: 'Savia (Fille)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCompanionPreview(item.id);
                      if (item.id === 'boy' || item.id === 'girl') {
                        onChangeCompanionGender(item.id);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      companionPreview === item.id
                        ? 'bg-[#6256D9] text-white'
                        : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#EFEBFD]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-bold text-[#6256D9]">
                Nos mascottes · Un compagnon adapté à chaque élève
              </p>
              <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A]">
                {t.meetSaviTitle}
              </h2>
              <p className="text-base sm:text-lg text-[#1E1B3A]/85 leading-relaxed">
                {t.meetSaviIntro}
              </p>

              {/* Boy -> Savi / Girl -> Savia connection rule cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onChangeCompanionGender('boy');
                    setCompanionPreview('boy');
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    companionGender === 'boy'
                      ? 'bg-[#EFEBFD] border-[#6256D9]'
                      : 'bg-[#F5F3EC] border-[#6256D9]/20 hover:border-[#6256D9]'
                  }`}
                >
                  <img
                    src="/assets/savi/savi_avatar_hd.png"
                    alt="Savi"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#6256D9]">Élève garçon connecté</p>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      → Savi t’accompagne
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onChangeCompanionGender('girl');
                    setCompanionPreview('girl');
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    companionGender === 'girl'
                      ? 'bg-[#FFEBEF] border-[#FF7185]'
                      : 'bg-[#F5F3EC] border-[#FF7185]/25 hover:border-[#FF7185]'
                  }`}
                >
                  <img
                    src="/assets/savi/savia_girl_avatar_hd.png"
                    alt="Savia"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#D94660]">Élève fille connectée</p>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">
                      → Savia t’accompagne
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {saviExpressions.map((expr, idx) => (
                  <button
                    key={expr.label}
                    onClick={() => setActiveSaviExpr(idx)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      activeSaviExpr === idx
                        ? 'bg-[#6256D9] text-white'
                        : 'bg-[#F5F3EC] text-[#1E1B3A] hover:bg-[#EFEBFD]'
                    }`}
                  >
                    {expr.label}
                  </button>
                ))}
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/15 text-sm sm:text-base font-semibold text-[#1E1B3A]">
                « {currentExpr.quote} »
              </div>

              <button
                onClick={onOpenTutor}
                className="px-6 py-3 rounded-full bg-[#46C7A5] hover:bg-[#38b594] active:scale-95 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-transform"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  Poser une question à {companionGender === 'girl' ? 'Savia IA' : 'Savi IA'}
                </span>
              </button>
            </div>
          </div>

          {/* 4-TIER EVOLUTION SHOWCASE (Explorateur -> Aventurier -> Stratège -> Coach) */}
          <div className="mt-8 rounded-[34px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#6256D9] mb-1">
                  Évolution du CP à la Terminale · Design System Savi &amp; Savia
                </p>
                <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#1E1B3A]">
                  Les 4 paliers d’accompagnement SAVIA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEvolutionBoard((v) => !v)}
                className="px-4 py-2 rounded-full bg-[#EFEBFD] hover:bg-[#6256D9] hover:text-white text-[#6256D9] text-xs font-bold transition-colors self-start sm:self-auto cursor-pointer"
              >
                {showEvolutionBoard ? 'Masquer la planche des 4 paliers' : 'Voir la planche visuelle des 4 paliers'}
              </button>
            </div>

            {showEvolutionBoard && (
              <div className="rounded-2xl overflow-hidden border border-[#6256D9]/20 bg-[#FAF9FE] p-3">
                <img
                  src="/assets/aistudio/savia_visuel_3_1e29eafc.webp"
                  alt="Planche complète d’évolution des mascottes Savi et Savia en 4 paliers"
                  className="w-full h-auto rounded-xl object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {SAVIA_TIERS.map((tier, idx) => {
                const active = selectedTierIdx === idx;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTierIdx(idx)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? `${tier.softBg} border-[#6256D9] shadow-sm`
                        : 'bg-[#FAF9FE] border-[#6256D9]/15 hover:border-[#6256D9]/45'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[#6256D9]">
                      {tier.stepNumber}. {tier.name}
                    </p>
                    <p className="font-display font-bold text-sm text-[#1E1B3A] mt-0.5">
                      {tier.gradesRange}
                    </p>
                    <p className="text-xs text-[#1E1B3A]/70 mt-1">{tier.subtitle}</p>
                  </button>
                );
              })}
            </div>

            {(() => {
              const tier = SAVIA_TIERS[selectedTierIdx] || SAVIA_TIERS[0];
              const targetGrade = tier.gradeCodes[0] || 'CP';
              return (
                <div className="rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/15 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#6256D9] text-white text-xs font-bold">
                        Palier {tier.stepNumber} · {tier.name}
                      </span>
                      <span className="text-xs font-bold text-[#1E1B3A]/70">
                        {tier.cycleLabel}
                        {tier.examLabel ? ` · Objectif ${tier.examLabel}` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-[#1E1B3A]/80 leading-relaxed">{tier.toneSummary}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="p-3.5 rounded-xl bg-white border border-[#6256D9]/20 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <img
                            src="/assets/savi/savi_avatar_hd.png"
                            alt="Savi"
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="text-xs font-bold text-[#6256D9]">Savi (Garçon)</span>
                        </div>
                        <p className="text-xs font-semibold text-[#1E1B3A]">
                          « {tier.microCopy.boy.greeting} »
                        </p>
                        <p className="text-[11px] text-[#1E1B3A]/65">
                          Indice : « {tier.microCopy.boy.errorHint} »
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-[#FF7185]/25 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <img
                            src="/assets/savi/savia_girl_avatar_hd.png"
                            alt="Savia"
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="text-xs font-bold text-[#D94660]">Savia (Fille)</span>
                        </div>
                        <p className="text-xs font-semibold text-[#1E1B3A]">
                          « {tier.microCopy.girl.greeting} »
                        </p>
                        <p className="text-[11px] text-[#1E1B3A]/65">
                          Indice : « {tier.microCopy.girl.errorHint} »
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-xs font-bold text-[#1E1B3A]">
                      Mécaniques de gamification adaptées :
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                      {tier.mechanics.map((m) => (
                        <div
                          key={m.title}
                          className="px-3 py-2 rounded-xl bg-white border border-[#6256D9]/15 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-[#1E1B3A]">{m.title}</p>
                            <p className="text-[11px] text-[#1E1B3A]/65">{m.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const normalized =
                          targetGrade === '2nde'
                            ? 'Seconde'
                            : targetGrade === '1re'
                              ? 'Première'
                              : targetGrade;
                        onSelectGrade(normalized);
                        onNavigate(
                          normalized === 'CP' || normalized === 'CM1' || normalized === 'CM2'
                            ? 'programme-cp'
                            : 'campus',
                        );
                      }}
                      className="w-full py-2.5 px-4 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Explorer le programme {tier.gradesRange}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* 7. PERSONALIZED LEARNING ("Chacun avance à son rythme.") */}
      <section className="py-16 bg-white border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1E1B3A] mb-2">
              {t.personalizedTitle}
            </h2>
            <p className="text-base text-[#1E1B3A]/75">{t.personalizedSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-[28px] bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col justify-between space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#6256D9] text-white flex items-center justify-center mb-4">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                  1. Des exercices adaptés à ton niveau
                </h3>
                <p className="text-sm text-[#1E1B3A]/75 leading-relaxed">
                  Choisis ton palier et réessaie autant de fois que nécessaire pour consolider chaque notion.
                </p>
              </div>
              <div className="flex gap-1.5 p-1 rounded-full bg-white border border-[#6256D9]/15">
                {(['decouverte', 'entrainement', 'defi'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setPaceLevel(lvl)}
                    className={`flex-1 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                      paceLevel === lvl ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]/70'
                    }`}
                  >
                    {lvl === 'decouverte' ? 'Découverte' : lvl === 'entrainement' ? 'Pratique' : 'Défi'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-[28px] bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col justify-between space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#FFB84D] text-[#1E1B3A] flex items-center justify-center mb-4">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                  2. Des explications pour mieux comprendre
                </h3>
                <p className="text-sm text-[#1E1B3A]/75 leading-relaxed">
                  Chaque correction détaille le raisonnement pas à pas sans jamais décourager l’élève.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-[#FFB84D]/40 text-xs font-semibold text-[#1E1B3A]">
                Indice SAVI : « Commence par repérer l’angle droit avant d’appliquer la formule ! »
              </div>
            </div>

            <div className="p-6 rounded-[28px] bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col justify-between space-y-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#46C7A5] text-white flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-xl text-[#1E1B3A] mb-2">
                  3. Des progrès visibles à chaque étape
                </h3>
                <p className="text-sm text-[#1E1B3A]/75 leading-relaxed">
                  Visualise clairement tes compétences acquises et les chapitres à réviser en priorité.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-[#46C7A5]/35 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>Illustration de suivi</span>
                  <span className="font-mono-num text-[#46C7A5]">Étape 3 / 4</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#E8F9F3] overflow-hidden">
                  <div className="h-full w-3/4 rounded-full bg-[#46C7A5]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. PARENTS SECTION (WARM MINT SANCTUARY INSPIRED BY SAVIA_2) */}
      <section className="py-16 bg-[#F5F3EC] border-t border-[#6256D9]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="rounded-[34px] bg-[#EEF9F5] border border-[#46C7A5]/35 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold text-[#1B7A62] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#46C7A5]" />
                <span>SAVIA Parents · Sérénité & Protection des mineurs</span>
              </p>
              <h2 className="font-display font-bold text-3xl lg:text-4xl text-[#1B4D3E]">
                {t.parentsTitle}
              </h2>
              <p className="text-base text-[#245F50] leading-relaxed max-w-2xl">
                {t.parentsSubtitle}
              </p>
              <button
                onClick={() => onNavigate('parent')}
                className="mt-2 px-7 py-3.5 rounded-full bg-[#1B4D3E] hover:bg-[#143a2f] active:scale-95 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-transform"
              >
                <Users className="w-4 h-4 text-[#46C7A5]" />
                <span>{t.parentsCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              {[
                { Icon: ShieldCheck, text: 'Un environnement sécurisé pensé pour les enfants' },
                { Icon: TrendingUp, text: 'Un suivi pédagogique clair matière par matière' },
                { Icon: GraduationCap, text: 'Des contenus structurés adaptés aux programmes' },
                { Icon: Sparkles, text: 'Un parcours personnalisé au rythme de chaque élève' },
                { Icon: Users, text: 'Accès parent dédié aux bilans et au contrôle de SAVI IA' },
              ].map(({ Icon, text }) => (
                <div
                  key={text}
                  className="p-3.5 rounded-2xl bg-white border border-[#46C7A5]/25 flex items-center gap-3 text-sm font-semibold text-[#1B4D3E]"
                >
                  <Icon className="w-4 h-4 text-[#46C7A5] shrink-0" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. FINAL CALL TO ACTION */}
      <section className="py-16 bg-white border-t border-[#6256D9]/10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="rounded-[36px] bg-gradient-to-r from-[#6256D9] to-[#7A6EE8] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-sm">
            <div className="space-y-4 max-w-xl text-center lg:text-left">
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-white">
                {t.finalCtaTitle}
              </h2>
              <p className="text-base sm:text-lg text-white/90 leading-relaxed">
                {t.finalCtaText}
              </p>
              <button
                onClick={() => (isAuthenticated ? onNavigate('curriculum') : onNavigate('auth'))}
                className="px-8 py-4 rounded-full bg-[#FFB84D] hover:bg-[#f2a835] active:scale-95 text-[#1E1B3A] font-bold text-base shadow-sm transition-transform duration-200 hover:-translate-y-0.5 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{t.finalCtaButton}</span>
              </button>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <SaviIllustration mood="primary" size={180} companion="duo" />
            </div>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer className="border-t border-[#1E1B3A]/10 bg-[#F5F3EC] py-12">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4 space-y-2">
            <SaviaLogo size="sm" showMiniSavi />
            <p className="text-xs font-bold text-[#6256D9] pt-1">« {t.brandTagline} »</p>
            <p className="text-xs text-[#1E1B3A]/65">
              Plateforme éducative CP–Terminale · {TUNISIA_HOMOLOGATED_SCHOOLS.length} établissements
              référencés en Tunisie.
            </p>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-3 text-xs font-bold text-[#1E1B3A]/80">
            <button
              onClick={() => onNavigate('marketing')}
              className="text-left hover:text-[#6256D9] cursor-pointer"
            >
              {t.footerAbout}
            </button>
            <button onClick={() => onNavigate('curriculum')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.navPaths}
            </button>
            <button onClick={() => onNavigate('subjects')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.navSubjects}
            </button>
            <button onClick={() => onNavigate('parent')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.footerParents}
            </button>
            <button onClick={() => onNavigate('blog')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.navBlog}
            </button>
            <button onClick={() => onNavigate('privacy')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.footerPrivacy}
            </button>
            <button onClick={() => onNavigate('privacy')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.footerTerms}
            </button>
            <a href="mailto:contact@savia-edu.tn" className="text-left hover:text-[#6256D9]">
              {t.footerContact}
            </a>
            <button onClick={() => onNavigate('pricing')} className="text-left hover:text-[#6256D9] cursor-pointer">
              {t.navPricing}
            </button>
          </div>

          <div className="md:col-span-3 flex md:justify-end">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#6256D9]/20">
              {(['fr', 'en', 'ar'] as const).map((loc) => (
                <button
                  key={loc}
                  onClick={() => onChangeLocale(loc)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase cursor-pointer ${
                    locale === loc ? 'bg-[#6256D9] text-white' : 'text-[#1E1B3A]/70'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
