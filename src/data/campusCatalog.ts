import type {
  CampusCareerPath,
  CampusChapterDetail,
  CampusDashboardWidget,
  CampusExamPaper,
  CampusExamType,
  CampusFormationTrack,
  CampusGradeCode,
  CampusOrientationAxisScore,
  CampusSubjectDef,
} from '../types/savia.ts';

export const CAMPUS_GRADES: Array<{
  code: CampusGradeCode;
  label: string;
  cycle: 'college' | 'lycee';
  examFocus: CampusExamType;
  tagline: string;
}> = [
  { code: '6e', label: 'Sixième (6e)', cycle: 'college', examFocus: 'DNB', tagline: 'Transition méthodique & bases du collège' },
  { code: '5e', label: 'Cinquième (5e)', cycle: 'college', examFocus: 'DNB', tagline: 'Raisonnement scientifique & argumentation' },
  { code: '4e', label: 'Quatrième (4e)', cycle: 'college', examFocus: 'DNB', tagline: 'Modélisation, Pythagore & synthèse historique' },
  { code: '3e', label: 'Troisième (3e)', cycle: 'college', examFocus: 'DNB', tagline: 'Objectif Brevet (DNB) & choix de voie' },
  { code: 'Seconde', label: 'Seconde générale', cycle: 'lycee', examFocus: 'EAF', tagline: 'Méthode lycée & choix des spécialités' },
  { code: 'Première', label: 'Première générale', cycle: 'lycee', examFocus: 'EAF', tagline: 'Épreuves anticipées de Français & 3 spécialités' },
  { code: 'Terminale', label: 'Terminale générale', cycle: 'lycee', examFocus: 'BAC', tagline: 'Baccalauréat, Philosophie & Grand Oral' },
];

export function normalizeCampusGrade(grade?: string | null): CampusGradeCode {
  if (!grade) return '4e';
  if (grade === '2nde') return 'Seconde';
  if (grade === '1re') return 'Première';
  const match = CAMPUS_GRADES.find((g) => g.code === grade);
  return match ? match.code : '4e';
}

export function isCampusGrade(grade?: string | null): boolean {
  if (!grade) return false;
  return (
    grade === '6e' ||
    grade === '5e' ||
    grade === '4e' ||
    grade === '3e' ||
    grade === '2nde' ||
    grade === 'Seconde' ||
    grade === '1re' ||
    grade === 'Première' ||
    grade === 'Terminale'
  );
}

export const DEFAULT_CAMPUS_WIDGETS: CampusDashboardWidget[] = [
  { id: 'overview_kpis', enabled: true, order: 1 },
  { id: 'pinned_subjects', enabled: true, order: 2 },
  { id: 'teacher_homework', enabled: true, order: 3 },
  { id: 'exam_readiness', enabled: true, order: 4 },
  { id: 'orientation_focus', enabled: true, order: 5 },
];

export const CAMPUS_WIDGET_META: Record<
  string,
  { title: string; description: string }
> = {
  overview_kpis: {
    title: 'Indicateurs de progression',
    description: 'Maîtrise globale, volume hebdomadaire et objectif d’examen.',
  },
  pinned_subjects: {
    title: 'Mes matières prioritaires',
    description: 'Accès direct aux cours, fiches et annales épinglées.',
  },
  teacher_homework: {
    title: 'Devoirs & travaux à rendre',
    description: 'Devoirs assignés en classe et tâches guidées de la semaine.',
  },
  exam_readiness: {
    title: 'Préparation Brevet / EAF / Bac',
    description: 'Dernières simulations chronométrées et simulateur d’objectif.',
  },
  orientation_focus: {
    title: 'Feuille de route Orientation',
    description: 'Jalons du trimestre, spécialités et métiers explorés.',
  },
};

export const CAMPUS_SUBJECTS: CampusSubjectDef[] = [
  {
    code: 'francais',
    name: 'Français',
    shortLabel: 'Français',
    category: 'humanites',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde', 'Première'],
    accentHex: '#4338CA',
    description: 'Analyse littéraire, argumentation, grammaire de phrase, commentaire et dissertation.',
    examRelevance: 'DNB (3e) & Épreuves Anticipées de Français (Première)',
  },
  {
    code: 'philosophie',
    name: 'Philosophie',
    shortLabel: 'Philosophie',
    category: 'humanites',
    applicableGrades: ['Terminale'],
    accentHex: '#4338CA',
    description: 'Problématisation conceptuelle, dissertation philosophique et explication de texte.',
    examRelevance: 'Épreuve terminale du Baccalauréat (coeff. 8 en voie générale)',
  },
  {
    code: 'maths',
    name: 'Mathématiques',
    shortLabel: 'Maths',
    category: 'sciences',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde'],
    accentHex: '#0F766E',
    description: 'Algèbre, géométrie euclidienne et vectorielle, fonctions, probabilités et démonstrations.',
    examRelevance: 'Épreuve écrite DNB (3e) & socle scientifique de Seconde',
  },
  {
    code: 'histoire-geo',
    name: 'Histoire-Géographie & EMC',
    shortLabel: 'Hist.-Géo',
    category: 'humanites',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde', 'Première', 'Terminale'],
    accentHex: '#B45309',
    description: 'Repères chronologiques, analyse critique de documents, cartographie et géopolitique.',
    examRelevance: 'DNB (3e) & Contrôle continu / Tronc commun Lycée',
  },
  {
    code: 'svt',
    name: 'Sciences de la Vie et de la Terre',
    shortLabel: 'SVT',
    category: 'sciences',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde'],
    accentHex: '#059669',
    description: 'Biologie cellulaire, génétique, écosystèmes, géodynamique et démarche expérimentale.',
    examRelevance: 'Épreuve de sciences DNB (3e)',
  },
  {
    code: 'physique-chimie',
    name: 'Physique-Chimie',
    shortLabel: 'Phys.-Chimie',
    category: 'sciences',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde'],
    accentHex: '#2563EB',
    description: 'Mécanique, électricité, transformations chimiques, optique et modélisation mathématique.',
    examRelevance: 'Épreuve de sciences DNB (3e)',
  },
  {
    code: 'technologie',
    name: 'Technologie',
    shortLabel: 'Technologie',
    category: 'technologie',
    applicableGrades: ['6e', '5e', '4e', '3e'],
    accentHex: '#475569',
    description: 'Objets techniques, algorithmique appliquée, chaînes d’énergie et modélisation 3D.',
    examRelevance: 'Épreuve de sciences DNB (3e)',
  },
  {
    code: 'snt',
    name: 'Sciences Numériques et Technologie (SNT)',
    shortLabel: 'SNT',
    category: 'technologie',
    applicableGrades: ['Seconde'],
    accentHex: '#0284C7',
    description: 'Web, données structurées, réseaux sociaux, Python, géolocalisation et objets connectés.',
    examRelevance: 'Tronc commun de Seconde — ouverture vers NSI et spécialités scientifiques',
  },
  {
    code: 'ses',
    name: 'Sciences Économiques et Sociales (SES)',
    shortLabel: 'SES',
    category: 'tronc_commun',
    applicableGrades: ['Seconde'],
    accentHex: '#0D9488',
    description: 'Introduction à la microéconomie, socialisation, marché du travail et citoyenneté économique.',
    examRelevance: 'Enseignement commun obligatoire de Seconde',
  },
  {
    code: 'ens-scientifique',
    name: 'Enseignement Scientifique',
    shortLabel: 'Ens. Scient.',
    category: 'sciences',
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#059669',
    description: 'Histoire des sciences, climat, énergie, génétique et modélisation mathématique commune.',
    examRelevance: 'Tronc commun Première & Terminale (contrôle continu Bac)',
  },
  {
    code: 'langues',
    name: 'Langues vivantes (LVA Anglais · LVB Arabe)',
    shortLabel: 'Langues',
    category: 'langues',
    applicableGrades: ['6e', '5e', '4e', '3e', 'Seconde', 'Première', 'Terminale'],
    accentHex: '#4F46E5',
    description: 'Compréhension écrite et orale, expression structurée, axes culturels du Bac et DNB.',
    examRelevance: 'DNB (oral/écrit) & Contrôle continu LVA/LVB Baccalauréat',
  },
  {
    code: 'spe-maths',
    name: 'Spécialité Mathématiques',
    shortLabel: 'Spé Maths',
    category: 'specialite',
    isSpecialty: true,
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#4338CA',
    description: 'Analyse (dérivation, suites, intégrales), géométrie dans l’espace et probabilités conditionnelles.',
    examRelevance: 'Épreuve de spécialité du Baccalauréat (coeff. 16)',
  },
  {
    code: 'spe-pc',
    name: 'Spécialité Physique-Chimie',
    shortLabel: 'Spé Phys.-Chimie',
    category: 'specialite',
    isSpecialty: true,
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#2563EB',
    description: 'Cinétique chimique, acides-bases, mécanique newtonienne, ondes et thermodynamique.',
    examRelevance: 'Épreuve de spécialité du Baccalauréat (coeff. 16) + ECE',
  },
  {
    code: 'spe-svt',
    name: 'Spécialité SVT',
    shortLabel: 'Spé SVT',
    category: 'specialite',
    isSpecialty: true,
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#059669',
    description: 'Expression génétique, temps géologiques, climat du passé, immunologie et neurosciences.',
    examRelevance: 'Épreuve de spécialité du Baccalauréat (coeff. 16) + ECE',
  },
  {
    code: 'spe-hggsp',
    name: 'Spécialité HGGSP',
    shortLabel: 'Spé HGGSP',
    category: 'specialite',
    isSpecialty: true,
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#B45309',
    description: 'Géopolitique, puissance des États, frontières, information, environnement et mémoires.',
    examRelevance: 'Épreuve de spécialité du Baccalauréat (coeff. 16) — dissertation & étude critique',
  },
  {
    code: 'spe-ses',
    name: 'Spécialité SES',
    shortLabel: 'Spé SES',
    category: 'specialite',
    isSpecialty: true,
    applicableGrades: ['Première', 'Terminale'],
    accentHex: '#0D9488',
    description: 'Croissance, commerce international, justice sociale, financement et action publique.',
    examRelevance: 'Épreuve de spécialité du Baccalauréat (coeff. 16) — dissertation / épreuve composée',
  },
];

