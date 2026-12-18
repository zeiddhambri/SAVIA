export type CycleId = 'primaire' | 'college' | 'lycee';

export interface GradeInfo {
  code: string;
  label: string;
  cycle: CycleId;
  brandName: string;
  ageLabel: string;
  description: string;
}

export interface SubjectInfo {
  code: string;
  name: string;
  cycles: CycleId[];
  accentColor: string;
  isSpecialty?: boolean;
}

export interface LessonStep {
  stepNumber: number;
  stepType: string;
  title: string;
  content: string;
  simplified: string;
}

export interface CompetencyDef {
  code: string;
  title: string;
  description: string;
}

export type ExerciseQuestionType =
  | 'mcq'
  | 'true_false'
  | 'drag_drop'
  | 'matching'
  | 'fill_blank'
  | 'short_answer'
  | 'math_problem'
  | 'reading_comp'
  | 'ranking'
  | 'audio'
  | 'interactive_image';

export interface ExerciseHotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  shape?: 'circle' | 'square' | 'triangle' | 'leaf' | 'root' | 'flower' | 'clock_hand';
  color?: string;
}

export interface ExerciseItem {
  id: string;
  competencyCode: string;
  difficulty: 'diagnostic' | 'progressif' | 'avance' | 'evaluation';
  questionType?: ExerciseQuestionType;
  prompt: string;
  readingPassage?: string;
  audioText?: string;
  audioLang?: 'fr-FR' | 'en-US' | 'ar-TN';
  interactiveScene?: 'shapes' | 'plant' | 'clock' | 'classroom';
  interactiveHotspots?: ExerciseHotspot[];
  correctHotspotId?: string;
  options: string[];
  correctIndex: number;
  expectedText?: string;
  orderedItems?: string[];
  matchingPairs?: Array<{ left: string; right: string }>;
  hint: string;
  explanation: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  tip: string;
}

export interface WorkedExample {
  title: string;
  statement: string;
  steps: string[];
  conclusion: string;
}

export interface ChapterData {
  slug: string;
  gradeCode: string;
  subjectCode: string;
  title: string;
  durationMinutes: number;
  isCompleteContent: boolean;
  publicationStatus: 'published' | 'review' | 'draft';
  presentation: string;
  objectives: string[];
  competencies: CompetencyDef[];
  lessonDetailed: LessonStep[];
  visualDiagramType: 'pythagore' | 'fractions' | 'argumentation' | 'derivation' | 'generic';
  workedExamples: WorkedExample[];
  synthesisSheet: string[];
  revisionPoints: string[];
  flashcards: FlashcardItem[];
  exercises: ExerciseItem[];
  recommendations: {
    ifLow: string;
    ifMedium: string;
    ifHigh: string;
  };
}

export const GRADES: GradeInfo[] = [
  { code: 'CP', label: 'Cours Préparatoire', cycle: 'primaire', brandName: 'SAVIA Kids', ageLabel: '6–7 ans', description: 'Lecture, numération jusqu’à 100 et découverte du monde.' },
  { code: 'CE1', label: 'Cours Élémentaire 1', cycle: 'primaire', brandName: 'SAVIA Kids', ageLabel: '7–8 ans', description: 'Maîtrise de la phrase, calcul mental et premiers problèmes.' },
  { code: 'CE2', label: 'Cours Élémentaire 2', cycle: 'primaire', brandName: 'SAVIA Kids', ageLabel: '8–9 ans', description: 'Multiplication, grammaire structurée et repères historiques.' },
  { code: 'CM1', label: 'Cours Moyen 1', cycle: 'primaire', brandName: 'SAVIA Kids', ageLabel: '9–10 ans', description: 'Fractions, nombres décimaux et rédaction argumentée.' },
  { code: 'CM2', label: 'Cours Moyen 2', cycle: 'primaire', brandName: 'SAVIA Kids', ageLabel: '10–11 ans', description: 'Consolidation complète avant l’entrée en 6e.' },
  { code: '6e', label: 'Sixième', cycle: 'college', brandName: 'SAVIA Collège', ageLabel: '11–12 ans', description: 'Transition primaire-collège, géométrie plane et textes fondateurs.' },
  { code: '5e', label: 'Cinquième', cycle: 'college', brandName: 'SAVIA Collège', ageLabel: '12–13 ans', description: 'Nombres relatifs, physique-chimie, SVT et expression littéraire.' },
  { code: '4e', label: 'Quatrième', cycle: 'college', brandName: 'SAVIA Collège', ageLabel: '13–14 ans', description: 'Théorème de Pythagore, calcul littéral, argumentation et sciences.' },
  { code: '3e', label: 'Troisième', cycle: 'college', brandName: 'SAVIA Collège', ageLabel: '14–15 ans', description: 'Préparation méthodique au Diplôme National du Brevet.' },
  { code: 'Seconde', label: 'Seconde Générale', cycle: 'lycee', brandName: 'SAVIA Lycée', ageLabel: '15–16 ans', description: 'Socle scientifique, SES, SNT et choix des spécialités.' },
  { code: 'Première', label: 'Première Générale', cycle: 'lycee', brandName: 'SAVIA Lycée', ageLabel: '16–17 ans', description: 'Épreuves anticipées de français et enseignements de spécialité.' },
  { code: 'Terminale', label: 'Terminale Générale', cycle: 'lycee', brandName: 'SAVIA Lycée', ageLabel: '17–18 ans', description: 'Philosophie, spécialités, Grand Oral et Baccalauréat.' },
];

