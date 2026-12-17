import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  FlaskConical,
  Globe2,
  Home,
  Languages,
  PlayCircle,
  Sparkles,
  Star,
  Trophy,
  User,
  X,
} from 'lucide-react';

export type CompanionMode = 'boy' | 'girl';

export type SubjectId = 'francais' | 'maths' | 'langues' | 'histgeo' | 'sciences';

export type PeriodId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5';

export type LessonStatus = 'completed' | 'in_progress' | 'to_discover';

export interface CpLesson {
  id: string;
  subjectId: SubjectId;
  periodId: PeriodId;
  title: string;
  duration: string;
  status: LessonStatus;
  progressPercent?: number;
  discoveryText: string;
  discoveryExample: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ProgrammeCPProps {
  companionGender?: CompanionMode;
  onChangeCompanionGender?: (gender: CompanionMode) => void;
  onNavigateHome?: () => void;
  onOpenBadges?: () => void;
  onOpenProfile?: () => void;
  embedded?: boolean;
}

const SUBJECT_TABS: Array<{
  id: SubjectId;
  label: string;
  shortDesc: string;
  Icon: React.FC<{ className?: string }>;
  accentColor: string;
  softBg: string;
  saviTip: string;
  saviaTip: string;
}> = [
  {
    id: 'francais',
    label: 'Français',
    shortDesc: 'Sons, syllabes et lecture',
    Icon: BookOpen,
    accentColor: '#6256D9',
    softBg: 'bg-[#EFEBFD]',
    saviTip: 'Prêt pour découvrir de nouveaux sons et lire tes premières phrases ?',
    saviaTip: 'Aujourd’hui, on assemble les syllabes ensemble pour devenir un champion de lecture !',
  },
  {
    id: 'maths',
    label: 'Mathématiques',
    shortDesc: 'Nombres, calcul et formes',
    Icon: Calculator,
    accentColor: '#FFB84D',
    softBg: 'bg-[#FFF5DF]',
    saviTip: 'Avec les nombres jusqu’à 100 et les petits calculs, tu vas adorer compter !',
    saviaTip: 'Comptons pas à pas avec des cubes et des formes colorées !',
  },
  {
    id: 'langues',
    label: 'Langues (Arabe / Anglais)',
    shortDesc: 'Premiers mots et comptines',
    Icon: Languages,
    accentColor: '#46C7A5',
    softBg: 'bg-[#E8F9F3]',
    saviTip: 'Bonjour, Marhaba, Hello ! Découvrons les mots du quotidien en deux langues.',
    saviaTip: 'Écoute bien les sons en arabe et en anglais : chaque nouveau mot est un jeu !',
  },
  {
    id: 'histgeo',
    label: 'Histoire-Géographie',
    shortDesc: 'Temps et espace (QLM)',
    Icon: Globe2,
    accentColor: '#FF7185',
    softBg: 'bg-[#FFEBEF]',
    saviTip: 'Apprenons à nous repérer dans la semaine, les saisons et notre quartier !',
    saviaTip: 'Explorons la carte de la classe, de la ville et les moments de la journée !',
  },
  {
    id: 'sciences',
    label: 'Sciences',
    shortDesc: 'Vivant, matière et nature',
    Icon: FlaskConical,
    accentColor: '#3B82F6',
    softBg: 'bg-[#EBF3FE]',
    saviTip: 'Observons les plantes, les animaux et l’eau comme de vrais petits chercheurs !',
    saviaTip: 'Pose-toi plein de questions sur la nature : on va mener l’enquête ensemble !',
  },
];

const PERIODS: Array<{ id: PeriodId; label: string; subtitle: string }> = [
  { id: 'P1', label: 'P1 Sept-Oct', subtitle: 'Découverte & bases' },
  { id: 'P2', label: 'P2 Nov-Déc', subtitle: 'Premiers automatismes' },
  { id: 'P3', label: 'P3 Jan-Fév', subtitle: 'Lecture & calculs' },
  { id: 'P4', label: 'P4 Mar-Avr', subtitle: 'Approfondissement' },
  { id: 'P5', label: 'P5 Mai-Juin', subtitle: 'Vers le CE1' },
];

const INITIAL_LESSONS: CpLesson[] = [
  // FRANÇAIS
  {
    id: 'fr-p1-1',
    subjectId: 'francais',
    periodId: 'P1',
    title: 'Les voyelles a, i, o, u, e',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Les voyelles chantent toutes seules et donnent de la voix aux syllabes.',
    discoveryExample: 'a comme ami · i comme île · o comme vélo',
    question: 'Dans le mot « vélo », quelle voyelle entends-tu à la fin ?',
    options: ['[a]', '[o]', '[u]'],
    correctIndex: 1,
    explanation: 'Bravo ! À la fin de « vé-lo », on entend bien le son [o].',
  },
  {
    id: 'fr-p1-2',
    subjectId: 'francais',
    periodId: 'P1',
    title: 'Assembler les syllabes ma, la, ri',
    duration: '6 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Quand une consonne et une voyelle se donnent la main, elles forment une syllabe.',
    discoveryExample: 'm + a = ma · l + i = li · r + a = ra',
    question: 'Quelle syllabe obtient-on en unissant « l » et « a » ?',
    options: ['la', 'li', 'lo'],
    correctIndex: 0,
    explanation: 'Super ! « l » + « a » forme la syllabe « la », comme dans « lavabo ».',
  },
  {
    id: 'fr-p1-3',
    subjectId: 'francais',
    periodId: 'P1',
    title: 'Le son [ou] avec le loup',
    duration: '8 min',
    status: 'in_progress',
    progressPercent: 60,
    discoveryText: 'Les lettres « o » et « u » ensemble font un nouveau son : [ou].',
    discoveryExample: 'l + ou = lou (loup) · p + ou = pou (poule)',
    question: 'Dans quel mot entends-tu le son [ou] ?',
    options: ['soleil', 'hibou', 'tapis'],
    correctIndex: 1,
    explanation: 'Exact ! Dans « hi-bou », on entend et on voit « ou ».',
  },
  {
    id: 'fr-p2-1',
    subjectId: 'francais',
    periodId: 'P2',
    title: 'Le son [on] de ballon',
    duration: '6 min',
    status: 'in_progress',
    progressPercent: 45,
    discoveryText: 'Le « o » suivi du « n » chante [on], comme dans ballon ou mouton.',
    discoveryExample: 'b + on = bon · m + ou + t + on = mouton',
    question: 'Complète le mot : un ball__ rouge.',
    options: ['on', 'ou', 'oi'],
    correctIndex: 0,
    explanation: 'Bien vu ! « un ballon » s’écrit avec « on ».',
  },
  {
    id: 'fr-p2-2',
    subjectId: 'francais',
    periodId: 'P2',
    title: 'Lire une petite phrase',
    duration: '8 min',
    status: 'to_discover',
    discoveryText: 'Une phrase commence par une majuscule et se termine par un point.',
    discoveryExample: 'Le chat dort sur le tapis.',
    question: 'Par quoi commence toujours une phrase écrite ?',
    options: ['Une minuscule', 'Une majuscule', 'Un chiffre'],
    correctIndex: 1,
    explanation: 'Parfait ! Une phrase commence toujours par une majuscule.',
  },
  {
    id: 'fr-p3-1',
    subjectId: 'francais',
    periodId: 'P3',
    title: 'Le son [oi] comme oiseau',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Les lettres « o » et « i » ensemble chantent [oi].',
    discoveryExample: 'oi + s + eau = oiseau · r + oi = roi',
    question: 'Quel mot contient le son [oi] ?',
    options: ['étoile', 'bateau', 'nuage'],
    correctIndex: 0,
    explanation: 'Gagné ! On entend [oi] dans « é-toi-le ».',
  },
  {
    id: 'fr-p4-1',
    subjectId: 'francais',
    periodId: 'P4',
    title: 'Le son [in] de lapin',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: '« in » et « ain » chantent [in], comme dans lapin ou pain.',
    discoveryExample: 'l + a + p + in = lapin · m + ain = main',
    question: 'Trouve le mot où l’on entend [in].',
    options: ['jardin', 'table', 'pomme'],
    correctIndex: 0,
    explanation: 'Bravo ! « jar-din » se termine bien par le son [in].',
  },
  {
    id: 'fr-p5-1',
    subjectId: 'francais',
    periodId: 'P5',
    title: 'Comprendre une histoire courte',
    duration: '8 min',
    status: 'to_discover',
    discoveryText: 'Pour bien comprendre un texte, on repère qui agit, où et quand.',
    discoveryExample: 'Inès cueille des oranges dans le jardin.',
    question: 'Dans « Inès cueille des oranges dans le jardin », où est Inès ?',
    options: ['À la plage', 'Dans le jardin', 'À l’école'],
    correctIndex: 1,
    explanation: 'Excellent ! Tu sais repérer le lieu dans une histoire.',
  },

  // MATHÉMATIQUES
  {
    id: 'ma-p1-1',
    subjectId: 'maths',
    periodId: 'P1',
    title: 'Les nombres jusqu’à 10',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'On peut compter sur ses doigts ou avec des jetons de 1 jusqu’à 10.',
    discoveryExample: '7 est juste avant 8 et juste après 6.',
    question: 'Quel nombre vient juste après 8 ?',
    options: ['7', '9', '10'],
    correctIndex: 1,
    explanation: 'Bravo ! Après 8 vient 9.',
  },
  {
    id: 'ma-p1-2',
    subjectId: 'maths',
    periodId: 'P1',
    title: 'Comparer deux quantités',
    duration: '6 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Comparer, c’est trouver quel groupe en a le plus ou le moins.',
    discoveryExample: '9 billes, c’est plus que 5 billes.',
    question: 'Quel est le plus grand nombre entre 6 et 10 ?',
    options: ['6', '10', 'Ils sont égaux'],
    correctIndex: 1,
    explanation: 'Parfait ! 10 est plus grand que 6.',
  },
  {
    id: 'ma-p1-3',
    subjectId: 'maths',
    periodId: 'P1',
    title: 'Les nombres jusqu’à 20',
    duration: '8 min',
    status: 'in_progress',
    progressPercent: 55,
    discoveryText: 'Entre 11 et 19, on a une dizaine (10) plus quelques unités.',
    discoveryExample: '14 = 10 + 4 (une boîte de 10 et 4 jetons).',
    question: 'Combien font 10 + 5 ?',
    options: ['14', '15', '16'],
    correctIndex: 1,
    explanation: 'Super ! Une dizaine et 5 unités font 15.',
  },
  {
    id: 'ma-p2-1',
    subjectId: 'maths',
    periodId: 'P2',
    title: 'Additionner avec les doubles',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Un double, c’est ajouter deux fois le même nombre.',
    discoveryExample: '3 + 3 = 6 · 5 + 5 = 10',
    question: 'Quel est le double de 4 (4 + 4) ?',
    options: ['6', '8', '9'],
    correctIndex: 1,
    explanation: 'Exact ! 4 + 4 = 8.',
  },
  {
    id: 'ma-p2-2',
    subjectId: 'maths',
    periodId: 'P2',
    title: 'Reconnaître carré, triangle, cercle',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Un triangle a 3 côtés, un carré a 4 côtés égaux, un cercle est tout rond.',
    discoveryExample: 'Une part de pizza ressemble à un triangle !',
    question: 'Combien de côtés a un triangle ?',
    options: ['3 côtés', '4 côtés', '5 côtés'],
    correctIndex: 0,
    explanation: 'Bravo ! Le mot « tri-angle » veut dire 3 angles et 3 côtés.',
  },
  {
    id: 'ma-p3-1',
    subjectId: 'maths',
    periodId: 'P3',
    title: 'Dizaines et unités jusqu’à 59',
    duration: '8 min',
    status: 'to_discover',
    discoveryText: 'Dans un nombre à deux chiffres, le premier indique les dizaines (paquets de 10).',
    discoveryExample: '34 = 3 paquets de 10 + 4 unités',
    question: 'Dans 42, combien y a-t-il de dizaines ?',
    options: ['2 dizaines', '4 dizaines', '6 dizaines'],
    correctIndex: 1,
    explanation: 'Très bien ! Dans 42, le chiffre 4 représente 4 paquets de 10.',
  },
  {
    id: 'ma-p4-1',
    subjectId: 'maths',
    periodId: 'P4',
    title: 'Soustraire de petits nombres',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Soustraire, c’est enlever une quantité pour savoir ce qu’il reste.',
    discoveryExample: '9 crayons - 3 crayons = 6 crayons',
    question: 'Sami a 8 billes et en donne 2. Combien lui en reste-t-il ?',
    options: ['5 billes', '6 billes', '10 billes'],
    correctIndex: 1,
    explanation: 'Exact ! 8 - 2 = 6 billes.',
  },
  {
    id: 'ma-p5-1',
    subjectId: 'maths',
    periodId: 'P5',
    title: 'Les nombres jusqu’à 100',
    duration: '8 min',
    status: 'to_discover',
    discoveryText: 'Soixante-dix, quatre-vingts, quatre-vingt-dix : on assemble jusqu’à 100 !',
    discoveryExample: '99 + 1 = 100 (10 dizaines)',
    question: 'Quel nombre vient juste après 99 ?',
    options: ['90', '100', '101'],
    correctIndex: 1,
    explanation: 'Bravo ! 99 + 1 donne 100, la centaine !',
  },

  // LANGUES (Arabe / Anglais)
  {
    id: 'lg-p1-1',
    subjectId: 'langues',
    periodId: 'P1',
    title: 'Dire bonjour en arabe et anglais',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Saluer avec le sourire ouvre toutes les portes !',
    discoveryExample: 'Arabe : مرحبا (Marhaba) · Anglais : Hello !',
    question: 'Comment dit-on « Bonjour » en anglais ?',
    options: ['Goodbye', 'Hello', 'Thank you'],
    correctIndex: 1,
    explanation: 'Super ! On dit « Hello » en anglais et « Marhaba » en arabe.',
  },
  {
    id: 'lg-p1-2',
    subjectId: 'langues',
    periodId: 'P1',
    title: 'Compter de 1 à 5 en anglais',
    duration: '5 min',
    status: 'in_progress',
    progressPercent: 50,
    discoveryText: 'One, two, three, four, five : amusons-nous à compter en rythme.',
    discoveryExample: '1 = One · 2 = Two · 3 = Three · 4 = Four · 5 = Five',
    question: 'Que signifie le mot anglais « Three » ?',
    options: ['2', '3', '5'],
    correctIndex: 1,
    explanation: 'Parfait ! One (1), Two (2), Three (3) !',
  },
  {
    id: 'lg-p2-1',
    subjectId: 'langues',
    periodId: 'P2',
    title: 'Les couleurs en anglais & arabe',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Découvre le nom des couleurs qui nous entourent.',
    discoveryExample: 'Blue (أزرق) · Red (أحمر) · Yellow (أصفر)',
    question: 'Quelle couleur correspond à « Red » ?',
    options: ['Bleu', 'Rouge', 'Vert'],
    correctIndex: 1,
    explanation: 'Bravo ! « Red » veut dire rouge.',
  },
  {
    id: 'lg-p3-1',
    subjectId: 'langues',
    periodId: 'P3',
    title: 'Les jours en arabe (أيام الأسبوع)',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'En arabe, les jours suivent un ordre facile à retenir.',
    discoveryExample: 'الإثنين (Lundi) · الثلاثاء (Mardi)',
    question: 'Que signifie « Shoukran » (شكراً) ?',
    options: ['Bonjour', 'Merci', 'Au revoir'],
    correctIndex: 1,
    explanation: 'Très bien ! « Shoukran » signifie merci.',
  },
  {
    id: 'lg-p4-1',
    subjectId: 'langues',
    periodId: 'P4',
    title: 'Les animaux en chanson',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Apprends le nom des animaux familiers.',
    discoveryExample: 'Cat (chat / قط) · Dog (chien / كلب)',
    question: 'Comment appelle-t-on le chat en anglais ?',
    options: ['Cat', 'Bird', 'Fish'],
    correctIndex: 0,
    explanation: 'Gagné ! Le chat s’appelle « Cat ».',
  },
  {
    id: 'lg-p5-1',
    subjectId: 'langues',
    periodId: 'P5',
    title: 'Se présenter simplement',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Dire son prénom et son âge en deux langues.',
    discoveryExample: 'My name is... · اسمي...',
    question: 'Que veut dire « My name is Savia » ?',
    options: ['J’ai 6 ans', 'Je m’appelle Savia', 'J’aime lire'],
    correctIndex: 1,
    explanation: 'Bravo ! Tu sais te présenter en anglais !',
  },

  // HISTOIRE-GÉOGRAPHIE (Questionner le monde)
  {
    id: 'hg-p1-1',
    subjectId: 'histgeo',
    periodId: 'P1',
    title: 'Les moments de la journée',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Chaque journée est rythmée par le matin, le midi, l’après-midi et le soir.',
    discoveryExample: 'Le matin, je vais à l’école ; le soir, je dors.',
    question: 'À quel moment de la journée se lève-t-on pour aller en classe ?',
    options: ['Le matin', 'La nuit', 'À minuit'],
    correctIndex: 0,
    explanation: 'Exact ! Le matin marque le début de la journée d’école.',
  },
  {
    id: 'hg-p1-2',
    subjectId: 'histgeo',
    periodId: 'P1',
    title: 'Se repérer dans la classe',
    duration: '6 min',
    status: 'in_progress',
    progressPercent: 70,
    discoveryText: 'Devant, derrière, à gauche, à droite : ces mots indiquent où sont les objets.',
    discoveryExample: 'Le tableau est devant les tables des élèves.',
    question: 'Pour décrire la position d’un cahier posé sur la table, on dit qu’il est...',
    options: ['sur la table', 'sous la chaise', 'dans la cour'],
    correctIndex: 0,
    explanation: 'Bravo ! « sur » indique que le cahier est posé au-dessus de la table.',
  },
  {
    id: 'hg-p2-1',
    subjectId: 'histgeo',
    periodId: 'P2',
    title: 'Les 7 jours de la semaine',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'La semaine tourne en boucle avec toujours les 7 mêmes jours.',
    discoveryExample: 'Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.',
    question: 'Quel jour vient juste après mercredi ?',
    options: ['Mardi', 'Jeudi', 'Samedi'],
    correctIndex: 1,
    explanation: 'Super ! Après mercredi vient toujours jeudi.',
  },
  {
    id: 'hg-p3-1',
    subjectId: 'histgeo',
    periodId: 'P3',
    title: 'Les 4 saisons de l’année',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Printemps, été, automne, hiver changent la météo et la nature.',
    discoveryExample: 'En été il fait très chaud, en automne les feuilles tombent.',
    question: 'Pendant quelle saison fait-il le plus chaud en Tunisie ?',
    options: ['L’hiver', 'L’été', 'L’automne'],
    correctIndex: 1,
    explanation: 'Oui ! L’été est la saison la plus chaude et ensoleillée.',
  },
  {
    id: 'hg-p4-1',
    subjectId: 'histgeo',
    periodId: 'P4',
    title: 'Le plan de mon école',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Un plan est un dessin vu d’en haut qui aide à retrouver les salles.',
    discoveryExample: 'Sur le plan, un rectangle peut représenter ta salle de classe.',
    question: 'Comment regarde-t-on un endroit pour dessiner son plan ?',
    options: ['D’en haut', 'De côté', 'Les yeux fermés'],
    correctIndex: 0,
    explanation: 'Parfait ! Un plan montre les lieux vus d’en haut.',
  },
  {
    id: 'hg-p5-1',
    subjectId: 'histgeo',
    periodId: 'P5',
    title: 'Hier, aujourd’hui, demain',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Le passé est déjà arrivé, le présent c’est maintenant, le futur arrive après.',
    discoveryExample: 'Hier c’était le passé ; demain sera le futur.',
    question: 'Le mot « demain » désigne...',
    options: ['Le passé', 'Le futur', 'L’année dernière'],
    correctIndex: 1,
    explanation: 'Excellent ! « Demain » parle de ce qui va arriver dans le futur.',
  },

  // SCIENCES
  {
    id: 'sc-p1-1',
    subjectId: 'sciences',
    periodId: 'P1',
    title: 'Les 5 sens pour observer',
    duration: '5 min',
    status: 'completed',
    progressPercent: 100,
    discoveryText: 'Nos yeux, oreilles, nez, langue et mains nous renseignent sur le monde.',
    discoveryExample: 'La vue sert à lire · L’ouïe sert à écouter de la musique.',
    question: 'Avec quel organe perçoit-on les sons ?',
    options: ['Les yeux', 'Les oreilles', 'Le nez'],
    correctIndex: 1,
    explanation: 'Bravo ! Ce sont nos oreilles qui captent les sons.',
  },
  {
    id: 'sc-p1-2',
    subjectId: 'sciences',
    periodId: 'P1',
    title: 'Vivant ou non vivant ?',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Un être vivant naît, grandit, se nourrit et respire.',
    discoveryExample: 'Un olivier et un chat sont vivants ; un caillou est non vivant.',
    question: 'Lequel de ces éléments est un être vivant ?',
    options: ['Un vélo', 'Un arbre', 'Une règle'],
    correctIndex: 1,
    explanation: 'Exact ! Un arbre naît d’une graine, boit de l’eau et grandit.',
  },
  {
    id: 'sc-p2-1',
    subjectId: 'sciences',
    periodId: 'P2',
    title: 'Comment pousse une graine ?',
    duration: '7 min',
    status: 'in_progress',
    progressPercent: 40,
    discoveryText: 'Pour germer et grandir, une graine a besoin d’eau et de lumière.',
    discoveryExample: 'Graine + eau + terre + soleil = une jeune pousse !',
    question: 'De quoi une plante a-t-elle besoin pour vivre ?',
    options: ['De bonbons', 'D’eau et de lumière', 'De plastique'],
    correctIndex: 1,
    explanation: 'Très bien ! Sans eau ni lumière, la plante ne peut pas grandir.',
  },
  {
    id: 'sc-p3-1',
    subjectId: 'sciences',
    periodId: 'P3',
    title: 'L’eau liquide et la glace',
    duration: '7 min',
    status: 'to_discover',
    discoveryText: 'Quand il fait très froid, l’eau liquide gèle et devient de la glace solide.',
    discoveryExample: 'Au congélateur, l’eau se transforme en glaçons.',
    question: 'Que devient l’eau liquide quand on la met au congélateur ?',
    options: ['De la glace solide', 'De la vapeur chaude', 'Du sable'],
    correctIndex: 0,
    explanation: 'Bravo ! Le froid transforme l’eau liquide en glace solide.',
  },
  {
    id: 'sc-p4-1',
    subjectId: 'sciences',
    periodId: 'P4',
    title: 'Bien manger et bouger',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Des repas variés, de l’eau et du sommeil donnent de l’énergie pour la journée.',
    discoveryExample: 'Les fruits et légumes apportent des vitamines.',
    question: 'Quelle boisson est la meilleure pour bien s’hydrater chaque jour ?',
    options: ['L’eau', 'Le soda sucré', 'La sauce tomate'],
    correctIndex: 0,
    explanation: 'Parfait ! L’eau est indispensable à notre corps.',
  },
  {
    id: 'sc-p5-1',
    subjectId: 'sciences',
    periodId: 'P5',
    title: 'Trier et protéger la nature',
    duration: '6 min',
    status: 'to_discover',
    discoveryText: 'Jeter les déchets dans les bonnes poubelles protège les plages et les forêts.',
    discoveryExample: 'Le papier, le verre et le plastique peuvent être recyclés.',
    question: 'Pourquoi trie-t-on le papier et le plastique ?',
    options: ['Pour les recycler et protéger la Terre', 'Pour les perdre', 'Pour faire du bruit'],
    correctIndex: 0,
    explanation: 'Super ! Recycler permet de protéger notre planète.',
  },
];

export const ProgrammeCP: React.FC<ProgrammeCPProps> = ({
  companionGender: controlledGender,
  onChangeCompanionGender,
  onNavigateHome,
  onOpenBadges,
  onOpenProfile,
  embedded = false,
}) => {
  const [localGender, setLocalGender] = useState<CompanionMode>('boy');
  const activeGender = controlledGender ?? localGender;

  const setGender = (next: CompanionMode) => {
    setLocalGender(next);
    onChangeCompanionGender?.(next);
  };

  const [activeNav, setActiveNav] = useState<'cp' | 'badges' | 'profile'>('cp');
  const [activeSubject, setActiveSubject] = useState<SubjectId>('francais');
  const [activePeriod, setActivePeriod] = useState<PeriodId>('P1');
  const [points, setPoints] = useState<number>(820);
  const [lessons, setLessons] = useState<CpLesson[]>(INITIAL_LESSONS);

  // Interactive Lesson Modal state
  const [selectedLesson, setSelectedLesson] = useState<CpLesson | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'retry'>('idle');
  const [bonusClaimedIds, setBonusClaimedIds] = useState<Record<string, boolean>>({});

  const isGirl = activeGender === 'girl';
  const mascotName = isGirl ? 'Savia' : 'Savi';
  const studentSampleName = isGirl ? 'Selima' : 'Youssef';
  const mascotAvatar = isGirl
    ? '/assets/savi/savia_girl_avatar_hd.png'
    : '/assets/savi/savi_avatar_hd.png';
  const mascotPortrait = isGirl
    ? '/src/assets/images/savia_girl_hd_1797539605047.jpg'
    : '/src/assets/images/savi_boy_hd_1797539604932.jpg';

  const currentSubjectMeta = useMemo(
    () => SUBJECT_TABS.find((s) => s.id === activeSubject) || SUBJECT_TABS[0],
    [activeSubject],
  );

  const visibleLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === activeSubject && l.periodId === activePeriod),
    [lessons, activeSubject, activePeriod],
  );

  const completedCount = useMemo(
    () => lessons.filter((l) => l.status === 'completed').length,
    [lessons],
  );
  const totalCount = lessons.length;
  const globalPercent = Math.max(42, Math.round((completedCount / totalCount) * 100));
  const badgesCount = 3 + Object.keys(bonusClaimedIds).length;

  const openLessonModal = (lesson: CpLesson) => {
    setSelectedLesson(lesson);
    setPickedOption(null);
    setQuizFeedback('idle');
  };

  const handleValidateAnswer = () => {
    if (!selectedLesson || pickedOption === null) return;
    if (pickedOption === selectedLesson.correctIndex) {
      setQuizFeedback('correct');
      if (!bonusClaimedIds[selectedLesson.id]) {
        setPoints((prev) => prev + 10);
        setBonusClaimedIds((prev) => ({ ...prev, [selectedLesson.id]: true }));
      }
      setLessons((prev) =>
        prev.map((item) =>
          item.id === selectedLesson.id
            ? { ...item, status: 'completed', progressPercent: 100 }
            : item,
        ),
      );
    } else {
      setQuizFeedback('retry');
    }
  };

  return (
    <div
      className={`${embedded ? '' : 'min-h-screen'} bg-[#F5F3EC] text-[#1E1B3A] font-sans`}
      style={{ fontFamily: 'Nunito, sans-serif' }}
    >
      {/* 1. TOP HEADER (shown in standalone mode) */}
      {!embedded && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#6256D9]/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
            {/* SAVIA Logo with golden star */}
            <button
              type="button"
              onClick={() => {
                setActiveNav('cp');
                onNavigateHome?.();
              }}
              className="inline-flex items-center gap-2 cursor-pointer"
              aria-label="SAVIA Accueil"
            >
              <svg
                viewBox="0 0 185 64"
                className="h-9 w-auto"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M124 3L126.4 8.2L132 8.9L127.8 12.7L129 18.2L124 15.3L119 18.2L120.2 12.7L116 8.9L121.6 8.2L124 3Z"
                  fill="#FFB84D"
                />
                <text
                  x="4"
                  y="46"
                  fill="#6256D9"
                  fontFamily="Fredoka, Nunito, sans-serif"
                  fontWeight="700"
                  fontSize="40"
                >
                  SAVIA
                </text>
                <path
                  d="M18 54C56 48 118 48 158 54"
                  stroke="#FFB84D"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* Simple Navigation */}
            <nav className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm font-bold">
              <button
                type="button"
                onClick={() => {
                  if (onNavigateHome) onNavigateHome();
                  else setActiveNav('cp');
                }}
                className="px-3 py-1.5 rounded-full text-[#1E1B3A]/75 hover:text-[#6256D9] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Accueil</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('cp')}
                className={`px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer ${
                  activeNav === 'cp'
                    ? 'bg-[#6256D9] text-white shadow-sm'
                    : 'text-[#1E1B3A]/75 hover:text-[#6256D9]'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Programme CP</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenBadges) onOpenBadges();
                  else setActiveNav('badges');
                }}
                className={`px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer ${
                  activeNav === 'badges'
                    ? 'bg-[#FFB84D] text-[#1E1B3A]'
                    : 'text-[#1E1B3A]/75 hover:text-[#6256D9]'
                }`}
              >
                <Award className="w-4 h-4" />
                <span className="hidden sm:inline">Mes badges</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenProfile) onOpenProfile();
                  else setActiveNav('profile');
                }}
                className={`px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 cursor-pointer ${
                  activeNav === 'profile'
                    ? 'bg-[#46C7A5] text-white'
                    : 'text-[#1E1B3A]/75 hover:text-[#6256D9]'
                }`}
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Mon profil</span>
              </button>
            </nav>

            {/* Points Counter + Savi/Savia Toggle */}
            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF5DF] border border-[#FFB84D]/50">
                <Star className="w-4 h-4 text-[#FFB84D] fill-[#FFB84D]" />
                <span
                  className="text-sm font-bold text-[#1E1B3A]"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  {points} pts
                </span>
              </div>

              {/* Mandatory Savi / Savia Selector */}
              <div
                className="inline-flex items-center p-1 rounded-full bg-[#F5F3EC] border border-[#6256D9]/20"
                role="group"
                aria-label="Choisir Savi ou Savia"
              >
                <button
                  type="button"
                  onClick={() => setGender('boy')}
                  className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeGender === 'boy'
                      ? 'bg-[#6256D9] text-white shadow-sm'
                      : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                  }`}
                >
                  <img
                    src="/assets/savi/savi_avatar_hd.png"
                    alt="Savi"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>Savi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGender('girl')}
                  className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeGender === 'girl'
                      ? 'bg-[#FF7185] text-white shadow-sm'
                      : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                  }`}
                >
                  <img
                    src="/assets/savi/savia_girl_avatar_hd.png"
                    alt="Savia"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>Savia</span>
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Compact Header Strip when Embedded inside CurriculumBrowser */}
        {embedded && (
          <div className="p-4 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-[#EFEBFD] text-[#6256D9] text-xs font-bold">
                SAVIA Kids · Programme CP (6–7 ans)
              </span>
              <span className="text-xs font-semibold text-[#1E1B3A]/70">
                5 périodes scolaires · Programme AEFE Tunisie
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF5DF] border border-[#FFB84D]/50">
                <Star className="w-4 h-4 text-[#FFB84D] fill-[#FFB84D]" />
                <span
                  className="text-sm font-bold text-[#1E1B3A]"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  {points} pts
                </span>
              </div>
              <div
                className="inline-flex items-center p-1 rounded-full bg-[#F5F3EC] border border-[#6256D9]/20"
                role="group"
                aria-label="Choisir Savi ou Savia"
              >
                <button
                  type="button"
                  onClick={() => setGender('boy')}
                  className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    activeGender === 'boy'
                      ? 'bg-[#6256D9] text-white shadow-sm'
                      : 'text-[#1E1B3A]/75'
                  }`}
                >
                  <img
                    src="/assets/savi/savi_avatar_hd.png"
                    alt="Savi"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>Savi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGender('girl')}
                  className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    activeGender === 'girl'
                      ? 'bg-[#FF7185] text-white shadow-sm'
                      : 'text-[#1E1B3A]/75'
                  }`}
                >
                  <img
                    src="/assets/savi/savia_girl_avatar_hd.png"
                    alt="Savia"
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>Savia</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BADGES SUB-VIEW (standalone) */}
        {activeNav === 'badges' && !embedded && (
          <section className="p-8 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1
                  className="text-2xl sm:text-3xl font-bold text-[#1E1B3A]"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  Mes badges d’aventure CP
                </h1>
                <p className="text-sm text-[#1E1B3A]/75">
                  Collectionne tes étoiles avec {mascotName} à chaque leçon réussie !
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNav('cp')}
                className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
              >
                Retour au Programme CP
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                {
                  title: 'Lecteur Curieux',
                  desc: 'Premières syllabes et voyelles validées en Français.',
                  unlocked: true,
                  color: '#6256D9',
                },
                {
                  title: 'As des Nombres',
                  desc: 'Les nombres jusqu’à 10 et les formes géométriques réussis.',
                  unlocked: true,
                  color: '#FFB84D',
                },
                {
                  title: 'Explorateur du Temps',
                  desc: 'Moments de la journée et 5 sens maîtrisés.',
                  unlocked: true,
                  color: '#46C7A5',
                },
              ].map((b) => (
                <div
                  key={b.title}
                  className="p-6 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-start gap-4"
                >
                  <div
                    className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 shadow-sm"
                    style={{ color: b.color }}
                  >
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <p
                      className="font-bold text-base text-[#1E1B3A]"
                      style={{ fontFamily: 'Fredoka, sans-serif' }}
                    >
                      {b.title}
                    </p>
                    <p className="text-xs text-[#1E1B3A]/75 mt-1">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PROFILE SUB-VIEW (standalone) */}
        {activeNav === 'profile' && !embedded && (
          <section className="p-8 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm space-y-6 max-w-2xl">
            <div className="flex items-center gap-4">
              <img
                src={mascotAvatar}
                alt={mascotName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-[#6256D9]/30"
              />
              <div>
                <h1
                  className="text-2xl font-bold text-[#1E1B3A]"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  Profil CP · {studentSampleName}
                </h1>
                <p className="text-sm text-[#1E1B3A]/75">
                  Compagnon actif : <strong>{mascotName}</strong> ({isGirl ? 'Mode Fille' : 'Mode Garçon'})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setGender('boy')}
                className={`px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                  activeGender === 'boy'
                    ? 'bg-[#6256D9] text-white'
                    : 'bg-[#F5F3EC] text-[#1E1B3A]'
                }`}
              >
                Garçon connecté → Savi
              </button>
              <button
                type="button"
                onClick={() => setGender('girl')}
                className={`px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                  activeGender === 'girl'
                    ? 'bg-[#FF7185] text-white'
                    : 'bg-[#F5F3EC] text-[#1E1B3A]'
                }`}
              >
                Fille connectée → Savia
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('cp')}
                className="px-5 py-2.5 rounded-full bg-[#46C7A5] text-white text-xs font-bold cursor-pointer"
              >
                Revenir aux leçons CP
              </button>
            </div>
          </section>
        )}

        {/* MAIN PROGRAMME CP VIEW */}
        {(activeNav === 'cp' || embedded) && (
          <>
            {/* 2. PERSONALIZED WELCOME BANNER + DYNAMIC MASCOT BOX */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 p-6 sm:p-8 rounded-3xl bg-white border border-[#6256D9]/15 shadow-sm flex flex-col justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F9F3] text-[#147A5E] text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-[#46C7A5]" />
                      Programme officiel CP · Tunisie
                    </span>
                    <h1
                      className="text-2xl sm:text-4xl font-bold text-[#1E1B3A]"
                      style={{ fontFamily: 'Fredoka, sans-serif' }}
                    >
                      Bonjour {studentSampleName} ! Prêt{isGirl ? 'e' : ''} pour l’aventure CP ?
                    </h1>
                    <p className="text-sm sm:text-base text-[#1E1B3A]/75">
                      {mascotName} est avec toi aujourd’hui pour lire, compter et découvrir le monde
                      pas à pas.
                    </p>
                  </div>
                </div>

                {/* Global CP Progress Bar */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/12 space-y-3">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                    <span className="text-[#1E1B3A]">Progression globale du CP</span>
                    <span
                      className="text-[#46C7A5] font-bold"
                      style={{ fontFamily: 'Fredoka, sans-serif' }}
                    >
                      {globalPercent}% complété
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full bg-[#E8F9F3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#46C7A5] transition-all duration-300"
                      style={{ width: `${globalPercent}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <div className="p-3 rounded-2xl bg-[#EEF0FF] text-center">
                      <p
                        className="text-lg sm:text-xl font-bold text-[#6256D9]"
                        style={{ fontFamily: 'Fredoka, sans-serif' }}
                      >
                        {completedCount} / {totalCount}
                      </p>
                      <p className="text-[11px] sm:text-xs font-bold text-[#1E1B3A]/70">
                        Leçons vues
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#E8F9F3] text-center">
                      <p
                        className="text-lg sm:text-xl font-bold text-[#147A5E]"
                        style={{ fontFamily: 'Fredoka, sans-serif' }}
                      >
                        {completedCount * 3 + Object.keys(bonusClaimedIds).length}
                      </p>
                      <p className="text-[11px] sm:text-xs font-bold text-[#1E1B3A]/70">
                        Exercices réussis
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FFF5DF] text-center">
                      <p
                        className="text-lg sm:text-xl font-bold text-[#B56900]"
                        style={{ fontFamily: 'Fredoka, sans-serif' }}
                      >
                        {badgesCount}
                      </p>
                      <p className="text-[11px] sm:text-xs font-bold text-[#1E1B3A]/70">
                        Badges gagnés
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Savi / Savia Companion Card */}
              <div
                className={`lg:col-span-4 p-6 rounded-3xl border shadow-sm flex flex-col justify-between gap-4 ${
                  isGirl
                    ? 'bg-gradient-to-br from-[#FFF5F7] to-[#FFFFFF] border-[#FF7185]/30'
                    : 'bg-gradient-to-br from-[#F3F1FC] to-[#FFFFFF] border-[#6256D9]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      isGirl
                        ? 'bg-[#FFEBEF] text-[#D94660]'
                        : 'bg-[#EFEBFD] text-[#6256D9]'
                    }`}
                  >
                    {isGirl ? 'Mode Fille · Savia' : 'Mode Garçon · Savi'}
                  </span>
                  <span className="text-xs font-bold text-[#1E1B3A]/60">
                    {currentSubjectMeta.label}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-2xl bg-white border border-[#6256D9]/15 overflow-hidden shrink-0 shadow-sm">
                    <img
                      src={mascotPortrait}
                      alt={`Mascotte ${mascotName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <p
                      className="font-bold text-lg text-[#1E1B3A]"
                      style={{ fontFamily: 'Fredoka, sans-serif' }}
                    >
                      Mot de {mascotName} :
                    </p>
                    <p className="text-xs sm:text-sm text-[#1E1B3A]/80 leading-relaxed font-semibold">
                      « {isGirl ? currentSubjectMeta.saviaTip : currentSubjectMeta.saviTip} »
                    </p>
                  </div>
                </div>

                <p className="text-[11px] font-bold text-[#1E1B3A]/60">
                  Astuce : clique sur une leçon pour tester un mini-défi et gagner +10 pts !
                </p>
              </div>
            </section>

            {/* 3. SUBJECT SELECTOR TABS */}
            <section className="space-y-3">
              <h2
                className="text-xl sm:text-2xl font-bold text-[#1E1B3A]"
                style={{ fontFamily: 'Fredoka, sans-serif' }}
              >
                1. Choisis ta matière
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {SUBJECT_TABS.map((subj) => {
                  const isActive = subj.id === activeSubject;
                  const SubjectIcon = subj.Icon;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => setActiveSubject(subj.id)}
                      className={`p-4 rounded-3xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? 'bg-white border-[#6256D9] shadow-sm -translate-y-0.5'
                          : 'bg-white/80 border-transparent hover:border-[#6256D9]/30 shadow-sm'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl ${subj.softBg} flex items-center justify-center shrink-0`}
                        style={{ color: subj.accentColor }}
                      >
                        <SubjectIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="font-bold text-sm text-[#1E1B3A] leading-tight truncate"
                          style={{ fontFamily: 'Fredoka, sans-serif' }}
                        >
                          {subj.label}
                        </p>
                        <p className="text-[11px] text-[#1E1B3A]/65 truncate">{subj.shortDesc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. 5 SCHOOL PERIODS + LESSON CARDS GRID */}
            <section className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2
                    className="text-xl sm:text-2xl font-bold text-[#1E1B3A]"
                    style={{ fontFamily: 'Fredoka, sans-serif' }}
                  >
                    2. Parcours de l’année · {currentSubjectMeta.label}
                  </h2>
                  <p className="text-sm text-[#1E1B3A]/70">
                    Avance période par période tout au long de l’année de CP.
                  </p>
                </div>

                {/* 5 Period Pills */}
                <div className="flex flex-wrap gap-2">
                  {PERIODS.map((p) => {
                    const active = p.id === activePeriod;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActivePeriod(p.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#6256D9] text-white shadow-sm'
                            : 'bg-white text-[#1E1B3A]/80 border border-[#6256D9]/15 hover:border-[#6256D9]'
                        }`}
                        style={{ fontFamily: 'Fredoka, sans-serif' }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lessons Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleLessons.map((lesson) => {
                  const SubjectIcon = currentSubjectMeta.Icon;
                  const isCompleted = lesson.status === 'completed';
                  const isInProgress = lesson.status === 'in_progress';

                  return (
                    <article
                      key={lesson.id}
                      onClick={() => openLessonModal(lesson)}
                      className="p-6 rounded-3xl bg-white border border-[#6256D9]/12 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5 cursor-pointer"
                    >
                      <div className="space-y-4">
                        {/* Top row: Icon + Status badge */}
                        <div className="flex items-center justify-between gap-3">
                          <div
                            className={`w-12 h-12 rounded-2xl ${currentSubjectMeta.softBg} flex items-center justify-center`}
                            style={{ color: currentSubjectMeta.accentColor }}
                          >
                            <SubjectIcon className="w-6 h-6" />
                          </div>

                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E8F9F3] text-[#147A5E] text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#46C7A5]" />
                              Terminée
                            </span>
                          ) : isInProgress ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFEBFD] text-[#6256D9] text-xs font-bold">
                              <PlayCircle className="w-3.5 h-3.5" />
                              En cours
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFF5DF] text-[#B56900] text-xs font-bold">
                              <Sparkles className="w-3.5 h-3.5 text-[#FFB84D]" />
                              À découvrir
                            </span>
                          )}
                        </div>

                        {/* Title & Duration */}
                        <div>
                          <h3
                            className="text-lg font-bold text-[#1E1B3A] leading-snug mb-1.5"
                            style={{ fontFamily: 'Fredoka, sans-serif' }}
                          >
                            {lesson.title}
                          </h3>
                          <p className="text-xs text-[#1E1B3A]/70 line-clamp-2">
                            {lesson.discoveryText}
                          </p>
                        </div>

                        {/* Progress bar for In Progress lessons */}
                        {isInProgress && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-bold text-[#6256D9]">
                              <span>Avancement</span>
                              <span>{lesson.progressPercent ?? 50}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#EFEBFD] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#6256D9]"
                                style={{ width: `${lesson.progressPercent ?? 50}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer: Duration + Action Button */}
                      <div className="pt-4 border-t border-[#F5F3EC] flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1E1B3A]/60">
                          <Clock className="w-3.5 h-3.5" />
                          {lesson.duration}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLessonModal(lesson);
                          }}
                          className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                            isCompleted
                              ? 'bg-[#E8F9F3] text-[#147A5E] hover:bg-[#d5f3e8]'
                              : isInProgress
                                ? 'bg-[#6256D9] text-white hover:bg-[#5146c4]'
                                : 'bg-[#FFB84D] text-[#1E1B3A] hover:bg-[#f2a835]'
                          }`}
                          style={{ fontFamily: 'Fredoka, sans-serif' }}
                        >
                          <span>
                            {isCompleted ? 'Revoir' : isInProgress ? 'Continuer' : 'Commencer'}
                          </span>
                          {!isCompleted && <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>

      {/* 5. INTERACTIVE LESSON PREVIEW MODAL */}
      {selectedLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1B3A]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cp-lesson-modal-title"
        >
          <div className="w-full max-w-xl rounded-3xl bg-white border border-[#6256D9]/20 shadow-xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-[#6256D9] text-white flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={mascotAvatar}
                  alt={mascotName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border-2 border-white bg-white shrink-0"
                />
                <div>
                  <p className="text-xs font-bold text-[#FFB84D]">
                    {currentSubjectMeta.label} · {selectedLesson.duration}
                  </p>
                  <h3
                    id="cp-lesson-modal-title"
                    className="text-xl font-bold leading-snug"
                    style={{ fontFamily: 'Fredoka, sans-serif' }}
                  >
                    {selectedLesson.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLesson(null)}
                aria-label="Fermer l’aperçu de la leçon"
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Discovery Box */}
              <div className="p-4 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-2">
                <p className="text-xs font-bold text-[#6256D9]">
                  Découverte avec {mascotName}
                </p>
                <p className="text-sm font-semibold text-[#1E1B3A]">
                  {selectedLesson.discoveryText}
                </p>
                <div className="p-3 rounded-xl bg-white border border-[#FFB84D]/40 text-xs sm:text-sm font-bold text-[#1E1B3A]">
                  Exemple : {selectedLesson.discoveryExample}
                </div>
              </div>

              {/* Quick QCM Question */}
              <div className="space-y-3">
                <p
                  className="font-bold text-base text-[#1E1B3A]"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  Mini-défi (+10 pts) : {selectedLesson.question}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {selectedLesson.options.map((opt, idx) => {
                    const selected = pickedOption === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setPickedOption(idx);
                          setQuizFeedback('idle');
                        }}
                        className={`p-3.5 rounded-2xl border-2 text-left text-sm font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#EFEBFD] border-[#6256D9] text-[#1E1B3A]'
                            : 'bg-[#F5F3EC] border-transparent hover:border-[#6256D9]/35 text-[#1E1B3A]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mascot Commented Feedback */}
              {quizFeedback === 'correct' && (
                <div className="p-4 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5] flex items-center gap-3">
                  <img
                    src={mascotAvatar}
                    alt={mascotName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-white shrink-0"
                  />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold text-[#147A5E]">
                      {mascotName} te félicite ! +10 pts gagnés ⭐
                    </p>
                    <p className="text-[#1E1B3A] font-semibold">{selectedLesson.explanation}</p>
                  </div>
                </div>
              )}

              {quizFeedback === 'retry' && (
                <div className="p-4 rounded-2xl bg-[#FFEBEF] border border-[#FF7185] flex items-center gap-3">
                  <img
                    src={mascotAvatar}
                    alt={mascotName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-white shrink-0"
                  />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold text-[#B91C3B]">{mascotName} t’encourage :</p>
                    <p className="text-[#1E1B3A] font-semibold">
                      Presque ! Relis bien l’exemple au-dessus et essaie une autre réponse.
                    </p>
                  </div>
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedLesson(null)}
                  className="px-5 py-2.5 rounded-full bg-[#F5F3EC] hover:bg-[#ebe7db] text-[#1E1B3A] text-xs font-bold cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  disabled={pickedOption === null}
                  onClick={handleValidateAnswer}
                  className="px-6 py-2.5 rounded-full bg-[#46C7A5] hover:bg-[#38b594] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  Valider ma réponse
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProgrammeCP;