export const CAMPUS_SPECIALTIES = CAMPUS_SUBJECTS.filter((s) => s.isSpecialty);

export function getSubjectsForCampusGrade(
  gradeCode: CampusGradeCode,
  selectedSpecialties: string[] = ['spe-maths', 'spe-pc', 'spe-ses'],
): {
  commonSubjects: CampusSubjectDef[];
  activeSpecialties: CampusSubjectDef[];
  allAvailableSpecialties: CampusSubjectDef[];
} {
  const normalized = normalizeCampusGrade(gradeCode);
  const forGrade = CAMPUS_SUBJECTS.filter((s) => s.applicableGrades.includes(normalized));
  const commonSubjects = forGrade.filter((s) => !s.isSpecialty);
  const allAvailableSpecialties = forGrade.filter((s) => s.isSpecialty);

  if (normalized !== 'Première' && normalized !== 'Terminale') {
    return { commonSubjects, activeSpecialties: [], allAvailableSpecialties: [] };
  }

  const maxCount = normalized === 'Première' ? 3 : 2;
  const picked = allAvailableSpecialties.filter((s) => selectedSpecialties.includes(s.code));
  const activeSpecialties = (picked.length > 0 ? picked : allAvailableSpecialties).slice(0, maxCount);

  return { commonSubjects, activeSpecialties, allAvailableSpecialties };
}