export const SUBJECTS: SubjectInfo[] = [
  { code: 'maths', name: 'Mathématiques', cycles: ['primaire', 'college', 'lycee'], accentColor: '#6256D9' },
  { code: 'francais', name: 'Français & Philosophie', cycles: ['primaire', 'college', 'lycee'], accentColor: '#FF7185' },
  { code: 'questionner', name: 'Questionner le monde', cycles: ['primaire'], accentColor: '#FFB84D' },
  { code: 'emc', name: 'Enseignement moral et civique', cycles: ['primaire', 'college'], accentColor: '#46C7A5' },
  { code: 'langues', name: 'Langues vivantes (Arabe & Anglais)', cycles: ['primaire', 'college', 'lycee'], accentColor: '#6256D9' },
  { code: 'arts', name: 'Arts et activités complémentaires', cycles: ['primaire'], accentColor: '#FF7185' },
  { code: 'histoire-geo', name: 'Histoire-Géographie & EMC', cycles: ['college', 'lycee'], accentColor: '#FFB84D' },
  { code: 'sciences', name: 'Sciences, SVT & Physique-Chimie', cycles: ['college', 'lycee'], accentColor: '#46C7A5' },
  { code: 'techno', name: 'Technologie & SNT', cycles: ['college', 'lycee'], accentColor: '#46C7A5' },
  { code: 'ses', name: 'Sciences Économiques & Sociales', cycles: ['lycee'], accentColor: '#FF7185' },
  { code: 'spe-maths', name: 'Spécialité Mathématiques', cycles: ['lycee'], accentColor: '#6256D9', isSpecialty: true },
  { code: 'spe-pc', name: 'Spécialité Physique-Chimie', cycles: ['lycee'], accentColor: '#46C7A5', isSpecialty: true },
  { code: 'spe-svt', name: 'Spécialité SVT', cycles: ['lycee'], accentColor: '#46C7A5', isSpecialty: true },
  { code: 'spe-hggsp', name: 'Spécialité HGGSP', cycles: ['lycee'], accentColor: '#FFB84D', isSpecialty: true },
];

export const TUNISIA_HOMOLOGATED_SCHOOLS = [
  { name: 'Lycée Pierre Mendès France', city: 'Tunis', curriculumType: 'Éducation nationale française' },
  { name: 'Lycée Gustave Flaubert', city: 'La Marsa', curriculumType: 'Éducation nationale française' },
  { name: 'École Robert Desnos', city: 'El Menzah', curriculumType: 'Éducation nationale française' },
  { name: 'Groupe Scolaire René Descartes', city: 'Ennasr / Tunis', curriculumType: 'Éducation nationale française' },
  { name: 'École Internationale de Carthage', city: 'Carthage', curriculumType: 'Éducation nationale française' },
  { name: 'Lycée Français International Philippe Seguin', city: 'Sousse', curriculumType: 'Éducation nationale française' },
];

