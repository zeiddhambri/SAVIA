import type { CompanionGender } from '../types/savia.ts';

export type MascotTierId = 'explorer' | 'adventurer' | 'strategist' | 'coach';

export interface MascotMicroCopy {
  companionName: 'Savi' | 'Savia';
  greeting: string;
  errorHint: string;
  celebration: string;
  revisionReminder: string;
  shortBanner: string;
}

export interface TierMechanic {
  title: string;
  detail: string;
}

export interface SaviaTierSpec {
  id: MascotTierId;
  stepNumber: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  gradesRange: string;
  gradeCodes: string[];
  cycleLabel: string;
  examLabel: string | null;
  roleTitle: string;
  toneSummary: string;
  accentColor: string;
  softBg: string;
  borderColor: string;
  visualEvolutionNotes: string;
  mechanics: TierMechanic[];
  microCopy: {
    boy: MascotMicroCopy;
    girl: MascotMicroCopy;
  };
}

export const SAVIA_TIERS: SaviaTierSpec[] = [
  {
    id: 'explorer',
    stepNumber: 1,
    name: 'Explorateur',
    subtitle: 'Compagnons d’apprentissage',
    gradesRange: 'CP – CE2',
    gradeCodes: ['CP', 'CE1', 'CE2'],
    cycleLabel: 'Cycle 2 · Fondamentaux',
    examLabel: null,
    roleTitle: 'Compagnons de découverte',
    toneSummary: 'Chaleureux, rassurant, ludique et imagé, sans pression de chronomètre.',
    accentColor: '#FFB84D',
    softBg: 'bg-[#FFF5DF]',
    borderColor: 'border-[#FFB84D]/55',
    visualEvolutionNotes:
      'Enfants 6-8 ans, lunettes rondes, cheveux châtains, sweat à capuche violet à lettre « S », grand cartable coloré et gestes ouverts.',
    mechanics: [
      { title: 'Étoiles d’effort', detail: 'Chaque essai rapporte des étoiles dorées.' },
      { title: 'Badges illustrés', detail: 'Collection bienveillante par matière.' },
      { title: 'Audio-guidage', detail: 'Consignes courtes et rassurantes.' },
      { title: 'Zéro chrono stressant', detail: 'Progression au rythme de l’enfant.' },
    ],
    microCopy: {
      boy: {
        companionName: 'Savi',
        greeting: 'Salut ! C’est Savi. On débloque ton prochain badge ensemble ?',
        errorHint: 'Pas de souci ! Regarde bien l’indice avec Savi et essaie encore une fois.',
        celebration: 'Youpi ! Savi te félicite : tu gagnes +10 étoiles pour ta belle attention !',
        revisionReminder: 'Coucou ! Savi t’attend pour une petite lecture de 5 minutes aujourd’hui.',
        shortBanner: 'Explorateur CP–CE2 · Savi avance pas à pas avec toi !',
      },
      girl: {
        companionName: 'Savia',
        greeting: 'Coucou ! C’est Savia. Prête pour une nouvelle découverte ?',
        errorHint: 'Ce n’est rien ! Savia a trouvé un petit indice pour t’aider à réussir.',
        celebration: 'Bravo championne ! Savia t’offre +10 étoiles pour ce bel effort !',
        revisionReminder: 'Coucou ! Savia a préparé un petit jeu de révision tout doux pour aujourd’hui.',
        shortBanner: 'Exploratrice CP–CE2 · Savia avance pas à pas avec toi !',
      },
    },
  },
  {
    id: 'adventurer',
    stepNumber: 2,
    name: 'Aventurier',
    subtitle: 'Alliés d’autonomie',
    gradesRange: 'CM1 – 6e',
    gradeCodes: ['CM1', 'CM2', '6e'],
    cycleLabel: 'Cycle 3 · Consolidation & Transition 6e',
    examLabel: null,
    roleTitle: 'Alliés d’autonomie',
    toneSummary: 'Dynamique, complice et motivant, orienté prise d’autonomie vers le collège.',
    accentColor: '#46C7A5',
    softBg: 'bg-[#E8F9F3]',
    borderColor: 'border-[#46C7A5]/50',
    visualEvolutionNotes:
      'Pré-ados 9-11 ans, sweat/veste « S » plus structuré, sac à dos d’aventure, tablette ou manuel ouvert.',
    mechanics: [
      { title: 'Quêtes d’autonomie', detail: 'Chapitres structurés en missions guidées.' },
      { title: 'Trophées de niveau', detail: 'Validation claire des paliers CM1–6e.' },
      { title: 'Défis logiques', detail: 'Problèmes visuels et manipulations.' },
      { title: 'Transition 6e', detail: 'Méthode douce pour organiser ses devoirs.' },
    ],
    microCopy: {
      boy: {
        companionName: 'Savi',
        greeting: 'Prêt à relever le défi du jour ? Savi t’accompagne !',
        errorHint: 'Bonne piste ! Savi te propose de relire l’énoncé étape par étape.',
        celebration: 'Superbe avancée ! Savi valide cette quête et débloque la suite du parcours.',
        revisionReminder: 'Objectif du jour : 10 minutes avec Savi pour garder ta série active.',
        shortBanner: 'Aventurier CM1–6e · Savi t’aide à gagner en autonomie.',
      },
      girl: {
        companionName: 'Savia',
        greeting: 'Nouvelle étape franchie ! Savia te montre l’astuce du chapitre.',
        errorHint: 'Tu y es presque ! Savia te conseille de vérifier ton raisonnement pas à pas.',
        celebration: 'Brillant ! Savia valide ton palier et débloque ton nouveau trophée.',
        revisionReminder: 'Petite mission du jour : retrouve Savia pour consolider tes acquis en 10 min.',
        shortBanner: 'Aventurière CM1–6e · Savia t’aide à gagner en autonomie.',
      },
    },
  },
  {
    id: 'strategist',
    stepNumber: 3,
    name: 'Stratège',
    subtitle: 'Mentors de révision',
    gradesRange: '5e – 3e · Brevet DNB',
    gradeCodes: ['5e', '4e', '3e'],
    cycleLabel: 'Cycle 4 · Approfondissement & DNB',
    examLabel: 'DNB (Brevet)',
    roleTitle: 'Mentors de révision',
    toneSummary: 'Structuré, clair et stimulant, sans infantilisation, axé méthode et Brevet.',
    accentColor: '#6256D9',
    softBg: 'bg-[#EFEBFD]',
    borderColor: 'border-[#6256D9]/45',
    visualEvolutionNotes:
      'Collégiens 12-14 ans, veste teddy/sweat « S » moderne, cahiers de révision et fiches DNB.',
    mechanics: [
      { title: 'Défis chrono 10 min', detail: 'Sprints ciblés pour tester ses réflexes.' },
      { title: 'Séries de régularité', detail: 'Maintien du rythme hebdomadaire.' },
      { title: 'Annales Brevet DNB', detail: 'Sujets blancs et rédaction guidée.' },
      { title: 'Fiches méthode', detail: 'Démonstrations et argumentation claires.' },
    ],
    microCopy: {
      boy: {
        companionName: 'Savi',
        greeting: 'Cap sur le Brevet ! Savi t’a préparé un sprint de 10 min.',
        errorHint: 'Point méthode : identifie la propriété attendue avant de calculer. Savi te guide.',
        celebration: 'Solide maîtrise ! Savi enregistre ton score et ajuste ta progression DNB.',
        revisionReminder: 'Ta série reste active : un quiz rapide avec Savi pour ancrer le chapitre.',
        shortBanner: 'Stratège Collège · Savi optimise tes révisions et ta méthode DNB.',
      },
      girl: {
        companionName: 'Savia',
        greeting: 'Objectif DNB : Savia te guide pas à pas sur la méthode.',
        errorHint: 'Regarde la structure de ta justification : Savia te pointe l’étape à préciser.',
        celebration: 'Excellente rigueur ! Savia valide cette compétence dans ton bilan Collège.',
        revisionReminder: 'Rappel stratégique : 10 minutes avec Savia pour consolider tes points clés.',
        shortBanner: 'Stratège Collège · Savia optimise tes révisions et ta méthode DNB.',
      },
    },
  },
  {
    id: 'coach',
    stepNumber: 4,
    name: 'Coach',
    subtitle: 'Coaches méthodologiques',
    gradesRange: '2nde – Terminale · Bac',
    gradeCodes: ['Seconde', 'Première', 'Terminale'],
    cycleLabel: 'Lycée · Spécialités, EAF & Baccalauréat',
    examLabel: 'Baccalauréat',
    roleTitle: 'Coaches méthodologiques',
    toneSummary: 'Sobre, rigoureux et analytique, orienté performance, spécialités et examens du Bac.',
    accentColor: '#1E1B3A',
    softBg: 'bg-white',
    borderColor: 'border-[#1E1B3A]/20',
    visualEvolutionNotes:
      'Lycéens 15-18 ans, allure sobre et étudiante (veste/chemise violette à badge « S »), ordinateur et dossiers de révision.',
    mechanics: [
      { title: 'Score de maîtrise', detail: 'Suivi précis par compétence du Bac.' },
      { title: 'Simulateur d’objectifs', detail: 'Calcul de moyenne & coefficients Bac.' },
      { title: 'Annales & Sujets EAF/Bac', detail: 'Entraînement chronométré corrigé.' },
      { title: 'Prépa Grand Oral', detail: 'Plan structuré et problématique.' },
    ],
    microCopy: {
      boy: {
        companionName: 'Savi',
        greeting: 'Session concentrée. Savi te donne les 3 points clés du cours.',
        errorHint: 'Vérifie l’hypothèse ou l’intervalle de définition avant de conclure.',
        celebration: 'Compétence consolidée. Ton indice de maîtrise Lycée progresse.',
        revisionReminder: 'Répétition espacée : un chapitre clé est prêt à être réactivé.',
        shortBanner: 'Coach Lycée · Savi structure tes spécialités, tes EAF et ton Bac.',
      },
      girl: {
        companionName: 'Savia',
        greeting: 'Plan de révision prêt. Savia t’accompagne jusqu’au Bac.',
        errorHint: 'Reprends la démonstration étape par étape : vérifie la cohérence de la méthode.',
        celebration: 'Maîtrise confirmée sur cette notion. Continue sur cette régularité.',
        revisionReminder: 'Répétition espacée : une fiche de spécialité est planifiée aujourd’hui.',
        shortBanner: 'Coach Lycée · Savia structure tes spécialités, tes EAF et ton Bac.',
      },
    },
  },
];

export function getTierByGrade(gradeCode: string): SaviaTierSpec {
  const normalized = gradeCode.trim();
  if (normalized === '2nde') return SAVIA_TIERS[3];
  if (normalized === '1re') return SAVIA_TIERS[3];
  const found = SAVIA_TIERS.find((t) => t.gradeCodes.includes(normalized));
  return found || SAVIA_TIERS[2];
}

export function getTierCopy(tier: SaviaTierSpec, gender: CompanionGender): MascotMicroCopy {
  return gender === 'girl' ? tier.microCopy.girl : tier.microCopy.boy;
}