export const CAMPUS_CHAPTERS: CampusChapterDetail[] = [
  {
    slug: 'campus-4e-maths-pythagore',
    gradeCode: '4e',
    subjectCode: 'maths',
    subjectName: 'Mathématiques',
    title: 'Théorème de Pythagore et démonstration en géométrie',
    periodLabel: 'Trimestre 1 · Chapitre 2',
    durationMinutes: 40,
    summary:
      'Calculer une longueur dans un triangle rectangle et prouver si un triangle est rectangle grâce à la réciproque ou la contraposée.',
    objectives: [
      'Identifier l’hypoténuse comme côté opposé à l’angle droit.',
      'Rédiger rigoureusement l’égalité de Pythagore pour calculer un côté.',
      'Distinguer théorème direct, réciproque et contraposée.',
    ],
    courseSections: [
      {
        heading: '1. Énoncé du théorème direct',
        content:
          'Si un triangle ABC est rectangle en A, alors le carré de la longueur de l’hypoténuse [BC] est égal à la somme des carrés des longueurs des deux côtés de l’angle droit.',
        keyFormulaOrConcept: 'BC² = AB² + AC² (avec angle droit en A)',
      },
      {
        heading: '2. Calculer un côté de l’angle droit',
        content:
          'Lorsque l’hypoténuse est déjà connue, on soustrait le carré du côté connu au carré de l’hypoténuse avant d’extraire la racine carrée positive.',
        keyFormulaOrConcept: 'AB² = BC² - AC² puis AB = √(BC² - AC²)',
      },
      {
        heading: '3. Réciproque et contraposée',
        content:
          'Pour tester si un triangle dont on connaît les trois longueurs est rectangle, on calcule séparément le carré du plus grand côté et la somme des carrés des deux autres côtés. En cas d’égalité, le triangle est rectangle (réciproque). Sinon, il ne l’est pas (contraposée).',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        'Toujours nommer le triangle et préciser en quel sommet il est rectangle avant d’appliquer le théorème.',
        'Ne jamais écrire l’égalité avant d’avoir vérifié séparément les deux membres dans une réciproque.',
        'Donner la valeur exacte (√...) puis la valeur arrondie si demandée.',
      ],
      commonPitfalls: [
        'Confondre l’hypoténuse avec un côté adjacent à l’angle droit.',
        'Oublier de prendre la racine carrée à la dernière étape (laisser BC² = 100 au lieu de BC = 10).',
      ],
      flashcards: [
        {
          front: 'Quel est le plus grand côté d’un triangle rectangle ?',
          back: 'L’hypoténuse, située en face de l’angle droit.',
        },
        {
          front: 'Comment rédiger la vérification avec la réciproque ?',
          back: 'Calculer séparément « D’une part BC² = ... » et « D’autre part AB² + AC² = ... », puis comparer.',
        },
      ],
    },
    correctedExercises: [
      {
        id: 'ex-4e-pyth-1',
        title: 'Calcul d’hypoténuse sur terrain de sport',
        difficulty: 'fondamental',
        prompt:
          'Un terrain rectangulaire mesure 24 m de long et 10 m de large. Quelle est la longueur de sa diagonale en mètres ?',
        competencyCode: '4E-MATH-PYTH-1',
        competencyTitle: 'Calculer une longueur avec le théorème de Pythagore',
        options: ['26 m', '34 m', '28 m', '22 m'],
        expectedAnswer: '26 m',
        hints: [
          'La diagonale partage le rectangle en deux triangles rectangles dont elle est l’hypoténuse.',
          'Calcule 24² + 10² puis prends la racine carrée.',
        ],
        detailedSteps: [
          'Le rectangle forme un triangle rectangle de côtés de l’angle droit 24 m et 10 m.',
          'D’après le théorème de Pythagore : d² = 24² + 10² = 576 + 100 = 676.',
          'Donc d = √676 = 26 m.',
        ],
      },
      {
        id: 'ex-4e-pyth-2',
        title: 'Vérifier un angle droit (équerre de charpentier)',
        difficulty: 'standard',
        prompt:
          'Un triangle DEF a pour longueurs DE = 9 cm, EF = 12 cm et DF = 15 cm. Est-il rectangle ?',
        competencyCode: '4E-MATH-PYTH-2',
        competencyTitle: 'Appliquer la réciproque de Pythagore',
        options: [
          'Oui, rectangle en E',
          'Oui, rectangle en D',
          'Non, il n’est pas rectangle',
          'Impossible à déterminer',
        ],
        expectedAnswer: 'Oui, rectangle en E',
        hints: [
          'Le plus grand côté est [DF] = 15 cm.',
          'Compare 15² avec 9² + 12².',
        ],
        detailedSteps: [
          'D’une part, DF² = 15² = 225.',
          'D’autre part, DE² + EF² = 9² + 12² = 81 + 144 = 225.',
          'On constate que DF² = DE² + EF². D’après la réciproque de Pythagore, DEF est rectangle en E.',
        ],
      },
    ],
    quiz: [
      {
        id: 'q-pyth-1',
        question: 'Dans MNP rectangle en N, quelle égalité est exacte ?',
        options: ['MP² = MN² + NP²', 'MN² = MP² + NP²', 'NP² = MN² + MP²', 'MP = MN + NP'],
        correctIndex: 0,
        explanation: 'L’angle droit est en N, donc l’hypoténuse est [MP].',
      },
      {
        id: 'q-pyth-2',
        question: 'Si AB² = 64 - 36, combien vaut AB ?',
        options: ['√28 cm (≈ 5,3 cm)', '28 cm', '10 cm', '2 cm'],
        correctIndex: 0,
        explanation: '64 - 36 = 28, donc AB = √28.',
      },
    ],
    guidedHomework: {
      title: 'Devoir maison guidé : Hauteur d’une échelle contre un mur',
      estimatedMinutes: 35,
      instructions:
        'Une échelle de 5 m est posée au sol à 1,4 m du pied d’un mur vertical. Rédige une démonstration complète en 3 paragraphes (modélisation géométrique, calcul de la hauteur atteinte, vérification de sécurité).',
      evaluationCriteria: [
        'Schéma codé mentionnant le triangle rectangle au pied du mur.',
        'Calcul juste : h = √(5² - 1,4²) = √23,04 = 4,8 m.',
        'Phrase de conclusion avec unité correcte.',
      ],
    },
    evaluationTest: {
      title: 'Évaluation bilan — Pythagore & démonstration',
      passingScore: 70,
      durationMinutes: 15,
      questions: [
        {
          id: 'ev-pyth-1',
          question: 'Dans ABC rectangle en A avec AB = 6 cm et AC = 8 cm, BC vaut :',
          options: ['10 cm', '14 cm', '48 cm', '7 cm'],
          correctIndex: 0,
          explanation: 'BC² = 36 + 64 = 100 donc BC = 10 cm.',
        },
        {
          id: 'ev-pyth-2',
          question: 'Un triangle de côtés 5 cm, 7 cm et 9 cm est-il rectangle ?',
          options: [
            'Non, car 81 ≠ 25 + 49',
            'Oui, car 9 = 5 + 4',
            'Oui, car 9² = 7² + 5²',
            'On ne peut pas conclure',
          ],
          correctIndex: 0,
          explanation: '9² = 81 et 5² + 7² = 74. Par contraposée, il n’est pas rectangle.',
        },
      ],
    },
    pastPapers: [
      {
        id: 'ann-dnb-pyth-2024',
        year: '2024',
        sessionLabel: 'Référentiel format DNB · Série générale',
        title: 'Problème de géométrie plane (triangle rectangle & trigonométrie préparatoire)',
        examType: 'DNB',
        sourceType: 'official_reference',
        sourceNote: 'Adapté de l’architecture officielle DNB — géométrie en contexte réel.',
        durationMinutes: 25,
        keyTopics: ['Calcul d’hypoténuse', 'Vérification d’orthogonalité', 'Arrondi au dixième'],
        methodOutline: [
          'Extraire les mesures utiles de la figure fournie.',
          'Justifier l’usage du théorème ou de sa réciproque.',
          'Rédiger une conclusion répondant exactement à la question concrète.',
        ],
      },
    ],
    examTips: [
      'Au Brevet, les points de rédaction comptent autant que le résultat numérique.',
      'Encadre toujours la phrase citant « D’après le théorème de Pythagore » ou « D’après la réciproque ».',
    ],
  },
  {
    slug: 'campus-3e-francais-argumentation',
    gradeCode: '3e',
    subjectCode: 'francais',
    subjectName: 'Français',
    title: 'Texte argumentatif, figures de style et rédaction du Brevet',
    periodLabel: 'Trimestre 2 · Objectif DNB',
    durationMinutes: 45,
    summary:
      'Maîtriser les registres littéraires, analyser une prise de position et structurer un sujet de réflexion au DNB.',
    objectives: [
      'Distinguer thèse défendue, arguments et exemples précis.',
      'Identifier l’ironie, la métaphore, l’antithèse et la question rhétorique.',
      'Rédiger un paragraphe argumentatif complet avec connecteurs logiques.',
    ],
    courseSections: [
      {
        heading: '1. Architecture d’un texte argumentatif',
        content:
          'Tout discours argumentatif repose sur une thèse (l’idée défendue), soutenue par des arguments (raisons abstraites) eux-mêmes illustrés par des exemples concrets (faits historiques, œuvres littéraires, expériences).',
      },
      {
        heading: '2. Convaincre ou persuader',
        content:
          'Convaincre fait appel à la raison et au raisonnement logique ; persuader mobilise les émotions, les valeurs morales et les procédés rhétoriques.',
      },
      {
        heading: '3. Méthode du sujet de réflexion au DNB',
        content:
          'Introduction (amorce, problématique, annonce du plan) → 2 ou 3 paragraphes organisés (connecteur + idée directrice + exemple développé + transition) → Conclusion (bilan + ouverture).',
        keyFormulaOrConcept: 'Connecteur + Argument + Exemple analysé = 1 paragraphe efficace',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        'Toujours citer le texte entre guillemets lors des questions de compréhension.',
        'Varier les connecteurs : de plus, en revanche, certes… mais, par conséquent.',
        'Relire la syntaxe des propositions subordonnées et l’accord des participes passés.',
      ],
      commonPitfalls: [
        'Donner un exemple sans expliquer comment il prouve l’argument.',
        'Confondre antithèse (deux contraires proches) et oxymore (deux contraires accolés).',
      ],
      flashcards: [
        {
          front: 'Différence entre convaincre et persuader ?',
          back: 'Convaincre s’adresse à l’intelligence logique ; persuader s’adresse à la sensibilité et aux émotions.',
        },
        {
          front: 'Qu’est-ce qu’une question rhétorique ?',
          back: 'Une fausse question dont la réponse est évidente, destinée à impliquer le lecteur.',
        },
      ],
    },
    correctedExercises: [
      {
        id: 'ex-3e-fr-1',
        title: 'Identifier un procédé rhétorique',
        difficulty: 'standard',
        prompt:
          'Dans la phrase « Faut-il détruire ce que nos ancêtres ont mis des siècles à bâtir ? », quel procédé est utilisé ?',
        competencyCode: '3E-FR-ARG-1',
        competencyTitle: 'Analyser un procédé d’argumentation',
        options: ['Une question rhétorique', 'Un oxymore', 'Une périphrase', 'Une hyperbole pure'],
        expectedAnswer: 'Une question rhétorique',
        hints: ['L’auteur n’attend pas vraiment que tu répondes oui ou non.'],
        detailedSteps: [
          'La forme interrogative oriente immédiatement vers la réponse « non ».',
          'Il s’agit d’une question rhétorique associée à une antithèse (« détruire » / « bâtir »).',
        ],
      },
    ],
    quiz: [
      {
        id: 'q-3e-fr-1',
        question: 'Quel connecteur marque une concession avant une nuance ?',
        options: ['Certes… néanmoins', 'Premièrement', 'En conclusion', 'Par exemple'],
        correctIndex: 0,
        explanation: '« Certes » concède un point à l’adversaire avant d’introduire sa propre thèse avec « néanmoins ».',
      },
    ],
    guidedHomework: {
      title: 'Rédaction guidée : « La littérature aide-t-elle à comprendre le monde ? »',
      estimatedMinutes: 45,
      instructions:
        'Construis le plan détaillé (introduction rédigée + 2 axes avec 2 arguments et 2 exemples littéraires précis) sans utiliser d’assistant qui rédige à ta place.',
      evaluationCriteria: [
        'Problématique formulée sous forme de question claire.',
        'Au moins deux références littéraires étudiées en 4e/3e.',
        'Correction orthographique et connecteurs logiques soignés.',
      ],
    },
    evaluationTest: {
      title: 'Évaluation DNB — Analyse & Argumentation',
      passingScore: 70,
      durationMinutes: 20,
      questions: [
        {
          id: 'ev-3e-fr-1',
          question: 'Dans « une obscure clarté », quelle figure relève-t-on ?',
          options: ['Un oxymore', 'Une anaphore', 'Une litote', 'Une gradation'],
          correctIndex: 0,
          explanation: 'Deux termes de sens opposé (« obscure » et « clarté ») sont réunis dans un même groupe nominal.',
        },
      ],
    },
    pastPapers: [
      {
        id: 'ann-dnb-fr-2024',
        year: '2024',
        sessionLabel: 'Référentiel format DNB · Compréhension & Réécriture',
        title: 'Sujet type Brevet : Dénoncer l’injustice par le texte littéraire',
        examType: 'DNB',
        sourceType: 'official_reference',
        sourceNote: 'Calibré selon les barèmes DNB (questions /50 pts + rédaction /40 pts).',
        durationMinutes: 90,
        keyTopics: ['Compréhension littéraire', 'Réécriture grammaticale', 'Sujet de réflexion'],
        methodOutline: [
          'Lire les questions avant le second passage du texte.',
          'Justifier chaque réponse de grammaire par la nature et la fonction.',
          'Garder 15 minutes de relecture orthographique finale.',
        ],
      },
    ],
    examTips: [
      'À l’épreuve de Français du DNB, cite toujours la ligne ou l’expression précise du texte.',
    ],
  },
  {
    slug: 'campus-1re-eaf-commentaire',
    gradeCode: 'Première',
    subjectCode: 'francais',
    subjectName: 'Français (EAF)',
    title: 'Commentaire composé & Dissertation — Préparation EAF',
    periodLabel: 'Trimestre 2 · Épreuves Anticipées',
    durationMinutes: 55,
    summary:
      'Construire une lecture analytique problématisée (commentaire) ou discuter une œuvre au programme (dissertation) selon les attendus du Bac.',
    objectives: [
      'Formuler une problématique littéraire qui articule sens du texte et écriture.',
      'Organiser 2 ou 3 grands axes progressifs sans paraphraser le texte.',
      'Préparer l’entretien et l’explication linéaire de l’oral EAF.',
    ],
    courseSections: [
      {
        heading: '1. Éviter la paraphrase grâce au trio « Citation → Procédé → Effet »',
        content:
          'Chaque remarque d’analyse doit partir d’un relevé exact entre guillemets, nommer l’outil grammatical ou stylistique, puis interpréter l’effet produit sur le lecteur.',
        keyFormulaOrConcept: 'Relevé exact + Outil technique + Interprétation du sens',
      },
      {
        heading: '2. Progression des axes du commentaire',
        content:
          'Ne séparez jamais « le fond » et « la forme ». Chaque axe doit explorer une dimension du sens en s’appuyant sur des procédés formels variés.',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        'Introduction en 4 temps : présentation, mouvement du texte, problématique, annonce des axes.',
        'Transition obligatoire entre les grandes parties.',
        'Citer avec précision les vers ou lignes étudiés.',
      ],
      commonPitfalls: [
        'Raconter le texte ligne par ligne au lieu de suivre un plan thématique.',
        'Oublier de justifier le choix d’une figure de style par son effet de sens.',
      ],
      flashcards: [
        {
          front: 'Quelle est la règle d’or de l’analyse stylistique ?',
          back: 'Un procédé sans interprétation est inutile ; une idée sans citation est gratuite.',
        },
        {
          front: 'Combien de minutes dure le passage à l’oral EAF ?',
          back: '30 min de préparation suivies de 20 min d’épreuve (12 min lecture + explication + grammaire, 8 min entretien sur l’œuvre choisie).',
        },
      ],
    },
    correctedExercises: [
      {
        id: 'ex-1re-eaf-1',
        title: 'Transformer une paraphrase en analyse stylistique',
        difficulty: 'standard',
        prompt:
          'Quelle formulation répond aux critères d’un commentaire de niveau Première pour le vers « Je vis, je meurs ; je me brûle et me noie » (Louise Labé) ?',
        competencyCode: '1RE-EAF-COM-1',
        competencyTitle: 'Analyser procédés et effets dans un commentaire',
        options: [
          'L’emploi des deux antithèses « vis / meurs » et « brûle / noie » traduit le déchirement paradoxal de la passion amoureuse.',
          'La poétesse dit qu’elle vit et qu’elle meurt parce qu’elle est amoureuse.',
          'Il y a quatre verbes conjugués au présent dans ce vers.',
          'Ce vers est très triste et montre de grands sentiments.',
        ],
        expectedAnswer:
          'L’emploi des deux antithèses « vis / meurs » et « brûle / noie » traduit le déchirement paradoxal de la passion amoureuse.',
        hints: ['Cherche la réponse qui combine relevé, procédé nommé et interprétation.'],
        detailedSteps: [
          'La première proposition cite précisément les termes, identifie les antithèses et explique l’effet psychologique produit.',
        ],
      },
    ],
    quiz: [
      {
        id: 'q-1re-eaf-1',
        question: 'Dans l’introduction du commentaire, quel élément vient juste avant l’annonce du plan ?',
        options: ['La problématique', 'L’ouverture vers un autre siècle', 'Le bilan des figures', 'La biographie complète'],
        correctIndex: 0,
        explanation: 'L’annonce des axes répond directement à la problématique qui vient d’être posée.',
      },
    ],
    guidedHomework: {
      title: 'Plan détaillé d’explication linéaire & question de grammaire',
      estimatedMinutes: 50,
      instructions:
        'Choisis un extrait de 18 à 22 lignes d’une œuvre au programme, délimite ses 3 mouvements et rédige l’introduction + l’analyse complète du 1er mouvement.',
      evaluationCriteria: [
        'Découpage cohérent en mouvements.',
        'Analyse grammaticale rigoureuse (subordonnée / interrogation / négation).',
      ],
    },
    evaluationTest: {
      title: 'Évaluation EAF — Méthode de l’écrit et de l’oral',
      passingScore: 75,
      durationMinutes: 20,
      questions: [
        {
          id: 'ev-eaf-1',
          question: 'Dans une dissertation sur œuvre, que doivent faire les exemples ?',
          options: [
            'Être tirés prioritairement de l’œuvre étudiée et du parcours associé',
            'Provenir uniquement de films récents',
            'Remplacer la problématique',
            'Être listés sans analyse',
          ],
          correctIndex: 0,
          explanation: 'La dissertation de Première évalue votre connaissance précise de l’œuvre intégrale et de son parcours.',
        },
      ],
    },
    pastPapers: [
      {
        id: 'ann-eaf-2024',
        year: '2024',
        sessionLabel: 'Référentiel format EAF · Voie générale',
        title: 'Commentaire littéraire & Dissertation sur la poésie moderne',
        examType: 'EAF',
        sourceType: 'official_reference',
        sourceNote: 'Barème indicatif Baccalauréat : 4h d’épreuve écrite anticipée sur 20 points.',
        durationMinutes: 240,
        keyTopics: ['Commentaire de texte', 'Dissertation sur œuvre', 'Problématisation'],
        methodOutline: [
          'Consacrer 45 min au brouillon et au repérage des procédés.',
          'Équilibrer le volume des 2 ou 3 axes.',
          'Soigner les transitions et la langue.',
        ],
      },
    ],
    examTips: [
      'À l’oral de Première, soigne la lecture expressive initiale (/2 pts) : articulation, rythme et ponctuation.',
    ],
  },
  {
    slug: 'campus-term-philo-liberte',
    gradeCode: 'Terminale',
    subjectCode: 'philosophie',
    subjectName: 'Philosophie',
    title: 'La liberté, le devoir et l’art de problématiser au Bac',
    periodLabel: 'Trimestre 2 · Terminale Générale',
    durationMinutes: 55,
    summary:
      'Construire une dissertation philosophique dialectique autour de la tension entre déterminisme, libre arbitre et responsabilité morale.',
    objectives: [
      'Définir conceptuellement les termes du sujet et dégager un paradoxe.',
      'Mobiliser des repères conceptuels (absolu/relatif, légal/légitime) et des auteurs.',
      'Organiser une progression dialectique en 3 parties dépassant l’opposition « oui/non ».',
    ],
    courseSections: [
      {
        heading: '1. Problématiser : pourquoi la question mérite-t-elle d’être posée ?',
        content:
          'Une problématique naît toujours d’une contradiction apparente : si nous nous sentons libres de choisir, nos désirs et notre histoire sociale ne nous déterminent-ils pas à notre insu ?',
        keyFormulaOrConcept: 'Spinoza vs Descartes · Liberté comme libre arbitre vs conscience de la nécessité',
      },
      {
        heading: '2. Architecture dialectique d’une dissertation',
        content:
          'I. Examen de la thèse spontanée et de sa pertinence — II. Limites et objection philosophique majeure — III. Dépassement conceptuel qui redéfinit les termes du problème.',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        'Définir tous les mots du sujet dès l’introduction.',
        'Ne jamais réciter un auteur hors contexte : utiliser une thèse précise comme argument.',
        'Rédiger des transitions qui montrent pourquoi la partie I ne suffit pas.',
      ],
      commonPitfalls: [
        'Faire un catalogue d’auteurs sans lien avec la question posée.',
        'Traiter la partie I = Oui, partie II = Non, partie III = Peut-être.',
      ],
      flashcards: [
        {
          front: 'Que signifie « obéir à la loi qu’on s’est prescrite est liberté » (Rousseau) ?',
          back: 'La vraie liberté politique n’est pas l’impulsion individuelle, mais l’autonomie collective via la loi consentie.',
        },
        {
          front: 'Quelle distinction pose Kant entre légalité et moralité ?',
          back: 'La légalité est conformité extérieure à la règle ; la moralité agit par pur respect du devoir.',
        },
      ],
    },
    correctedExercises: [
      {
        id: 'ex-term-philo-1',
        title: 'Problématiser le sujet « Sommes-nous libres de nos choix ? »',
        difficulty: 'approfondi',
        prompt:
          'Quelle problématique formule le plus rigoureusement la tension philosophique du sujet ?',
        competencyCode: 'TERM-PHILO-PROB-1',
        competencyTitle: 'Formuler une problématique philosophique',
        options: [
          'Si le sentiment immédiat du libre arbitre nous convainc de notre indépendance, nos choix ne résultent-ils pas de causes psychologiques et sociales que nous ignorons — ou la liberté consiste-t-elle justement à connaître et maîtriser ces déterminations ?',
          'Les humains sont-ils libres ou pas ? Nous verrons que parfois oui et parfois non.',
          'Selon Descartes on est libre mais selon Spinoza on ne l’est pas.',
          'La liberté est définie dans le dictionnaire comme le fait de pouvoir faire ce que l’on veut.',
        ],
        expectedAnswer:
          'Si le sentiment immédiat du libre arbitre nous convainc de notre indépendance, nos choix ne résultent-ils pas de causes psychologiques et sociales que nous ignorons — ou la liberté consiste-t-elle justement à connaître et maîtriser ces déterminations ?',
        hints: ['Évite les citations de dictionnaire et les plans binaires oui/non.'],
        detailedSteps: [
          'La première proposition expose le paradoxe (sentiment intime vs déterminismes cachés) et ouvre un dépassement conceptuel.',
        ],
      },
    ],
    quiz: [
      {
        id: 'q-term-philo-1',
        question: 'Selon Spinoza, pourquoi les hommes se croient-ils libres ?',
        options: [
          'Ils ont conscience de leurs désirs mais ignorent les causes qui les déterminent',
          'Ils possèdent une volonté infinie indépendante du corps',
          'L’État leur garantit toujours une liberté absolue',
          'Ils n’ont aucune passion',
        ],
        correctIndex: 0,
        explanation: 'Dans l’Éthique, Spinoza montre que l’illusion du libre arbitre vient de l’ignorance des causes.',
      },
    ],
    guidedHomework: {
      title: 'Introduction complète & plan progressif (Sujet : « La technique libère-t-elle l’homme ? »)',
      estimatedMinutes: 50,
      instructions:
        'Rédige une introduction intégrale (amorce concrète, analyse conceptuelle des termes, paradoxe/problématique, annonce des 3 moments) puis les titres argumentés de tes 3 parties.',
      evaluationCriteria: [
        'Analyse fine de « technique » et « libérer ».',
        'Présence d’une tension conceptuelle authentique.',
      ],
    },
    evaluationTest: {
      title: 'Évaluation Bac — Repères & Problématisation',
      passingScore: 70,
      durationMinutes: 20,
      questions: [
        {
          id: 'ev-philo-1',
          question: 'Quel couple de repères oppose ce qui résulte d’une cause inévitable à ce qui aurait pu être autrement ?',
          options: ['Nécessaire / Contingent', 'En droit / En fait', 'Absolu / Relatif', 'Origine / Fondement'],
          correctIndex: 0,
          explanation: 'Le nécessaire ne peut pas ne pas être ; le contingent peut être ou ne pas être.',
        },
      ],
    },
    pastPapers: [
      {
        id: 'ann-bac-philo-2024',
        year: '2024',
        sessionLabel: 'Référentiel format Baccalauréat · Philosophie',
        title: 'Sujet 1 : « La science peut-elle satisfaire notre besoin de vérité ? »',
        examType: 'BAC',
        sourceType: 'official_reference',
        sourceNote: 'Format officiel Bac Général (4h, coefficient 8).',
        durationMinutes: 240,
        keyTopics: ['Vérité & démonstration', 'Limites du scientisme', 'Sens existentiel'],
        methodOutline: [
          '1h de lecture des 3 sujets et construction détaillée du plan au brouillon.',
          '2h30 de rédaction structurée.',
          '30 min de relecture attentive.',
        ],
      },
    ],
    examTips: [
      'Au Bac de Philo, 3 parties bien articulées avec transitions valent toujours mieux qu’une récitation de cours.',
    ],
  },
  {
    slug: 'campus-term-spe-maths-derivation',
    gradeCode: 'Terminale',
    subjectCode: 'spe-maths',
    subjectName: 'Spécialité Mathématiques',
    title: 'Dérivation, convexité, suites & exponentielle — Objectif Bac',
    periodLabel: 'Trimestre 2 · Spécialité Terminale',
    durationMinutes: 60,
    summary:
      'Maîtriser les dérivées de fonctions composées, la convexité, le théorème des valeurs intermédiaires et la convergence de suites.',
    objectives: [
      'Calculer la dérivée de f(u(x)) et étudier ses variations.',
      'Déterminer convexité et points d’inflexion via f’’(x).',
      'Rédiger rigoureusement une récurrence et appliquer le TVI.',
    ],
    courseSections: [
      {
        heading: '1. Dérivation composée et fonction exponentielle',
        content:
          'Si u est dérivable sur I, alors e^u est dérivable sur I et (e^u)’ = u’·e^u. Comme e^u > 0 pour tout réel, le signe de la dérivée dépend uniquement du signe de u’(x).',
        keyFormulaOrConcept: '(f(u))’ = u’ · f’(u) et (e^u)’ = u’ · e^u',
      },
      {
        heading: '2. Convexité et point d’inflexion',
        content:
          'Une fonction deux fois dérivable est convexe sur un intervalle I si et seulement si f’’(x) ≥ 0 sur I. Un point d’inflexion apparaît là où f’’ s’annule en changeant de signe.',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        'TVI strict : vérifier 3 hypothèses (continuité, stricte monotonie, encadrement de k entre f(a) et f(b)).',
        'Récurrence : Initialisation + Hérédité (bien fixer un entier n quelconque) + Conclusion.',
      ],
      commonPitfalls: [
        'Oublier la dérivée interne u’(x) lors de la dérivation de e^(2x+1) ou √u.',
        'Confondre dérivée première (variations) et dérivée seconde (convexité).',
      ],
      flashcards: [
        {
          front: 'Que permet de prouver le signe de f’’(x) ?',
          back: 'La convexité (f’’ ≥ 0) ou la concavité (f’’ ≤ 0) de la courbe, et les positions par rapport aux tangentes.',
        },
        {
          front: 'Comment s’énonce la dérivée de ln(u) avec u > 0 ?',
          back: '(ln(u))’ = u’ / u.',
        },
      ],
    },
    correctedExercises: [
      {
        id: 'ex-term-maths-1',
        title: 'Dérivation composée & extremum',
        difficulty: 'standard',
        prompt: 'Soit f(x) = (2x - 3)·e^(-x) sur ℝ. Quelle est l’expression exacte de f’(x) ?',
        competencyCode: 'TERM-MATH-DER-1',
        competencyTitle: 'Dériver un produit avec exponentielle composée',
        options: ['(5 - 2x)·e^(-x)', '(2x - 1)·e^(-x)', '2·e^(-x)', '(2 - 2x)·e^(-x)'],
        expectedAnswer: '(5 - 2x)·e^(-x)',
        hints: ['Applique (uv)’ = u’v + uv’ avec u(x) = 2x-3 et v(x) = e^(-x), donc v’(x) = -e^(-x).'],
        detailedSteps: [
          'u’(x) = 2 et v’(x) = -e^(-x).',
          'f’(x) = 2·e^(-x) + (2x - 3)(-e^(-x)) = (2 - 2x + 3)·e^(-x) = (5 - 2x)·e^(-x).',
        ],
      },
    ],
    quiz: [
      {
        id: 'q-term-maths-1',
        question: 'Si f’’(x) change de signe en x = 2, la courbe de f admet en x = 2 :',
        options: ['Un point d’inflexion', 'Un minimum absolu', 'Une asymptote verticale', 'Une discontinuité'],
        correctIndex: 0,
        explanation: 'Un changement de convexité (signe de f’’) caractérise un point d’inflexion.',
      },
    ],
    guidedHomework: {
      title: 'Problème type Bac : Suite récurrente et modélisation exponentielle',
      estimatedMinutes: 60,
      instructions:
        'Résous la partie A (étude de f(x) = x - ln(x²+1)) puis démontre par récurrence la monotonie de u_{n+1} = f(u_n). Utilise SAVIA IA uniquement pour vérifier ta démarche.',
      evaluationCriteria: [
        'Tableau de variations justifié par le signe exact de f’(x).',
        'Rédaction complète des 3 étapes de récurrence.',
      ],
    },
    evaluationTest: {
      title: 'Évaluation Spécialité Maths — Analyse',
      passingScore: 70,
      durationMinutes: 25,
      questions: [
        {
          id: 'ev-tmath-1',
          question: 'Quelle est la limite de x·e^(-x) quand x tend vers +∞ ?',
          options: ['0', '+∞', '1', '-∞'],
          correctIndex: 0,
          explanation: 'Par croissances comparées, l’exponentielle l’emporte sur la puissance de x.',
        },
      ],
    },
    pastPapers: [
      {
        id: 'ann-bac-maths-2024',
        year: '2024',
        sessionLabel: 'Référentiel format Baccalauréat · Spécialité Maths',
        title: 'Exercice complet d’analyse & suites convergentes (7 pts)',
        examType: 'BAC',
        sourceType: 'official_reference',
        sourceNote: 'Calibré sur la structure des sujets Bac de Spécialité Mathématiques (coeff. 16).',
        durationMinutes: 75,
        keyTopics: ['Dérivation & convexité', 'TVI', 'Suites arithmético-géométriques'],
        methodOutline: [
          'Factoriser e^(-x) systématiquement avant d’étudier le signe.',
          'Citer le théorème de convergence monotone si la suite est croissante et majorée.',
        ],
      },
    ],
    examTips: [
      'Au Bac Spé Maths, annonce toujours l’intervalle sur lequel une fonction est dérivable avant de dériver.',
    ],
  },
];