export const COMPLETE_CHAPTERS: ChapterData[] = [
  {
    slug: '4e-maths-pythagore',
    gradeCode: '4e',
    subjectCode: 'maths',
    title: 'Théorème de Pythagore et triangle rectangle',
    durationMinutes: 40,
    isCompleteContent: true,
    publicationStatus: 'published',
    presentation:
      'Ce chapitre fondamental de géométrie plane permet de calculer la longueur d’un côté dans un triangle rectangle et de démontrer si un triangle est rectangle à partir des longueurs de ses trois côtés.',
    objectives: [
      'Identifier l’hypoténuse dans un triangle rectangle',
      'Calculer la longueur de l’hypoténuse ou d’un côté de l’angle droit',
      'Utiliser la réciproque et la contraposée du théorème de Pythagore',
      'Rédiger une démonstration géométrique rigoureuse',
    ],
    competencies: [
      {
        code: 'MATH-4E-PYTH-01',
        title: 'Identifier l’hypoténuse et poser l’égalité de Pythagore',
        description: 'Repérer l’angle droit et écrire AB² + AC² = BC² sans inversion.',
      },
      {
        code: 'MATH-4E-PYTH-02',
        title: 'Calculer une longueur manquante avec la racine carrée',
        description: 'Isoler le carré inconnu et déterminer une valeur exacte ou arrondie.',
      },
      {
        code: 'MATH-4E-PYTH-03',
        title: 'Démontrer qu’un triangle est ou n’est pas rectangle',
        description: 'Comparer séparément le carré du plus grand côté à la somme des carrés des deux autres.',
      },
    ],
    lessonDetailed: [
      {
        stepNumber: 1,
        stepType: 'definition',
        title: '1. Vocabulaire du triangle rectangle',
        content:
          'Dans un triangle rectangle, le côté opposé à l’angle droit s’appelle **l’hypoténuse**. C’est toujours le côté le plus long du triangle. Les deux autres côtés forment l’angle droit.',
        simplified:
          'Repère d’abord le petit carré de l’angle droit : le côté juste en face est l’hypoténuse, c’est toujours le plus grand côté.',
      },
      {
        stepNumber: 2,
        stepType: 'theoreme',
        title: '2. Énoncé direct du théorème de Pythagore',
        content:
          'Si un triangle ABC est rectangle en A, alors le carré de la longueur de l’hypoténuse est égal à la somme des carrés des longueurs des deux autres côtés : BC² = AB² + AC².',
        simplified:
          'Quand il y a un angle droit : (Grand côté)² = (Côté 1)² + (Côté 2)². On additionne les deux petits carrés pour trouver le grand.',
      },
      {
        stepNumber: 3,
        stepType: 'reciproque',
        title: '3. Réciproque et contraposée',
        content:
          'Si dans un triangle, le carré du plus long côté est égal à la somme des carrés des deux autres côtés, alors ce triangle est rectangle (réciproque). S’il n’y a pas égalité, le triangle n’est pas rectangle (contraposée).',
        simplified:
          'Calcule séparément le carré du plus grand côté, puis additionne les carrés des deux autres. Même résultat = angle droit ! Résultat différent = pas d’angle droit.',
      },
    ],
    visualDiagramType: 'pythagore',
    workedExamples: [
      {
        title: 'Exemple 1 — Calculer l’hypoténuse',
        statement: 'Soit ABC un triangle rectangle en A tel que AB = 6 cm et AC = 8 cm. Calculer BC.',
        steps: [
          'Le triangle ABC est rectangle en A ; son hypoténuse est [BC].',
          'D’après le théorème de Pythagore : BC² = AB² + AC².',
          'BC² = 6² + 8² = 36 + 64 = 100.',
          'Comme BC > 0, BC = √100 = 10 cm.',
        ],
        conclusion: 'La longueur BC mesure exactement 10 cm.',
      },
      {
        title: 'Exemple 2 — Calculer un côté de l’angle droit',
        statement: 'Soit EFG rectangle en E tel que FG = 13 cm et EF = 5 cm. Calculer EG.',
        steps: [
          'Le triangle EFG est rectangle en E ; son hypoténuse est [FG].',
          'D’après le théorème de Pythagore : FG² = EF² + EG².',
          '13² = 5² + EG², soit 169 = 25 + EG².',
          'EG² = 169 - 25 = 144, donc EG = √144 = 12 cm.',
        ],
        conclusion: 'Le côté [EG] mesure 12 cm.',
      },
    ],
    synthesisSheet: [
      'Condition obligatoire pour appliquer le théorème : préciser que le triangle est rectangle et en quel sommet.',
      'Calcul de l’hypoténuse → Addition des carrés.',
      'Calcul d’un côté de l’angle droit → Soustraction (Hypoténuse² - Côté connu²).',
      'Pour la réciproque : ne jamais écrire l’égalité avant de l’avoir vérifiée par deux calculs séparés.',
    ],
    revisionPoints: [
      'Connaître les carrés parfaits jusqu’à 15² (225) pour gagner du temps en devoir surveillé.',
      'Toujours vérifier que l’hypoténuse trouvée est bien supérieure aux deux autres côtés.',
      'Ne pas confondre BC² et BC : penser à prendre la racine carrée à la dernière ligne.',
    ],
    flashcards: [
      {
        id: 'fc-pyth-1',
        front: 'Quel est le nom du côté opposé à l’angle droit ?',
        back: 'L’hypoténuse. C’est toujours le côté le plus long d’un triangle rectangle.',
        tip: 'Orthographe : un seul « h », au début du mot.',
      },
      {
        id: 'fc-pyth-2',
        front: 'Si MNP est rectangle en M, quelle égalité écrit-on ?',
        back: 'NP² = MN² + MP²',
        tip: 'Le sommet de l’angle droit (M) apparaît deux fois à droite du signe =.',
      },
      {
        id: 'fc-pyth-3',
        front: 'Comment savoir si un triangle de côtés 5, 12 et 13 est rectangle ?',
        back: 'On compare 13² = 169 et 5² + 12² = 25 + 144 = 169. Égalité vérifiée : il est rectangle.',
        tip: 'Rédiger les deux calculs séparément.',
      },
    ],
    exercises: [
      {
        id: 'ex-pyth-diag-1',
        competencyCode: 'MATH-4E-PYTH-01',
        difficulty: 'diagnostic',
        questionType: 'mcq',
        prompt: 'Dans un triangle RST rectangle en S, quel côté est l’hypoténuse ?',
        options: ['[RS]', '[ST]', '[RT]', 'On ne peut pas savoir'],
        correctIndex: 2,
        hint: 'L’angle droit est en S. Cherche le côté qui ne contient pas la lettre S.',
        explanation: 'Le côté opposé au sommet S de l’angle droit est [RT].',
      },
      {
        id: 'ex-pyth-tf-1',
        competencyCode: 'MATH-4E-PYTH-01',
        difficulty: 'diagnostic',
        questionType: 'true_false',
        prompt: 'Vrai ou Faux : Dans un triangle rectangle, l’hypoténuse peut être plus courte qu’un des côtés de l’angle droit.',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
        hint: 'Rappelle-toi que le carré de l’hypoténuse est égal à la somme des carrés des deux autres côtés.',
        explanation: 'Faux : l’hypoténuse est toujours le côté le plus long du triangle rectangle.',
      },
      {
        id: 'ex-pyth-prog-1',
        competencyCode: 'MATH-4E-PYTH-02',
        difficulty: 'progressif',
        questionType: 'math_problem',
        prompt: 'Problème mathématique : Un triangle ABC est rectangle en A avec AB = 3 cm et AC = 4 cm. Saisis la longueur exacte de BC (en cm) :',
        options: ['5 cm', '7 cm', '12 cm', '25 cm'],
        correctIndex: 0,
        expectedText: '5',
        hint: 'Calcule d’abord 3² + 4², puis prends la racine carrée du résultat.',
        explanation: 'BC² = 3² + 4² = 9 + 16 = 25, donc BC = √25 = 5 cm.',
      },
      {
        id: 'ex-pyth-fill-1',
        competencyCode: 'MATH-4E-PYTH-02',
        difficulty: 'progressif',
        questionType: 'fill_blank',
        prompt: 'Complète : Pour un triangle KLM rectangle en K avec LM = 10 cm et KL = 6 cm, on calcule KM² = 100 - 36 = 64, donc KM = ___ cm.',
        options: ['4', '8', '16', '64'],
        correctIndex: 1,
        expectedText: '8',
        hint: 'Quelle est la racine carrée de 64 ?',
        explanation: '√64 = 8 cm.',
      },
      {
        id: 'ex-pyth-drag-1',
        competencyCode: 'MATH-4E-PYTH-03',
        difficulty: 'avance',
        questionType: 'drag_drop',
        prompt: 'Remets dans l’ordre les étapes d’une démonstration par le théorème de Pythagore :',
        options: [],
        correctIndex: 0,
        orderedItems: [
          'Préciser que le triangle est rectangle et identifier l’hypoténuse',
          'Écrire l’égalité BC² = AB² + AC²',
          'Remplacer par les valeurs connues et calculer',
          'Prendre la racine carrée pour obtenir la longueur positive',
        ],
        hint: 'On commence toujours par vérifier la condition d’application (triangle rectangle).',
        explanation: 'Une rédaction rigoureuse suit ces 4 étapes dans cet ordre précis.',
      },
      {
        id: 'ex-pyth-eval-1',
        competencyCode: 'MATH-4E-PYTH-03',
        difficulty: 'evaluation',
        questionType: 'mcq',
        prompt: 'Un triangle a pour côtés 7 cm, 24 cm et 25 cm. Que peut-on affirmer ?',
        options: [
          'Il est rectangle car 25² = 7² + 24²',
          'Il n’est pas rectangle car 7 + 24 ≠ 25',
          'Il est équilatéral',
          'On ne peut pas conclure sans rapporteur',
        ],
        correctIndex: 0,
        hint: 'Compare 25² avec 7² + 24².',
        explanation: '25² = 625 et 7² + 24² = 49 + 576 = 625. D’après la réciproque du théorème de Pythagore, ce triangle est rectangle.',
      },
    ],
    recommendations: {
      ifLow: 'Commence par manipuler le triangle interactif de Pythagore ci-dessous pour visualiser les aires des carrés sur chaque côté.',
      ifMedium: 'Tu progresses ! Entraîne-toi à distinguer les exercices où l’on additionne (hypoténuse) de ceux où l’on soustrait.',
      ifHigh: 'Excellente maîtrise ! Passe aux problèmes appliqués de géométrie dans l’espace ou prépare un sujet type Brevet.',
    },
  },
  {
    slug: '4e-francais-argumentation',
    gradeCode: '4e',
    subjectCode: 'francais',
    title: 'L’argumentation, la thèse et les procédés persuasifs',
    durationMinutes: 35,
    isCompleteContent: true,
    publicationStatus: 'published',
    presentation:
      'Maîtriser les mécanismes de l’argumentation pour analyser un texte d’idées, repérer la thèse d’un auteur, structurer un paragraphe argumenté et convaincre à l’écrit comme à l’oral.',
    objectives: [
      'Distinguer thème, thèse défendue et thèse réfutée',
      'Construire un paragraphe argumentatif complet (idée + connecteur + exemple)',
      'Différencier argumenter pour convaincre et persuader',
      'Utiliser les connecteurs logiques avec précision',
    ],
    competencies: [
      {
        code: 'FR-4E-ARG-01',
        title: 'Identifier le thème et la thèse d’un texte',
        description: 'Formuler avec clarté le sujet abordé et l’opinion soutenue par l’auteur.',
      },
      {
        code: 'FR-4E-ARG-02',
        title: 'Structurer argument, connecteur logique et exemple précis',
        description: 'Relier une idée abstraite à un exemple littéraire, historique ou concret.',
      },
      {
        code: 'FR-4E-ARG-03',
        title: 'Distinguer arguments logiques et procédés d’émotion',
        description: 'Repérer la différence entre convaincre (raison) et persuader (sentiments).',
      },
    ],
    lessonDetailed: [
      {
        stepNumber: 1,
        stepType: 'definition',
        title: '1. Thème, thèse, arguments et exemples',
        content:
          'Le **thème** est le sujet général du texte (ex. : la place de la lecture). La **thèse** est l’opinion précise que l’auteur défend à propos de ce thème. Pour la soutenir, il développe des **arguments** (raisons logiques) illustrés par des **exemples** concrets.',
        simplified:
          'Thème = de quoi on parle. Thèse = ce que l’auteur veut prouver. Argument = pourquoi il a raison. Exemple = la preuve concrète.',
      },
      {
        stepNumber: 2,
        stepType: 'methode',
        title: '2. Convaincre ou persuader ?',
        content:
          '**Convaincre** fait appel à la raison, aux faits, aux chiffres et aux connecteurs logiques. **Persuader** touche la sensibilité, l’émotion, l’imagination grâce aux figures de style (métaphores, anaphores, questions rhétoriques).',
        simplified:
          'Convaincre parle au cerveau (logique, preuves). Persuader parle au cœur (émotions, images frappantes).',
      },
      {
        stepNumber: 3,
        stepType: 'redaction',
        title: '3. Connecteurs logiques essentiels',
        content:
          'Organiser son propos avec : Addition (*De plus, en outre*), Cause (*Car, en effet*), Conséquence (*Donc, par conséquent*), Opposition / Concession (*Cependant, bien que, néanmoins*).',
        simplified:
          'Les connecteurs sont les panneaux de signalisation de ton texte : ils guident le lecteur d’une idée à l’autre.',
      },
    ],
    visualDiagramType: 'argumentation',
    workedExamples: [
      {
        title: 'Exemple — Rédiger un paragraphe argumenté complet',
        statement: 'Sujet : « La pratique régulière d’un sport est-elle bénéfique pour la réussite scolaire ? »',
        steps: [
          'Connecteur d’ouverture + Argument : « Tout d’abord, le sport améliore la concentration et la gestion du stress. »',
          'Explication : « L’effort physique favorise l’oxygénation et libère les tensions accumulées avant un contrôle. »',
          'Exemple précis : « Par exemple, de nombreux élèves préparant le Brevet constatent qu’une séance de natation ou de course leur permet de mémoriser plus sereinement leurs fiches le soir. »',
        ],
        conclusion: 'Un seul paragraphe = 1 connecteur + 1 argument clair + 1 exemple développé.',
      },
    ],
    synthesisSheet: [
      'Ne jamais confondre thème (nom/groupe nominal) et thèse (phrase complète exprimant un point de vue).',
      'Un exemple ne remplace jamais un argument : il vient l’illustrer.',
      'Toujours annoncer une concession avant de la réfuter (« Certes..., cependant... »).',
    ],
    revisionPoints: [
      'Relire son devoir en vérifiant la présence d’un connecteur logique en début de chaque paragraphe.',
      'Éviter les « Je pense que » répétitifs : préférer des tournures impersonnelles ou variées (« Il convient d’observer que... »).',
    ],
    flashcards: [
      {
        id: 'fc-arg-1',
        front: 'Quelle est la différence entre convaincre et persuader ?',
        back: 'Convaincre s’adresse à la raison (logique, faits) ; persuader s’adresse aux sentiments et à l’émotion.',
        tip: 'Les grands discours combinent les deux stratégies.',
      },
      {
        id: 'fc-arg-2',
        front: 'Que signifie « concéder puis réfuter » ?',
        back: 'Reconnaître une part de vérité dans l’argument adverse (« Certes... ») avant d’opposer un argument plus fort (« Mais... »).',
        tip: 'Cela rend la démonstration plus nuancée et crédible.',
      },
    ],
    exercises: [
      {
        id: 'ex-arg-diag-1',
        competencyCode: 'FR-4E-ARG-01',
        difficulty: 'diagnostic',
        questionType: 'reading_comp',
        readingPassage:
          '« Lire chaque soir, même dix minutes, ouvre un espace de calme loin des écrans. Loin d’être une contrainte, le livre devient un laboratoire d’idées où l’on apprend à nuancer sa pensée. »',
        prompt: 'Compréhension de texte : Quelle est la thèse défendue dans cet extrait ?',
        options: [
          'La lecture régulière développe la réflexion et l’esprit critique',
          'Il faut interdire tous les écrans dans les lycées',
          'La lecture est une corvée scolaire obligatoire',
          'On ne peut lire que le week-end',
        ],
        correctIndex: 0,
        hint: 'Cherche la phrase où l’auteur affirme les bienfaits du livre.',
        explanation: 'L’auteur soutient que la lecture quotidienne est un laboratoire d’idées qui apprend à nuancer sa pensée.',
      },
      {
        id: 'ex-arg-match-1',
        competencyCode: 'FR-4E-ARG-02',
        difficulty: 'progressif',
        questionType: 'matching',
        prompt: 'Associe chaque connecteur logique à sa fonction dans un paragraphe argumenté :',
        options: [],
        correctIndex: 0,
        matchingPairs: [
          { left: 'De plus', right: 'Additionner un nouvel argument' },
          { left: 'Néanmoins', right: 'Introduire une opposition nuancée' },
          { left: 'Par conséquent', right: 'Exprimer une conclusion logique' },
        ],
        hint: 'Observe la nuance entre ajouter, opposer et conclure.',
        explanation: 'Chaque connecteur structure le raisonnement : addition (De plus), opposition (Néanmoins), conséquence (Par conséquent).',
      },
      {
        id: 'ex-arg-short-1',
        competencyCode: 'FR-4E-ARG-03',
        difficulty: 'avance',
        questionType: 'short_answer',
        prompt: 'Réponse courte : Quel verbe désigne l’action de toucher la sensibilité et les émotions du lecteur (à l’opposé de convaincre) ?',
        options: ['Convaincre', 'Persuader', 'Résumer', 'Décrire'],
        correctIndex: 1,
        expectedText: 'persuader',
        hint: 'Ce verbe commence par la lettre P.',
        explanation: 'Persuader consiste à emporter l’adhésion par l’émotion et les procédés stylistiques.',
      },
      {
        id: 'ex-arg-eval-1',
        competencyCode: 'FR-4E-ARG-02',
        difficulty: 'evaluation',
        questionType: 'mcq',
        prompt: 'Quel enchaînement respecte la structure d’un paragraphe argumenté ?',
        options: [
          'Exemple → Thème → Citation isolée',
          'Connecteur → Argument → Explication → Exemple précis',
          'Question rhétorique sans réponse',
          'Liste de mots-clés sans verbe conjugué',
        ],
        correctIndex: 1,
        hint: 'Pense à la progression du général (l’idée) vers le particulier (l’exemple).',
        explanation: 'Un paragraphe argumenté efficace suit l’ordre logique : Connecteur → Argument → Développement → Exemple.',
      },
    ],
    recommendations: {
      ifLow: 'Utilise l’Atelier de grammaire & argumentation pour assembler un paragraphe bloc par bloc.',
      ifMedium: 'Tu progresses ! Travaille l’enchaînement concession + réfutation dans tes réponses rédigées.',
      ifHigh: 'Très belle maîtrise ! Passe aux analyses de discours célèbres et aux sujets de réflexion type Brevet.',
    },
  },
  {
    slug: 'cm2-maths-fractions',
    gradeCode: 'CM2',
    subjectCode: 'maths',
    title: 'Fractions simples, décimales et partage équitable',
    durationMinutes: 30,
    isCompleteContent: true,
    publicationStatus: 'published',
    presentation:
      'Comprendre ce que représente une fraction, savoir lire et écrire une fraction simple, placer une fraction sur une droite graduée et comparer deux fractions simples.',
    objectives: [
      'Comprendre le rôle du numérateur et du dénominateur',
      'Représenter une fraction avec un disque ou une bande partagée',
      'Placer des fractions simples sur une droite numérique',
      'Reconnaître les fractions égales à 1 et les fractions décimales',
    ],
    competencies: [
      {
        code: 'MATH-CM2-FRAC-01',
        title: 'Lire et représenter une fraction sur une unité partagée',
        description: 'Associer une écriture fractionnaire à un partage en parts égales.',
      },
      {
        code: 'MATH-CM2-FRAC-02',
        title: 'Comparer une fraction à l’unité (1)',
        description: 'Déterminer si une fraction est inférieure, égale ou supérieure à 1.',
      },
    ],
    lessonDetailed: [
      {
        stepNumber: 1,
        stepType: 'definition',
        title: '1. Numérateur et dénominateur',
        content:
          'Une fraction s’écrit avec deux nombres séparés par une barre. Le **dénominateur** (en bas) indique en combien de parts égales on partage l’unité. Le **numérateur** (en haut) indique combien de parts on prend.',
        simplified:
          'En bas = en combien je coupe le gâteau. En haut = combien de parts je prends !',
      },
      {
        stepNumber: 2,
        stepType: 'comparaison',
        title: '2. Comparer une fraction à 1',
        content:
          'Si le numérateur est égal au dénominateur (ex. 4/4), la fraction vaut **1**. S’il est plus petit (3/4), elle est **inférieure à 1**. S’il est plus grand (5/4), elle est **supérieure à 1**.',
        simplified:
          '4 parts sur 4 = tout le gâteau (1). Moins que 4 = moins d’un gâteau. Plus que 4 = plus d’un gâteau entier !',
      },
    ],
    visualDiagramType: 'fractions',
    workedExamples: [
      {
        title: 'Exemple — Partager une tablette de 8 carreaux',
        statement: 'Sami mange 3 carreaux d’une tablette de 8 carreaux. Quelle fraction reste-t-il ?',
        steps: [
          'La tablette entière contient 8 parts égales : 8/8.',
          'Sami mange 3/8 de la tablette.',
          'Il reste 8 - 3 = 5 parts sur 8, soit 5/8.',
        ],
        conclusion: 'Il reste 5/8 de la tablette.',
      },
    ],
    synthesisSheet: [
      'Les parts d’une fraction doivent toujours être égales.',
      '1/2 se lit « un demi », 1/3 « un tiers », 1/4 « un quart », 1/10 « un dixième ».',
      '1 = 2/2 = 3/3 = 4/4 = 10/10.',
    ],
    revisionPoints: [
      'Manipuler les bandes et disques fractionnaires dans Outils Interactifs pour visualiser les équivalences (1/2 = 2/4).',
    ],
    flashcards: [
      {
        id: 'fc-frac-1',
        front: 'Que représente le nombre du bas dans 3/5 ?',
        back: 'Le dénominateur : l’unité est partagée en 5 parts égales.',
        tip: 'Moyen mnémotechnique : Dénominateur = Dessous.',
      },
      {
        id: 'fc-frac-2',
        front: 'La fraction 7/4 est-elle plus grande ou plus petite que 1 ?',
        back: 'Plus grande que 1, car 7 > 4 (elle vaut 1 + 3/4).',
        tip: 'Compare toujours le haut et le bas.',
      },
    ],
    exercises: [
      {
        id: 'ex-frac-1',
        competencyCode: 'MATH-CM2-FRAC-01',
        difficulty: 'diagnostic',
        prompt: 'On coupe une pizza en 6 parts égales et Lina en prend 2. Quelle fraction a-t-elle prise ?',
        options: ['6/2', '2/6', '2/4', '1/6'],
        correctIndex: 1,
        hint: 'En bas le nombre total de parts (6), en haut le nombre de parts prises (2).',
        explanation: 'Lina prend 2 parts sur 6 parts égales, soit 2/6.',
      },
      {
        id: 'ex-frac-2',
        competencyCode: 'MATH-CM2-FRAC-02',
        difficulty: 'progressif',
        prompt: 'Parmi ces fractions, laquelle est égale à 1 ?',
        options: ['3/5', '5/3', '5/5', '1/5'],
        correctIndex: 2,
        hint: 'Une fraction vaut 1 lorsque toutes les parts sont prises.',
        explanation: '5/5 signifie 5 parts sur 5, soit l’unité complète (1).',
      },
      {
        id: 'ex-frac-3',
        competencyCode: 'MATH-CM2-FRAC-02',
        difficulty: 'evaluation',
        prompt: 'Quelle fraction est strictement supérieure à 1 ?',
        options: ['4/7', '8/8', '9/8', '2/3'],
        correctIndex: 2,
        hint: 'Cherche la fraction dont le numérateur est plus grand que le dénominateur.',
        explanation: '9/8 > 1 car 9 > 8 (c’est 1 + 1/8).',
      },
    ],
    recommendations: {
      ifLow: 'Teste tout de suite le simulateur de disques fractionnaires dans l’onglet Outils Interactifs.',
      ifMedium: 'Bravo, tu progresses ! Compare maintenant des fractions avec la droite numérique.',
      ifHigh: 'Super ! Tu es prêt pour les fractions décimales (dixièmes et centièmes) et l’entrée en 6e.',
    },
  },
  {
    slug: 'term-spe-maths-derivation',
    gradeCode: 'Terminale',
    subjectCode: 'spe-maths',
    title: 'Dérivation, convexité et fonction exponentielle',
    durationMinutes: 50,
    isCompleteContent: true,
    publicationStatus: 'published',
    presentation:
      'Maîtriser les dérivées composées, l’étude de la convexité via la dérivée seconde et la résolution rigoureuse d’équations et d’inéquations avec la fonction exponentielle pour le Baccalauréat.',
    objectives: [
      'Dériver des fonctions composées de la forme e^u(x) et f(ax + b)',
      'Étudier le signe d’une dérivée pour dresser le tableau de variations',
      'Déterminer les intervalles de convexité et les points d’inflexion',
      'Mobiliser les croissances comparées et limites usuelles',
    ],
    competencies: [
      {
        code: 'MATH-TERM-DER-01',
        title: 'Calculer la dérivée d’une fonction composée avec exponentielle',
        description: 'Appliquer (e^u)’ = u’ e^u et les règles de produit/quotient.',
      },
      {
        code: 'MATH-TERM-DER-02',
        title: 'Étudier la convexité et repérer un point d’inflexion',
        description: 'Relier le signe de f’’(x) à la position de la courbe par rapport à ses tangentes.',
      },
    ],
    lessonDetailed: [
      {
        stepNumber: 1,
        stepType: 'formule',
        title: '1. Dérivation composée et exponentielle',
        content:
          'Si u est dérivable sur I, alors la fonction x ↦ e^{u(x)} est dérivable sur I et sa dérivée vaut **u’(x) · e^{u(x)}**. Comme e^{u(x)} > 0 pour tout réel, le signe de la dérivée dépend uniquement du facteur algébrique.',
        simplified:
          'Pour dériver e^(quelque chose), tu dérives ce qu’il y a dans l’exposant et tu multiplies par l’exponentielle intacte !',
      },
      {
        stepNumber: 2,
        stepType: 'convexite',
        title: '2. Convexité et point d’inflexion',
        content:
          'Une fonction deux fois dérivable f est **convexe** sur un intervalle I si f’’(x) ≥ 0 sur I (sa courbe est au-dessus de ses tangentes). Elle présente un **point d’inflexion** lorsque f’’ s’annule en changeant de signe.',
        simplified:
          'f’’ ≥ 0 → courbe souriante (convexe, au-dessus des tangentes). Quand f’’ change de signe → point d’inflexion.',
      },
    ],
    visualDiagramType: 'derivation',
    workedExamples: [
      {
        title: 'Exemple — Variations de f(x) = (2x - 1)e^{-x}',
        statement: 'Déterminer f’(x) et étudier le signe de f’(x) sur ℝ.',
        steps: [
          'On pose u(x) = 2x - 1 (u’(x) = 2) et v(x) = e^{-x} (v’(x) = -e^{-x}).',
          'f’(x) = 2e^{-x} + (2x - 1)(-e^{-x}) = (2 - 2x + 1)e^{-x} = (3 - 2x)e^{-x}.',
          'Comme e^{-x} > 0 sur ℝ, f’(x) a le signe de 3 - 2x.',
          'f est croissante sur ]-∞ ; 3/2] et décroissante sur [3/2 ; +∞[.',
        ],
        conclusion: 'f admet un maximum global en x = 3/2 égal à 2e^{-3/2}.',
      },
    ],
    synthesisSheet: [
      '(e^u)’ = u’ e^u',
      'Toujours factoriser par e^{u(x)} avant d’étudier le signe de f’(x).',
      'Point d’inflexion ⇔ f’’ s’annule ET change de signe.',
    ],
    revisionPoints: [
      'Ne pas oublier le signe négatif lors de la dérivation de e^{-x} ou e^{-0,5x}.',
      'Savoir justifier rigoureusement l’existence d’une solution unique via le Théorème des Valeurs Intermédiaires (TVI).',
    ],
    flashcards: [
      {
        id: 'fc-term-1',
        front: 'Quelle est la dérivée de f(x) = e^{3x - 2} ?',
        back: 'f’(x) = 3e^{3x - 2}',
        tip: 'On multiplie par la dérivée de (3x - 2), qui vaut 3.',
      },
      {
        id: 'fc-term-2',
        front: 'Condition suffisante pour qu’une courbe traverse sa tangente en a ?',
        back: 'f’’(a) = 0 et f’’ change de signe en a (point d’inflexion).',
        tip: 'Si f’’ ne change pas de signe, ce n’est pas un point d’inflexion.',
      },
    ],
    exercises: [
      {
        id: 'ex-term-1',
        competencyCode: 'MATH-TERM-DER-01',
        difficulty: 'diagnostic',
        prompt: 'Quelle est la dérivée de g(x) = e^{-2x} ?',
        options: ['e^{-2x}', '-2e^{-2x}', '-2x e^{-2x}', '2e^{-2x}'],
        correctIndex: 1,
        hint: 'Applique (e^u)’ = u’ e^u avec u(x) = -2x.',
        explanation: 'u’(x) = -2 donc g’(x) = -2e^{-2x}.',
      },
      {
        id: 'ex-term-2',
        competencyCode: 'MATH-TERM-DER-02',
        difficulty: 'progressif',
        prompt: 'Si f’’(x) = (x - 4)e^x, sur quel intervalle f est-elle convexe ?',
        options: ['[-∞ ; 4]', '[4 ; +∞[', 'Sur ℝ tout entier', 'Jamais'],
        correctIndex: 1,
        hint: 'e^x > 0 toujours. Cherche quand x - 4 ≥ 0.',
        explanation: 'f’’(x) ≥ 0 ⇔ x - 4 ≥ 0 ⇔ x ≥ 4. Donc f est convexe sur [4 ; +∞[.',
      },
      {
        id: 'ex-term-3',
        competencyCode: 'MATH-TERM-DER-01',
        difficulty: 'evaluation',
        prompt: 'Soit f(x) = x e^{-x}. Quelle est la valeur exacte de f’(1) ?',
        options: ['0', 'e^{-1}', '-e^{-1}', '2e^{-1}'],
        correctIndex: 0,
        hint: 'Calcule f’(x) = (1 - x)e^{-x} puis remplace x par 1.',
        explanation: 'f’(x) = 1·e^{-x} - x e^{-x} = (1 - x)e^{-x}, donc f’(1) = 0.',
      },
    ],
    recommendations: {
      ifLow: 'Révise les formules de dérivation produit/quotient avant d’aborder les annales de Bac.',
      ifMedium: 'Tu progresses ! Entraîne-toi sur le traceur de courbes interactif dans Outils pour visualiser tangente et convexité.',
      ifHigh: 'Niveau solide ! Lance une simulation chronométrée de Spécialité Maths dans Préparation Examens.',
    },
  },
];

export interface SyllabusStub {
  slug: string;
  gradeCode: string;
  subjectCode: string;
  title: string;
  durationMinutes: number;
  objectives: string[];
}

export const CATALOG_SYLLABUS_STUBS: SyllabusStub[] = [
  { slug: 'cp-francais-sons', gradeCode: 'CP', subjectCode: 'francais', title: 'Décoder les sons complexes et lire des phrases simples', durationMinutes: 20, objectives: ['Associer graphèmes et phonèmes', 'Comprendre une histoire courte'] },
  { slug: 'cp-maths-dizaines', gradeCode: 'CP', subjectCode: 'maths', title: 'Nombres jusqu’à 100 : dizaines et unités', durationMinutes: 25, objectives: ['Grouper par paquets de 10', 'Additionner sans retenue'] },
  { slug: 'ce1-maths-addition', gradeCode: 'CE1', subjectCode: 'maths', title: 'Addition posée avec retenue et problèmes', durationMinutes: 25, objectives: ['Poser correctement unités et dizaines', 'Résoudre un problème à deux étapes'] },
  { slug: 'ce2-francais-accords', gradeCode: 'CE2', subjectCode: 'francais', title: 'Accords dans le groupe nominal et conjugaison au présent', durationMinutes: 30, objectives: ['Accorder déterminant, nom et adjectif', 'Conjuguer les verbes usuels'] },
  { slug: 'cm1-sciences-energie', gradeCode: 'CM1', subjectCode: 'sciences', title: 'Sources d’énergie et transition écologique', durationMinutes: 30, objectives: ['Distinguer énergies renouvelables et fossiles', 'Comprendre les économies d’énergie'] },
  { slug: '6e-maths-symetrie', gradeCode: '6e', subjectCode: 'maths', title: 'Symétrie axiale, médiatrice et figures usuelles', durationMinutes: 35, objectives: ['Construire le symétrique d’une figure', 'Propriétés du losange et du rectangle'] },
  { slug: '5e-histoire-islam-mediterranee', gradeCode: '5e', subjectCode: 'histoire-geo', title: 'La Méditerranée médiévale : échanges et civilisations', durationMinutes: 35, objectives: ['Situer Kairouan, Cordoue et Constantinople', 'Analyser les routes commerciales'] },
  { slug: '3e-maths-thales', gradeCode: '3e', subjectCode: 'maths', title: 'Théorème de Thalès et trigonométrie (Prépa Brevet)', durationMinutes: 45, objectives: ['Calculer des longueurs proportionnelles', 'Maîtriser cos, sin, tan'] },
  { slug: '2nde-ses-marche', gradeCode: 'Seconde', subjectCode: 'ses', title: 'Comment crée-t-on et répartit-on la richesse ?', durationMinutes: 40, objectives: ['Calculer la valeur ajoutée', 'Analyser le PIB et ses limites'] },
  { slug: '1ere-francais-commentaire', gradeCode: 'Première', subjectCode: 'francais', title: 'Méthodologie du commentaire littéraire (EAF)', durationMinutes: 45, objectives: ['Construire une problématique littéraire', 'Rédiger une analyse linéaire'] },
  { slug: 'term-philo-liberte', gradeCode: 'Terminale', subjectCode: 'francais', title: 'Philosophie : La liberté, le devoir et la conscience', durationMinutes: 50, objectives: ['Problématiser un sujet de dissertation', 'Mobiliser Kant, Spinoza et Sartre'] },
];