export function getCampusChapterForSubject(
  gradeCode: CampusGradeCode,
  subjectCode: string,
): CampusChapterDetail {
  const normalized = normalizeCampusGrade(gradeCode);
  const exact = CAMPUS_CHAPTERS.find(
    (c) => c.gradeCode === normalized && c.subjectCode === subjectCode,
  );
  if (exact) return exact;

  const sameSubject = CAMPUS_CHAPTERS.find((c) => c.subjectCode === subjectCode);
  const subjectDef = CAMPUS_SUBJECTS.find((s) => s.code === subjectCode) || CAMPUS_SUBJECTS[0];
  const examType: CampusExamType =
    normalized === 'Terminale' ? 'BAC' : normalized === 'Première' ? 'EAF' : 'DNB';

  if (sameSubject) {
    return {
      ...sameSubject,
      slug: `campus-${normalized.toLowerCase()}-${subjectCode}`,
      gradeCode: normalized,
      periodLabel: `Programme ${normalized} · Séquence structurée`,
    };
  }

  // Build rich subject-accurate structured workspace for any subject/grade combination
  return {
    slug: `campus-${normalized.toLowerCase()}-${subjectCode}`,
    gradeCode: normalized,
    subjectCode: subjectDef.code,
    subjectName: subjectDef.name,
    title: `${subjectDef.name} (${normalized}) — Méthode, concepts clés & entraînement`,
    periodLabel: `Programme ${normalized} · Séquence principale`,
    durationMinutes: 40,
    summary: subjectDef.description,
    objectives: [
      `Maîtriser les notions fondamentales de ${subjectDef.name} en classe de ${normalized}.`,
      'Structurer les réponses avec le vocabulaire disciplinaire exact.',
      `Préparer les attendus d’évaluation (${subjectDef.examRelevance || examType}).`,
    ],
    courseSections: [
      {
        heading: `1. Socle conceptuel en ${subjectDef.name} (${normalized})`,
        content: `${subjectDef.description} En ${normalized}, l’accent est mis sur la justification rigoureuse : chaque affirmation doit s’appuyer sur une observation, un document, une loi scientifique ou un raisonnement structuré.`,
        keyFormulaOrConcept: 'Observation / Donnée → Loi ou Principe → Conclusion justifiée',
      },
      {
        heading: '2. Démarche d’analyse attendue en devoir',
        content:
          'Commencez toujours par identifier l’objet d’étude, formulez l’hypothèse ou l’axe de lecture, puis rédigez une synthèse claire reliant les résultats obtenus à la question posée.',
      },
    ],
    revisionSheet: {
      essentialPoints: [
        `Maîtriser les définitions clés du programme de ${subjectDef.name} (${normalized}).`,
        'Vérifier les unités, repères chronologiques ou sources documentaires dans chaque copie.',
        'Structurer les réponses longues en 3 temps : idée, preuve, conclusion.',
      ],
      commonPitfalls: [
        'Répondre par une affirmation générale sans mobiliser d’exemple ou de donnée chiffrée.',
        'Négliger la relecture des consignes (verbes d’action : expliquer, comparer, justifier).',
      ],
      flashcards: [
        {
          front: `Quel est l’objectif méthodologique clé en ${subjectDef.shortLabel} (${normalized}) ?`,
          back: 'Justifier chaque réponse par un fait, un calcul ou une citation précise.',
        },
        {
          front: 'Comment gérer un sujet documentaire complexe ?',
          back: 'Lire la consigne d’abord, surligner les informations utiles par thème, puis croiser les documents.',
        },
      ],
    },
    correctedExercises: [
      {
        id: `ex-${normalized}-${subjectCode}-1`,
        title: `Application guidée — ${subjectDef.shortLabel} (${normalized})`,
        difficulty: 'standard',
        prompt: `Dans un devoir de ${subjectDef.name} en ${normalized}, quelle démarche garantit la rigueur de la réponse ?`,
        competencyCode: `${normalized.toUpperCase()}-${subjectCode.toUpperCase()}-METH1`,
        competencyTitle: `Méthodologie et justification en ${subjectDef.shortLabel}`,
        options: [
          'Identifier les données clés, appliquer la règle ou notion exacte, puis conclure avec précision',
          'Donner directement le résultat final sans étape intermédiaire',
          'Recopier l’énoncé mot pour mot sans analyse',
          'Citer un exemple sans rapport avec la question posée',
        ],
        expectedAnswer:
          'Identifier les données clés, appliquer la règle ou notion exacte, puis conclure avec précision',
        hints: ['Pense aux attentes des barèmes officiels : démarche + justification.'],
        detailedSteps: [
          '1. Extraire les informations de l’énoncé.',
          '2. Mobiliser la notion ou formule pertinente du programme.',
          '3. Rédiger une phrase de conclusion répondant à la consigne.',
        ],
      },
    ],
    quiz: [
      {
        id: `q-${normalized}-${subjectCode}-1`,
        question: `En ${subjectDef.name} (${normalized}), que signifie le verbe de consigne « justifier » ?`,
        options: [
          'Prouver une affirmation par un calcul, une règle ou un relevé précis',
          'Donner son avis personnel sans preuve',
          'Résumer le chapitre entier',
          'Répondre uniquement par oui ou non',
        ],
        correctIndex: 0,
        explanation: 'Justifier exige toujours d’appuyer sa réponse sur un élément objectif vérifiable.',
      },
    ],
    guidedHomework: {
      title: `Devoir d’entraînement structuré — ${subjectDef.shortLabel} (${normalized})`,
      estimatedMinutes: 35,
      instructions: `Rédige une fiche d’analyse personnelle sur le chapitre en cours de ${subjectDef.name}, incluant 3 définitions clés, 1 schéma ou chronologie, et la résolution détaillée d’un exercice.`,
      evaluationCriteria: [
        'Clarté de la structuration et exactitude du lexique disciplinaire.',
        'Présence d’une démarche vérifiée étape par étape.',
      ],
    },
    evaluationTest: {
      title: `Évaluation diagnostique — ${subjectDef.shortLabel} (${normalized})`,
      passingScore: 70,
      durationMinutes: 15,
      questions: [
        {
          id: `ev-${normalized}-${subjectCode}-1`,
          question: `Quelle étape est indispensable avant de rendre une copie de ${subjectDef.shortLabel} ?`,
          options: [
            'Relire chaque réponse pour vérifier la cohérence, les unités ou la langue',
            'Barrer le brouillon sans vérifier ses calculs',
            'Sauter les questions de synthèse',
            'Rendre la copie avant la fin sans relecture',
          ],
          correctIndex: 0,
          explanation: 'Une relecture méthodique permet d’éviter les erreurs d’inattention coûteuses aux examens.',
        },
      ],
    },
    pastPapers: [
      {
        id: `ann-${normalized}-${subjectCode}`,
        year: '2024',
        sessionLabel: `Format ${examType} · Entraînement ciblé`,
        title: `Sujet d’entraînement ${subjectDef.shortLabel} — Niveau ${normalized}`,
        examType,
        sourceType: 'savia_original',
        sourceNote: `Sujet original SAVIA Campus aligné sur les attendus de ${normalized} (non officiel).`,
        durationMinutes: 45,
        keyTopics: ['Compréhension & analyse', 'Raisonnement justifié', 'Synthèse'],
        methodOutline: [
          'Analyser tous les documents / données pendant 8 minutes.',
          'Construire un plan clair au brouillon.',
          'Rédiger proprement en vérifiant chaque terme clé.',
        ],
      },
    ],
    examTips: [
      subjectDef.examRelevance || `Prépare régulièrement des fiches de synthèse en ${subjectDef.shortLabel}.`,
    ],
  };
}

export const CAMPUS_EXAM_PAPERS: CampusExamPaper[] = [
  {
    id: 'dnb-maths-official-ref-2024',
    examType: 'DNB',
    gradeCode: '3e',
    subjectCode: 'maths',
    subjectLabel: 'Mathématiques',
    title: 'Brevet Blanc — Géométrie, Fonctions & Probabilités',
    sourceType: 'official_reference',
    sourceLabel: 'Référentiel format officiel DNB',
    sourceDisclaimer:
      'Sujet de référence calibré sur la structure officielle du Diplôme National du Brevet (100 pts / 2h).',
    sessionYear: '2024',
    durationMinutes: 30,
    questions: [
      {
        id: 'dnb-m1',
        prompt:
          'Un triangle ABC rectangle en A vérifie AB = 9 cm et AC = 12 cm. Quelle est la longueur BC ?',
        points: 5,
        options: ['15 cm', '21 cm', '√21 cm', '13,5 cm'],
        correctIndex: 0,
        detailedCorrection: 'BC² = 9² + 12² = 81 + 144 = 225, donc BC = √225 = 15 cm.',
        methodologyTip: 'Cite explicitement le théorème de Pythagore et l’angle droit en A.',
      },
      {
        id: 'dnb-m2',
        prompt:
          'Un article à 80 DT bénéficie d’une remise de 25 %. Quel est son nouveau prix ?',
        points: 5,
        options: ['60 DT', '55 DT', '64 DT', '75 DT'],
        correctIndex: 0,
        detailedCorrection: '80 × (1 - 0,25) = 80 × 0,75 = 60 DT.',
        methodologyTip: 'Utilise le coefficient multiplicateur (1 - t/100) pour aller plus vite sans erreur.',
      },
      {
        id: 'dnb-m3',
        prompt:
          'Soit f(x) = 3x - 4. Quelle est l’image de -2 par la fonction affine f ?',
        points: 5,
        options: ['-10', '2', '-2', '10'],
        correctIndex: 0,
        detailedCorrection: 'f(-2) = 3 × (-2) - 4 = -6 - 4 = -10.',
        methodologyTip: 'Remplace x par (-2) entre parenthèses pour préserver le signe négatif.',
      },
      {
        id: 'dnb-m4',
        prompt:
          'Une urne contient 3 boules bleues et 5 boules rouges indiscernables. Probabilité de tirer une boule bleue ?',
        points: 5,
        options: ['3/8 (0,375)', '3/5 (0,6)', '5/8 (0,625)', '1/3'],
        correctIndex: 0,
        detailedCorrection: 'Nombre total d’issues équiprobables = 3 + 5 = 8. Donc P(Bleue) = 3/8 = 0,375.',
        methodologyTip: 'Toujours calculer l’effectif total au dénominateur avant d’écrire la fraction.',
      },
    ],
  },
  {
    id: 'dnb-sciences-savia-2025',
    examType: 'DNB',
    gradeCode: '3e',
    subjectCode: 'physique-chimie',
    subjectLabel: 'Physique-Chimie & SVT',
    title: 'Brevet Blanc — Énergie, pH & Génétique',
    sourceType: 'savia_original',
    sourceLabel: 'Sujet d’entraînement SAVIA',
    sourceDisclaimer:
      'Sujet original conçu par l’équipe pédagogique SAVIA sur le modèle de l’épreuve de sciences DNB (non officiel).',
    sessionYear: '2025',
    durationMinutes: 25,
    questions: [
      {
        id: 'dnb-s1',
        prompt: 'Une solution aqueuse dont le pH vaut 3 est :',
        points: 5,
        options: ['Acide', 'Neutre', 'Basique', 'Saturée en ions OH-'],
        correctIndex: 0,
        detailedCorrection: 'Un pH inférieur à 7 caractérise une solution acide (majorité d’ions H+).',
        methodologyTip: 'Retiens l’échelle : 0–6 acide, 7 neutre, 8–14 basique.',
      },
      {
        id: 'dnb-s2',
        prompt: 'L’énergie cinétique d’un mobile de masse m et vitesse v s’exprime par :',
        points: 5,
        options: ['Ec = 1/2 × m × v²', 'Ec = m × v', 'Ec = m × g × h', 'Ec = P × t'],
        correctIndex: 0,
        detailedCorrection: 'Ec = ½·m·v² en Joules (m en kg et v en m/s). Si v double, Ec est multipliée par 4.',
        methodologyTip: 'Convertis toujours la vitesse en m/s (diviser les km/h par 3,6).',
      },
      {
        id: 'dnb-s3',
        prompt: 'Dans une cellule humaine diploïde (hors gamètes), combien dénombre-t-on de chromosomes ?',
        points: 5,
        options: ['46 chromosomes (23 paires)', '23 chromosomes', '48 chromosomes', '2 chromosomes'],
        correctIndex: 0,
        detailedCorrection: 'Les cellules somatiques possèdent 23 paires soit 46 chromosomes ; les gamètes en ont 23.',
        methodologyTip: 'Distingue bien cellule somatique (2n = 46) et cellule reproductrice (n = 23).',
      },
    ],
  },
  {
    id: 'eaf-premiere-official-ref-2024',
    examType: 'EAF',
    gradeCode: 'Première',
    subjectCode: 'francais',
    subjectLabel: 'Français (EAF)',
    title: 'Simulation EAF — Méthode du Commentaire, Dissertation & Grammaire',
    sourceType: 'official_reference',
    sourceLabel: 'Référentiel format officiel EAF',
    sourceDisclaimer:
      'Calibré sur les attentes de l’épreuve anticipée de Français (Première Générale — écrit & oral).',
    sessionYear: '2024',
    durationMinutes: 30,
    coefficient: 10,
    questions: [
      {
        id: 'eaf-q1',
        prompt: 'À l’oral de l’EAF, quelle question porte sur les deux derniers points de la première partie (2/20) ?',
        points: 5,
        options: [
          'La question de grammaire sur une phrase du texte étudié',
          'La biographie de l’auteur en 5 minutes',
          'Une dictée sur table',
          'Un résumé du roman entier',
        ],
        correctIndex: 0,
        detailedCorrection:
          'L’exposé de 12 min comprend : lecture (/2), explication linéaire (/8), question de grammaire (/2).',
        methodologyTip: 'Identifie d’abord le verbe conjugué principal avant d’analyser une subordonnée.',
      },
      {
        id: 'eaf-q2',
        prompt: 'Dans « Bien qu’il soit tard, elle relit ses fiches », quelle est la nature de la subordonnée ?',
        points: 5,
        options: [
          'Proposition subordonnée circonstancielle de concession (opposition)',
          'Proposition subordonnée relative',
          'Proposition subordonnée complétive COD',
          'Proposition indépendante juxtaposée',
        ],
        correctIndex: 0,
        explanation_unused: undefined,
        detailedCorrection: 'Introduite par la locution conjonctive « bien que » + subjonctif, elle exprime la concession.',
        methodologyTip: 'Observe toujours le mot introducteur (pronom relatif vs conjonction de subordination).',
      } as never,
    ].map((q) => ({
      id: q.id,
      prompt: q.prompt,
      points: q.points,
      options: q.options,
      correctIndex: q.correctIndex,
      detailedCorrection: q.detailedCorrection,
      methodologyTip: q.methodologyTip,
    })),
  },
  {
    id: 'bac-spe-maths-official-ref-2024',
    examType: 'BAC',
    gradeCode: 'Terminale',
    subjectCode: 'spe-maths',
    subjectLabel: 'Spécialité Mathématiques',
    title: 'Bac Blanc — Analyse, Probabilités & Géométrie dans l’espace',
    sourceType: 'official_reference',
    sourceLabel: 'Référentiel format officiel Bac Général',
    sourceDisclaimer:
      'Calibré selon le format de l’épreuve terminale de Spécialité Mathématiques (4h, coefficient 16).',
    sessionYear: '2024',
    durationMinutes: 40,
    coefficient: 16,
    questions: [
      {
        id: 'bac-m1',
        prompt: 'Une suite géométrique (u_n) a pour premier terme u_0 = 5 et raison q = 0,8. Quelle est sa limite en +∞ ?',
        points: 5,
        options: ['0', '+∞', '5', '0,8'],
        correctIndex: 0,
        detailedCorrection: 'Comme -1 < 0,8 < 1, alors lim (0,8)^n = 0 donc lim u_n = 0.',
        methodologyTip: 'Vérifie toujours si la raison q vérifie |q| < 1 avant d’annoncer la limite nulle.',
      },
      {
        id: 'bac-m2',
        prompt: 'Soit X suivant une loi binomiale B(20 ; 0,3). Quelle est son espérance E(X) ?',
        points: 5,
        options: ['6', '4,2', '20', '0,3'],
        correctIndex: 0,
        detailedCorrection: 'Pour une loi binomiale B(n, p), E(X) = n × p = 20 × 0,3 = 6.',
        methodologyTip: 'Précise toujours la répétition identique et indépendante de n épreuves de Bernoulli.',
      },
      {
        id: 'bac-m3',
        prompt: 'Deux vecteurs de l’espace u(2 ; -1 ; 3) et v(1 ; 5 ; 1) sont-ils orthogonaux ?',
        points: 5,
        options: [
          'Oui, car leur produit scalaire vaut 0',
          'Non, leur produit scalaire vaut 4',
          'Oui, car ils sont colinéaires',
          'Impossible sans norme',
        ],
        correctIndex: 0,
        detailedCorrection: 'u · v = 2×1 + (-1)×5 + 3×1 = 2 - 5 + 3 = 0. Ils sont orthogonaux.',
        methodologyTip: 'Le produit scalaire nul dans un repère orthonormé est la preuve directe d’orthogonalité.',
      },
      {
        id: 'bac-m4',
        prompt: 'Quelle est une primitive sur ℝ de g(x) = 3·e^(3x) ?',
        points: 5,
        options: ['G(x) = e^(3x)', 'G(x) = 9·e^(3x)', 'G(x) = 3·e^(3x)', 'G(x) = e^(3x) / 3'],
        correctIndex: 0,
        detailedCorrection: 'La dérivée de e^(3x) est 3·e^(3x), donc G(x) = e^(3x) (+ constante) est une primitive.',
        methodologyTip: 'Dérive mentalement ta primitive proposée pour vérifier le coefficient devant.',
      },
    ],
  },
  {
    id: 'bac-philo-savia-2025',
    examType: 'BAC',
    gradeCode: 'Terminale',
    subjectCode: 'philosophie',
    subjectLabel: 'Philosophie & Grand Oral',
    title: 'Bac Blanc — Concepts clés, Repères & Préparation Grand Oral',
    sourceType: 'savia_original',
    sourceLabel: 'Sujet d’entraînement SAVIA',
    sourceDisclaimer:
      'Sujet d’entraînement méthodologique conçu par SAVIA (distinct des sujets officiels du Ministère).',
    sessionYear: '2025',
    durationMinutes: 30,
    coefficient: 8,
    questions: [
      {
        id: 'bac-p1',
        prompt: 'Au Grand Oral (coeff. 10), combien de temps dure l’exposé initial sans notes du candidat ?',
        points: 5,
        options: ['10 minutes (suivi de 10 min d’échange avec le jury)', '20 minutes continues', '5 minutes', '15 minutes'],
        correctIndex: 0,
        detailedCorrection: 'Le Grand Oral dure 20 minutes au total : 20 min de préparation + 10 min d’exposé + 10 min d’entretien.',
        methodologyTip: 'Ancre ton exposé sur une question précise liée à l’une ou aux deux spécialités.',
      },
      {
        id: 'bac-p2',
        prompt: 'En philosophie, opposer « en fait » et « en droit » sert à distinguer :',
        points: 5,
        options: [
          'Ce qui existe concrètement de ce qui devrait être légitimement',
          'La science de l’art',
          'Le passé du futur',
          'La sensation de la mémoire',
        ],
        correctIndex: 0,
        detailedCorrection: 'Le fait décrit la réalité observable ; le droit renvoie à la norme morale ou juridique légitime.',
        methodologyTip: 'Mobilise ce couple dans tout sujet sur la justice, l’État ou la liberté.',
      },
    ],
  },
];