export interface ExamTrack {
  id: string;
  title: string;
  gradeLabel: string;
  cycle: CycleId;
  durationMinutes: number;
  description: string;
  sampleQuestions: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  revisionCalendar: { week: string; focus: string }[];
}

export const EXAM_TRACKS: ExamTrack[] = [
  {
    id: 'eval-primaire',
    title: 'Évaluations nationales & Entrée en 6e',
    gradeLabel: 'CM1 – CM2',
    cycle: 'primaire',
    durationMinutes: 20,
    description: 'Consolidation de la lecture fluide, du calcul rapide et des fractions avant le passage au collège.',
    sampleQuestions: [
      {
        prompt: 'Un cahier coûte 3,40 DT et un stylo coûte 1,60 DT. Combien paie-t-on pour les deux ?',
        options: ['4,80 DT', '5,00 DT', '5,10 DT', '4,90 DT'],
        correctIndex: 1,
        explanation: '3,40 + 1,60 = 5,00 DT (0,40 + 0,60 = 1,00).',
      },
      {
        prompt: 'Dans la phrase « Les élèves motivés réussissent », quel est le sujet du verbe ?',
        options: ['réussissent', 'motivés', 'Les élèves motivés', 'élèves uniquement'],
        correctIndex: 2,
        explanation: 'Le groupe nominal sujet complet est « Les élèves motivés ».',
      },
    ],
    revisionCalendar: [
      { week: 'Semaine 1', focus: 'Fractions simples et décimales + accords sujet-verbe' },
      { week: 'Semaine 2', focus: 'Problèmes de proportionnalité et lecture de documents' },
    ],
  },
  {
    id: 'brevet',
    title: 'Diplôme National du Brevet (DNB)',
    gradeLabel: '3e',
    cycle: 'college',
    durationMinutes: 30,
    description: 'Entraînement original conforme aux épreuves écrites : Mathématiques, Français, Histoire-Géo-EMC et Sciences.',
    sampleQuestions: [
      {
        prompt: 'Soit f(x) = 3x - 5. Quelle est l’image de 4 par la fonction f ?',
        options: ['7', '12', '-1', '17'],
        correctIndex: 0,
        explanation: 'f(4) = 3 × 4 - 5 = 12 - 5 = 7.',
      },
      {
        prompt: 'Quelle institution garantit l’application des lois et dirige l’administration en France sous la Ve République ?',
        options: ['Le Parlement seul', 'Le Gouvernement (pouvoir exécutif)', 'Le Conseil constitutionnel', 'Les communes'],
        correctIndex: 1,
        explanation: 'Le pouvoir exécutif (Président et Gouvernement) conduit la politique de la Nation et veille à l’exécution des lois.',
      },
    ],
    revisionCalendar: [
      { week: 'S-6 à S-4', focus: 'Pythagore, Thalès, trigonométrie et grammaire du Brevet' },
      { week: 'S-3 à S-1', focus: 'Sujets blancs chronométrés et oral de soutenance' },
    ],
  },
  {
    id: 'eaf',
    title: 'Épreuves Anticipées de Français (EAF)',
    gradeLabel: 'Première',
    cycle: 'lycee',
    durationMinutes: 35,
    description: 'Préparation structurée à l’écrit (commentaire / dissertation) et à l’oral (explication linéaire et grammaire).',
    sampleQuestions: [
      {
        prompt: 'Dans l’analyse d’une subordonnée relative, quel est son rôle habituel ?',
        options: [
          'Compléter un verbe d’action comme COD',
          'Apporter une expansion à un nom antécédent',
          'Exprimer uniquement le temps',
          'Remplacer un adverbe de liaison',
        ],
        correctIndex: 1,
        explanation: 'La proposition subordonnée relative complète un nom (son antécédent) dans la proposition principale.',
      },
      {
        prompt: 'À quel mouvement littéraire du XIXe siècle associe-t-on « Les Fleurs du Mal » de Baudelaire ?',
        options: ['Le Classicisme', 'Les Lumières', 'Passage du Romantisme au Symbolisme / Modernité poétique', 'Le Nouveau Roman'],
        correctIndex: 2,
        explanation: 'Baudelaire incarne la modernité poétique et annonce le Symbolisme tout en héritant du Romantisme.',
      },
    ],
    revisionCalendar: [
      { week: 'Mois 1', focus: 'Fiches œuvres intégrales et maîtrise des procédés stylistiques' },
      { week: 'Mois 2', focus: 'Simulations d’oral en 30 min (lecture, linéaire, grammaire, entretien)' },
    ],
  },
  {
    id: 'baccalaureat',
    title: 'Baccalauréat Général & Épreuves de Spécialité',
    gradeLabel: 'Terminale',
    cycle: 'lycee',
    durationMinutes: 45,
    description: 'Sujets originaux de Spécialité (Maths, Physique-Chimie, SVT, SES, HGGSP), Philosophie et préparation du Grand Oral.',
    sampleQuestions: [
      {
        prompt: 'Pour quelle valeur réelle x l’équation e^{2x} - 5 = 0 a-t-elle une solution ?',
        options: ['x = ln(5) / 2', 'x = 2 ln(5)', 'x = e^5 / 2', 'Aucune solution'],
        correctIndex: 0,
        explanation: 'e^{2x} = 5 ⇔ 2x = ln(5) ⇔ x = ln(5) / 2.',
      },
      {
        prompt: 'Selon Emmanuel Kant, agir par devoir signifie :',
        options: [
          'Obéir à un intérêt personnel caché',
          'Respecter la loi morale par pur respect pour elle, indépendamment des conséquences',
          'Suivre ses inclinations naturelles',
          'Chercher le plaisir maximal',
        ],
        correctIndex: 1,
        explanation: 'Chez Kant, l’impératif catégorique exige que l’action soit accomplie par devoir et non simplement conformément au devoir.',
      },
    ],
    revisionCalendar: [
      { week: 'Mars – Avril', focus: 'Spécialités : épreuves écrites et exercices de synthèse chronométrés' },
      { week: 'Mai – Juin', focus: 'Philosophie (dissertation / explication) et entraînement au Grand Oral' },
    ],
  },
];