// ==================== ORIENTATION MODULE (NON-DIAGNOSTIQUE & PROGRESSIVE) ====================

export const ORIENTATION_NON_DIAGNOSTIC_NOTICE =
  'Cet outil d’exploration est strictement indicatif et non diagnostique : il aide à élargir vos pistes de réflexion et à dialoguer avec votre famille, vos professeurs et les conseillers d’orientation, sans jamais décider à votre place.';

export const CAMPUS_INTEREST_QUESTIONS: Array<{
  id: string;
  question: string;
  options: Array<{
    value: string;
    label: string;
    axis: 'sciences' | 'lettres_humanites' | 'social_eco' | 'numerique_ingenierie' | 'sante_bio';
  }>;
}> = [
  {
    id: 'q1_problem_style',
    question: 'Face à un projet ou une question complexe, qu’est-ce qui vous motive le plus ?',
    options: [
      { value: 'modeliser', label: 'Modéliser par les mathématiques et résoudre étape par étape', axis: 'sciences' },
      { value: 'coder_systeme', label: 'Concevoir un système technique, logiciel ou objet innovant', axis: 'numerique_ingenierie' },
      { value: 'debattre_ecrire', label: 'Analyser un texte, argumenter et relier les idées', axis: 'lettres_humanites' },
      { value: 'comprendre_societe', label: 'Comprendre les mécanismes économiques et humains d’une société', axis: 'social_eco' },
      { value: 'observer_vivant', label: 'Observer le vivant, le corps humain ou l’environnement', axis: 'sante_bio' },
    ],
  },
  {
    id: 'q2_activity',
    question: 'Quel atelier ou travail personnel appréciez-vous le plus au trimestre ?',
    options: [
      { value: 'labo_physique', label: 'Expériences scientifiques et mesures précises', axis: 'sciences' },
      { value: 'algo_tech', label: 'Algorithmique, robotique ou architecture numérique', axis: 'numerique_ingenierie' },
      { value: 'enquete_bio', label: 'Étude cellulaire, écologie ou physiologie humaine', axis: 'sante_bio' },
      { value: 'dossier_eco', label: 'Étude de marché, géopolitique ou débat citoyen', axis: 'social_eco' },
      { value: 'expo_litteraire', label: 'Dissertation, exposé oral ou création éditoriale', axis: 'lettres_humanites' },
    ],
  },
  {
    id: 'q3_impact',
    question: 'Dans votre future vie active, quel impact aimeriez-vous avoir ?',
    options: [
      { value: 'soigner_proteger', label: 'Agir pour la santé, la recherche médicale ou le climat', axis: 'sante_bio' },
      { value: 'innover_tech', label: 'Bâtir des technologies fiables et durables', axis: 'numerique_ingenierie' },
      { value: 'decider_organiser', label: 'Entreprendre, analyser les politiques publiques ou conseiller', axis: 'social_eco' },
      { value: 'transmettre_droit', label: 'Défendre le droit, informer, enseigner ou communiquer', axis: 'lettres_humanites' },
      { value: 'chercher_exact', label: 'Faire progresser la recherche fondamentale et l’ingénierie', axis: 'sciences' },
    ],
  },
  {
    id: 'q4_work_env',
    question: 'Dans quel environnement vous projetez-vous le mieux ?',
    options: [
      { value: 'env_labo', label: 'Laboratoire, hôpital ou terrain écologique', axis: 'sante_bio' },
      { value: 'env_studio_code', label: 'Bureau d’études, équipe tech ou atelier d’ingénierie', axis: 'numerique_ingenierie' },
      { value: 'env_instit', label: 'Tribunal, rédaction, université ou institution culturelle', axis: 'lettres_humanites' },
      { value: 'env_entrepr', label: 'Entreprise internationale, finance ou organisation publique', axis: 'social_eco' },
      { value: 'env_rech', label: 'Centre de recherche scientifique ou énergie', axis: 'sciences' },
    ],
  },
];

export const AXIS_LABELS: Record<string, string> = {
  sciences: 'Sciences exactes & Modélisation',
  numerique_ingenierie: 'Ingénierie & Numérique',
  sante_bio: 'Santé, Biologie & Environnement',
  social_eco: 'Économie, Géopolitique & Management',
  lettres_humanites: 'Humanités, Droit & Communication',
};

export function computeNonDiagnosticOrientation(answers: Record<string, string>): {
  topAxes: CampusOrientationAxisScore[];
  recommendedSpecialties: string[];
} {
  const counts: Record<string, number> = {
    sciences: 0,
    numerique_ingenierie: 0,
    sante_bio: 0,
    social_eco: 0,
    lettres_humanites: 0,
  };

  for (const q of CAMPUS_INTEREST_QUESTIONS) {
    const val = answers[q.id];
    const opt = q.options.find((o) => o.value === val);
    if (opt) {
      counts[opt.axis] = (counts[opt.axis] || 0) + 1;
    }
  }

  const totalAnswered = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  const topAxes = Object.entries(counts)
    .map(([axis, raw]) => ({
      axis,
      label: AXIS_LABELS[axis] || axis,
      score: Math.round((raw / totalAnswered) * 100),
    }))
    .sort((a, b) => b.score - a.score);

  const primary = topAxes[0]?.axis;
  const secondary = topAxes[1]?.axis;
  const recSet = new Set<string>();

  const mapAxisToSpec: Record<string, string[]> = {
    sciences: ['spe-maths', 'spe-pc'],
    numerique_ingenierie: ['spe-maths', 'spe-pc'],
    sante_bio: ['spe-svt', 'spe-pc'],
    social_eco: ['spe-ses', 'spe-hggsp'],
    lettres_humanites: ['spe-hggsp', 'spe-ses'],
  };

  (mapAxisToSpec[primary] || []).forEach((s) => recSet.add(s));
  (mapAxisToSpec[secondary] || []).forEach((s) => recSet.add(s));

  return {
    topAxes,
    recommendedSpecialties: Array.from(recSet).slice(0, 3),
  };
}

export const CAMPUS_CAREERS: CampusCareerPath[] = [
  {
    id: 'career-data-ia',
    title: 'Ingénieur en Data, IA & Systèmes numériques',
    sector: 'Ingénierie & Numérique',
    axis: 'numerique_ingenierie',
    summary:
      'Conçoit des algorithmes fiables, sécurise des architectures logicielles et modélise des données complexes pour l’industrie ou la santé.',
    recommendedSpecialties: ['Spécialité Mathématiques', 'Spécialité Physique-Chimie ou NSI'],
    degreeExamples: ['Cycle Ingénieur (CPGE / Polytech / INSAT)', 'Licence & Master Informatique / Data'],
    universityPathways: ['Seconde (SNT + Maths)', 'Première/Term (Spé Maths + PC)', 'CPGE MP/MPI ou École post-bac'],
  },
  {
    id: 'career-medecine',
    title: 'Médecin, Pharmacien ou Chercheur en Biotechnologies',
    sector: 'Santé & Sciences du vivant',
    axis: 'sante_bio',
    summary:
      'Allie rigueur biologique, compréhension clinique et accompagnement humain au service de la santé publique ou de la recherche médicale.',
    recommendedSpecialties: ['Spécialité SVT', 'Spécialité Physique-Chimie', 'Option Maths Complémentaires'],
    degreeExamples: ['PASS / L.AS (Médecine, Pharmacie, Odontologie)', 'Faculté de Médecine de Tunis / Sousse / France'],
    universityPathways: ['Seconde (SVT + PC)', 'Première (Maths + PC + SVT)', 'Terminale (PC + SVT + Maths compl.)'],
  },
  {
    id: 'career-eco-finance',
    title: 'Économiste, Analyste Stratégique ou Manager',
    sector: 'Économie, Finance & Organisations',
    axis: 'social_eco',
    summary:
      'Analyse les politiques macroéconomiques, dirige des projets d’entreprise et évalue l’impact social et environnemental des investissements.',
    recommendedSpecialties: ['Spécialité SES', 'Spécialité Mathématiques', 'Spécialité HGGSP'],
    degreeExamples: ['CPGE ECG / Sciences Po / IHEC / Dauphine', 'Licence Économie-Gestion ou Double licence'],
    universityPathways: ['Seconde (SES)', 'Première (Maths + SES + HGGSP)', 'Terminale (SES + Maths ou HGGSP)'],
  },
  {
    id: 'career-droit-diplo',
    title: 'Juriste international, Diplomate ou Journaliste',
    sector: 'Droit, Relations internationales & Médias',
    axis: 'lettres_humanites',
    summary:
      'Maîtrise l’argumentation juridique, l’analyse géopolitique et les langues vivantes pour défendre des causes ou couvrir l’actualité mondiale.',
    recommendedSpecialties: ['Spécialité HGGSP', 'Spécialité SES', 'Langues vivantes approfondies'],
    degreeExamples: ['IEP / Sciences Po', 'Licence de Droit ou Relations Internationales', 'CPGE Hypokhâgne / B/L'],
    universityPathways: ['Première (Français EAF + HGGSP + SES)', 'Terminale (Philo + HGGSP + Grand Oral)'],
  },
  {
    id: 'career-energie-climat',
    title: 'Ingénieur Transition Énergétique & Environnement',
    sector: 'Énergie, Physique & Climat',
    axis: 'sciences',
    summary:
      'Développe les réseaux d’énergies renouvelables, optimise la performance des bâtiments et mesure l’empreinte carbone industrielle.',
    recommendedSpecialties: ['Spécialité Physique-Chimie', 'Spécialité Mathématiques'],
    degreeExamples: ['CPGE PCSI/PC ou École d’ingénieurs environnement', 'BUT / Licence Génie énergétique'],
    universityPathways: ['Première (Maths + PC + SVT)', 'Terminale (Maths + PC)', 'École d’ingénieurs'],
  },
];

export const CAMPUS_FORMATIONS: CampusFormationTrack[] = [
  {
    id: 'form-cpge',
    title: 'Classes Préparatoires aux Grandes Écoles (CPGE)',
    levelAfterBac: 'Bac +2 puis Concours (Bac +5)',
    durationLabel: '2 ans intensifs + 3 ans d’école',
    description:
      'Filières scientifiques (MPSI, PCSI, BCPST), économiques (ECG) ou littéraires (A/L, B/L) préparant aux grandes écoles d’ingénieurs et de management.',
    keyRequirements: ['Dossier régulier en Première et Terminale', 'Goût pour l’abstraction et la méthode', 'Spécialités cohérentes (Maths, PC, SES ou Humanités)'],
    careerExamples: ['Ingénieur R&D', 'Actuaire', 'Consultant en stratégie', 'Enseignant-chercheur'],
  },
  {
    id: 'form-licence',
    title: 'Licences Universitaires & Doubles Licences',
    levelAfterBac: 'Bac +3 (puis Master Bac +5)',
    durationLabel: '3 ans (+ 2 ans Master)',
    description:
      'Parcours universitaires autonomes favorisant l’approfondissement disciplinaire (Droit, Sciences, Économie, Lettres, Santé) et la mobilité internationale.',
    keyRequirements: ['Autonomie de travail', 'Curiosité documentaire', 'Projet progressif vers un Master spécialisé'],
    careerExamples: ['Avocat', 'Data Scientist', 'Économiste', 'Psychologue', 'Chercheur'],
  },
  {
    id: 'form-but-ecole',
    title: 'Écoles Post-Bac, BUT & Prépas Intégrées',
    levelAfterBac: 'Bac +3 à Bac +5',
    durationLabel: '3 à 5 ans professionnalisants',
    description:
      'Formation par projets concrets, stages en entreprise et alternance dans l’ingénierie, le numérique, le commerce ou l’architecture.',
    keyRequirements: ['Esprit d’équipe et réalisations concrètes', 'Régularité scientifique ou linguistique', 'Entretien de motivation'],
    careerExamples: ['Architecte', 'Ingénieur logiciel', 'Chef de projet digital', 'Responsable export'],
  },
  {
    id: 'form-sante',
    title: 'Études de Santé (PASS, L.AS & Facultés médicales)',
    levelAfterBac: 'Bac +6 à Bac +11',
    durationLabel: '6 ans et plus',
    description:
      'Accès aux filières Médecine, Pharmacie, Odontologie et Maïeutique en France ou via les concours/admissions internationales en Tunisie et francophonie.',
    keyRequirements: ['Capacité de mémorisation méthodique', 'Solidité en Physique-Chimie et SVT', 'Endurance et sens humain'],
    careerExamples: ['Médecin généraliste/spécialiste', 'Pharmacien chercheur', 'Chirurgien-dentiste'],
  },
];

export const CAMPUS_ORIENTATION_CHECKLISTS: Record<
  CampusGradeCode,
  Array<{ id: string; title: string; detail: string }>
> = {
  '6e': [
    { id: 'chk-6e-1', title: 'Organiser son agenda hebdomadaire', detail: 'Planifier devoirs et leçons sans attendre la veille.' },
    { id: 'chk-6e-2', title: 'Découvrir 3 secteurs métiers', detail: 'Explorer des métiers scientifiques, littéraires et techniques.' },
  ],
  '5e': [
    { id: 'chk-5e-1', title: 'Repérer ses matières motrices', detail: 'Identifier les disciplines où l’on prend le plus de plaisir.' },
    { id: 'chk-5e-2', title: 'S’initier à la prise de notes', detail: 'Créer ses premières fiches de synthèse autonomes.' },
  ],
  '4e': [
    { id: 'chk-4e-1', title: 'Préparer son projet de stage de 3e', detail: 'Lister 3 secteurs ou entreprises à contacter dès la fin de 4e.' },
    { id: 'chk-4e-2', title: 'Tester son profil d’intérêts', detail: 'Explorer sans pression les grands domaines de formation.' },
  ],
  '3e': [
    { id: 'chk-3e-1', title: 'Réaliser le stage d’observation & préparer l’oral', detail: 'Relier l’expérience de stage au parcours Avenir du DNB.' },
    { id: 'chk-3e-2', title: 'Choisir sa voie (Seconde GT ou pro)', detail: 'Dialoguer avec sa famille et le professeur principal.' },
  ],
  Seconde: [
    { id: 'chk-2nde-1', title: 'Comparer les 5 enseignements de spécialité', detail: 'Vérifier les attendus de Maths, PC, SVT, HGGSP et SES pour son projet.' },
    { id: 'chk-2nde-2', title: 'Formuler ses vœux de 3 spécialités pour la Première', detail: 'Croiser goûts personnels, résultats et débouchés post-Bac.' },
  ],
  Première: [
    { id: 'chk-1re-1', title: 'Décider quelle spécialité abandonner en Terminale', detail: 'Anticiper l’épreuve de spécialité de fin de Première et les 2 spécialités conservées.' },
    { id: 'chk-1re-2', title: 'Explorer 4 formations post-Bac', detail: 'Comparer CPGE, Licences, BUT et Écoles post-Bac.' },
  ],
  Terminale: [
    { id: 'chk-term-1', title: 'Structurer ses vœux Parcoursup / Admissions', detail: 'Diversifier les vœux (ambitieux, réalistes, sécurité) et rédiger les lettres de motivation.' },
    { id: 'chk-term-2', title: 'Définir les 2 questions du Grand Oral', detail: 'Ancrer chaque question dans ses spécialités et son projet d’orientation.' },
  ],
};
