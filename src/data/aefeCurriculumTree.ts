import type { MascotTierId } from './saviaTiers.ts';

export type AefeCycleName = 'Cycle 2' | 'Cycle 3' | 'Cycle 4' | 'Lycée';

export interface AefeChapterRef {
  id: string;
  title: string;
  periodOrTheme: string;
  keyNotions: string[];
}

export interface AefeSubjectTree {
  subjectCode: string;
  subjectLabel: string;
  track: 'tronc_commun' | 'specialite';
  chapters: AefeChapterRef[];
}

export interface AefeLevelTree {
  level_id: string;
  gradeCode: string;
  level_label: string;
  cycle: AefeCycleName;
  tierId: MascotTierId;
  exam: string | null;
  mascot_context: {
    savi: string;
    savia: string;
    tone: string;
  };
  subjects: AefeSubjectTree[];
}

export const AEFE_CURRICULUM_TREE: AefeLevelTree[] = [
  {
    level_id: 'ce1',
    gradeCode: 'CE1',
    level_label: 'CE1 — Cours Élémentaire 1',
    cycle: 'Cycle 2',
    tierId: 'explorer',
    exam: null,
    mascot_context: {
      savi: 'Savi accompagne l’élève pas à pas avec des consignes courtes, audio-guidées et des étoiles d’encouragement.',
      savia: 'Savia accompagne l’élève pas à pas avec bienveillance, images claires et défis doux sans chronomètre.',
      tone: 'Ludique, rassurant, très imagé (palier Explorateur)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce1-fr-1', title: 'Lecture fluide et compréhension de récits', periodOrTheme: 'Période 1–2', keyNotions: ['Sons complexes', 'Idée principale', 'Personnages'] },
          { id: 'ce1-fr-2', title: 'La phrase, la ponctuation et les types de phrases', periodOrTheme: 'Période 2', keyNotions: ['Majuscule et point', 'Phrase interrogative', 'Négation'] },
          { id: 'ce1-fr-3', title: 'Classes de mots : nom, déterminant, verbe, adjectif', periodOrTheme: 'Période 3–4', keyNotions: ['Genre et nombre', 'Accords simples', 'Sujet du verbe'] },
          { id: 'ce1-fr-4', title: 'Conjugaison : présent, futur et passé composé (être, avoir, -er)', periodOrTheme: 'Période 3–5', keyNotions: ['Terminaisons régulières', 'Auxiliaires', 'Temps du récit'] },
          { id: 'ce1-fr-5', title: 'Production d’écrits courts et orthographe lexicale', periodOrTheme: 'Toute l’année', keyNotions: ['Écrire 5 phrases cohérentes', 'Lettres muettes', 'Mots invariables'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce1-ma-1', title: 'Nombres entiers jusqu’à 1 000 : unités, dizaines, centaines', periodOrTheme: 'Période 1–2', keyNotions: ['Décomposition', 'Comparaison', 'Droite graduée'] },
          { id: 'ce1-ma-2', title: 'Addition et soustraction posées avec et sans retenue', periodOrTheme: 'Période 2–3', keyNotions: ['Calcul réfléchi', 'Technique opératoire', 'Vérification'] },
          { id: 'ce1-ma-3', title: 'Sens de la multiplication et tables (2, 3, 4, 5, 10)', periodOrTheme: 'Période 3–4', keyNotions: ['Addition réitérée', 'Quadrillages', 'Doubles et moitiés'] },
          { id: 'ce1-ma-4', title: 'Grandeurs et mesures : longueur (cm, m), masse, heure et monnaie', periodOrTheme: 'Période 4', keyNotions: ['Règle graduée', 'Heures et demi-heures', 'Rendre la monnaie'] },
          { id: 'ce1-ma-5', title: 'Géométrie : alignement, angle droit, carré, rectangle et triangle', periodOrTheme: 'Période 5', keyNotions: ['Équerre', 'Symétrie axiale simple', 'Solides usuels'] },
        ],
      },
      {
        subjectCode: 'questionner',
        subjectLabel: 'Questionner le monde',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce1-qm-1', title: 'Le vivant : besoins des plantes, animaux et croissance', periodOrTheme: 'Thème 1', keyNotions: ['Germination', 'Alimentation', 'Hygiène et santé'] },
          { id: 'ce1-qm-2', title: 'La matière : états de l’eau et thermomètre', periodOrTheme: 'Thème 2', keyNotions: ['Solide / liquide', 'Fusion', 'Solidification'] },
          { id: 'ce1-qm-3', title: 'Se repérer dans le temps : semaine, mois, saisons et générations', periodOrTheme: 'Thème 3', keyNotions: ['Calendrier', 'Frise simple', 'Hier / aujourd’hui'] },
          { id: 'ce1-qm-4', title: 'Se repérer dans l’espace : plan de la classe, quartier et pays', periodOrTheme: 'Thème 4', keyNotions: ['Plan et maquette', 'Tunisie et Méditerranée', 'Points cardinaux'] },
        ],
      },
      {
        subjectCode: 'langues',
        subjectLabel: 'Langues vivantes (Anglais / Arabe)',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce1-lv-1', title: 'Se présenter, saluer et exprimer ses goûts', periodOrTheme: 'Module 1', keyNotions: ['Hello / My name is', 'Formules de politesse', 'Écoute active'] },
          { id: 'ce1-lv-2', title: 'Nombres jusqu’à 20, couleurs et fournitures scolaires', periodOrTheme: 'Module 2', keyNotions: ['Vocabulaire de classe', 'Comptines', 'Consignes orales'] },
          { id: 'ce1-lv-3', title: 'La famille, les animaux et les jours de la semaine', periodOrTheme: 'Module 3', keyNotions: ['Lexique familial', 'Questions simples', 'Dialogue court'] },
          { id: 'ce1-lv-4', title: 'Fêtes, saisons et ouverture culturelle francophone & méditerranéenne', periodOrTheme: 'Module 4', keyNotions: ['Chansons', 'Traditions', 'Météo simple'] },
        ],
      },
    ],
  },
  {
    level_id: 'ce2',
    gradeCode: 'CE2',
    level_label: 'CE2 — Cours Élémentaire 2',
    cycle: 'Cycle 2',
    tierId: 'explorer',
    exam: null,
    mascot_context: {
      savi: 'Savi encourage la curiosité, valorise chaque essai et prépare la transition vers l’autonomie.',
      savia: 'Savia guide l’élève avec des indices visuels clairs pour consolider lecture, grammaire et tables.',
      tone: 'Ludique et structurant (palier Explorateur)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce2-fr-1', title: 'Compréhension de textes littéraires et documentaires', periodOrTheme: 'Période 1–2', keyNotions: ['Inférences simples', 'Vocabulaire en contexte', 'Lecture à voix haute'] },
          { id: 'ce2-fr-2', title: 'Grammaire : groupe nominal, sujet, verbe et compléments', periodOrTheme: 'Période 2–3', keyNotions: ['Accords dans le GN', 'Pronoms personnels', 'Adjectifs'] },
          { id: 'ce2-fr-3', title: 'Conjugaison : présent, imparfait, futur et passé composé', periodOrTheme: 'Période 3–5', keyNotions: ['Verbes du 1er et 2e groupe', 'Verbes fréquents du 3e groupe', 'Valeurs des temps'] },
          { id: 'ce2-fr-4', title: 'Orthographe : homophones grammaticaux et accords sujet-verbe', periodOrTheme: 'Période 4', keyNotions: ['a/à, et/est, on/ont, son/sont', 'Pluriels particuliers', 'Dictée préparée'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce2-ma-1', title: 'Nombres jusqu’à 10 000 : valeur positionnelle et encadrement', periodOrTheme: 'Période 1', keyNotions: ['Milliers', 'Ordre croissant', 'Arrondir à la dizaine/centaine'] },
          { id: 'ce2-ma-2', title: 'Multiplication posée à 1 et 2 chiffres, toutes les tables', periodOrTheme: 'Période 2–3', keyNotions: ['Tables de 2 à 9', 'Multiplication par 10, 100', 'Division partage'] },
          { id: 'ce2-ma-3', title: 'Résolution de problèmes à deux étapes', periodOrTheme: 'Période 3–4', keyNotions: ['Schématisation en barres', 'Choix de l’opération', 'Phrase réponse'] },
          { id: 'ce2-ma-4', title: 'Géométrie : cercle au compas, polygones, périmètre et symétrie', periodOrTheme: 'Période 4–5', keyNotions: ['Rayon et centre', 'Angle droit', 'Périmètre du carré/rectangle'] },
          { id: 'ce2-ma-5', title: 'Mesures : longueurs (km, m, cm, mm), masses (kg, g), contenances (L) et durées', periodOrTheme: 'Période 5', keyNotions: ['Conversions simples', 'Calculs de durées', 'Lecture de l’heure exacte'] },
        ],
      },
      {
        subjectCode: 'questionner',
        subjectLabel: 'Questionner le monde',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce2-qm-1', title: 'Régimes alimentaires, chaînes alimentaires et respect du vivant', periodOrTheme: 'Thème 1', keyNotions: ['Producteurs et consommateurs', 'Écosystèmes locaux', 'Éco-gestes'] },
          { id: 'ce2-qm-2', title: 'Circuits électriques simples et sécurité domestique', periodOrTheme: 'Thème 2', keyNotions: ['Pile, ampoule, interrupteur', 'Conducteurs et isolants', 'Prévention'] },
          { id: 'ce2-qm-3', title: 'Les grandes périodes de l’Histoire sur la frise chronologique', periodOrTheme: 'Thème 3', keyNotions: ['Préhistoire à Époque contemporaine', 'Traces du passé', 'Patrimoine'] },
          { id: 'ce2-qm-4', title: 'Paysages du monde, continents, océans et espace méditerranéen', periodOrTheme: 'Thème 4', keyNotions: ['Globe et planisphère', 'Littoraux et montagnes', 'Villes et campagnes'] },
        ],
      },
      {
        subjectCode: 'langues',
        subjectLabel: 'Langues vivantes (Anglais / Arabe)',
        track: 'tronc_commun',
        chapters: [
          { id: 'ce2-lv-1', title: 'Vie quotidienne, horaires et activités préférées', periodOrTheme: 'Module 1', keyNotions: ['I like / I don’t like', 'Loisirs', 'Verbes d’action'] },
          { id: 'ce2-lv-2', title: 'Le corps humain, les vêtements et la météo', periodOrTheme: 'Module 2', keyNotions: ['Descriptions simples', 'Saisons', 'Consignes de jeu'] },
          { id: 'ce2-lv-3', title: 'La maison, la nourriture et commander poliment', periodOrTheme: 'Module 3', keyNotions: ['Can I have...?', 'Pièces de la maison', 'Fruits et plats'] },
          { id: 'ce2-lv-4', title: 'Courtes histoires illustrées et écriture de mots familiers', periodOrTheme: 'Module 4', keyNotions: ['Compréhension orale', 'Lecture de cartes', 'Jeux de rôle'] },
        ],
      },
    ],
  },
  {
    level_id: 'cm1',
    gradeCode: 'CM1',
    level_label: 'CM1 — Cours Moyen 1',
    cycle: 'Cycle 3',
    tierId: 'adventurer',
    exam: null,
    mascot_context: {
      savi: 'Savi adopte un ton complice orienté quêtes d’autonomie, astuces de calcul et méthodes de rédaction.',
      savia: 'Savia encourage l’autonomie par des défis logiques, des schémas clairs et des badges de progression.',
      tone: 'Dynamique et responsabilisant (palier Aventurier)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm1-fr-1', title: 'Étude de la langue : natures et fonctions (COD, COI, CC)', periodOrTheme: 'Période 1–2', keyNotions: ['Compléments du verbe', 'Compléments circonstanciels', 'Attribut du sujet'] },
          { id: 'cm1-fr-2', title: 'Conjugaison : temps simples et temps composés (passé simple, plus-que-parfait)', periodOrTheme: 'Période 2–4', keyNotions: ['Temps du récit', 'Accord du participe passé avec être', '3 groupes'] },
          { id: 'cm1-fr-3', title: 'Lecture littéraire : contes, récits d’aventure et poésie', periodOrTheme: 'Toute l’année', keyNotions: ['Implicite du texte', 'Figures de style simples', 'Oral expressif'] },
          { id: 'cm1-fr-4', title: 'Rédaction structurée en paragraphes et révision orthographique', periodOrTheme: 'Période 3–5', keyNotions: ['Connecteurs logiques', 'Relecture ciblée', 'Dialogue'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm1-ma-1', title: 'Grands nombres jusqu’au milliard', periodOrTheme: 'Période 1', keyNotions: ['Classes des milliers/millions', 'Décomposition', 'Encadrement'] },
          { id: 'cm1-ma-2', title: 'Fractions simples et fractions décimales', periodOrTheme: 'Période 2–3', keyNotions: ['Partage de l’unité', 'Repérage sur demi-droite', 'Dixièmes et centièmes'] },
          { id: 'cm1-ma-3', title: 'Nombres décimaux : lecture, comparaison et opérations', periodOrTheme: 'Période 3–4', keyNotions: ['Partie entière / décimale', 'Addition et soustraction décimales', 'Multiplier par 10, 100'] },
          { id: 'cm1-ma-4', title: 'Division euclidienne et situations de proportionnalité', periodOrTheme: 'Période 4', keyNotions: ['Dividende, diviseur, quotient, reste', 'Passage à l’unité', 'Tableaux'] },
          { id: 'cm1-ma-5', title: 'Géométrie, aires et périmètres : droites parallèles/perpendiculaires et quadrilatères', periodOrTheme: 'Période 4–5', keyNotions: ['Losange, carré, rectangle', 'Aire par pavage et formule', 'Agrandissement'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm1-hg-1', title: 'Et avant la France ? Traces antiques et peuples de Méditerranée', periodOrTheme: 'Histoire', keyNotions: ['Gaulois, Romains, Carthage', 'Romanisation', 'Clovis et Charlemagne'] },
          { id: 'cm1-hg-2', title: 'Le temps des rois : Louis IX, François Ier et Louis XIV', periodOrTheme: 'Histoire', keyNotions: ['Féodalité', 'Renaissance', 'Monarchie absolue'] },
          { id: 'cm1-hg-3', title: 'Découvrir les lieux où j’habite et habiter la ville / le monde rural', periodOrTheme: 'Géographie', keyNotions: ['Espaces proches (Tunisie / AEFE)', 'Mobilités', 'Services'] },
          { id: 'cm1-hg-4', title: 'Consommer en France et dans le monde (eau, énergie, alimentation)', periodOrTheme: 'Géographie & EMC', keyNotions: ['Ressources durables', 'Respect des règles', 'Engagement civique'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences & Technologie',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm1-sc-1', title: 'Matière, mélanges, solutions et recyclage des matériaux', periodOrTheme: 'Thème 1', keyNotions: ['Soluble / insoluble', 'Tri sélectif', 'Masse et volume'] },
          { id: 'cm1-sc-2', title: 'Sources et conversions d’énergie (renouvelables et fossiles)', periodOrTheme: 'Thème 2', keyNotions: ['Solaire, éolien', 'Économies d’énergie', 'Chaîne énergétique'] },
          { id: 'cm1-sc-3', title: 'Le vivant, sa diversité et les fonctions de nutrition', periodOrTheme: 'Thème 3', keyNotions: ['Digestion, respiration', 'Classification simple', 'Besoins de l’organisme'] },
          { id: 'cm1-sc-4', title: 'La planète Terre dans le système solaire et objets techniques', periodOrTheme: 'Thème 4', keyNotions: ['Rotation, saisons', 'Mouvements simples', 'Programmation visuelle'] },
        ],
      },
      {
        subjectCode: 'langues',
        subjectLabel: 'Langues vivantes (Anglais / Arabe)',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm1-lv-1', title: 'Parler de sa journée, de son école et de ses habitudes', periodOrTheme: 'Module 1', keyNotions: ['Heure', 'Matières scolaires', 'Présent simple'] },
          { id: 'cm1-lv-2', title: 'Décrire un lieu, un itinéraire et son environnement', periodOrTheme: 'Module 2', keyNotions: ['Prépositions de lieu', 'Directions', 'Ville'] },
          { id: 'cm1-lv-3', title: 'Raconter une histoire courte au présent ou au passé simple anglais', periodOrTheme: 'Module 3', keyNotions: ['Connecteurs', 'Expressions de fréquence', 'Compréhension écrite'] },
          { id: 'cm1-lv-4', title: 'Échanges culturels francophones et anglophones', periodOrTheme: 'Module 4', keyNotions: ['Correspondance scolaire', 'Coutumes', 'Projets oraux'] },
        ],
      },
    ],
  },
  {
    level_id: 'cm2',
    gradeCode: 'CM2',
    level_label: 'CM2 — Cours Moyen 2',
    cycle: 'Cycle 3',
    tierId: 'adventurer',
    exam: null,
    mascot_context: {
      savi: 'Savi prépare sereinement le passage en 6e avec des défis de synthèse et des réflexes de rigueur.',
      savia: 'Savia guide l’élève dans ses raisonnements écrits et ses calculs décimaux avant l’entrée au collège.',
      tone: 'Motivant et préparatoire au collège (palier Aventurier)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm2-fr-1', title: 'Analyse grammaticale complète : classes, fonctions et propositions', periodOrTheme: 'Période 1–2', keyNotions: ['Phrase simple / complexe', 'Coordination', 'Expansion du nom'] },
          { id: 'cm2-fr-2', title: 'Maîtrise des temps du récit et du discours (impératif, conditionnel, passé simple)', periodOrTheme: 'Période 2–4', keyNotions: ['Concordance simple', 'Imparfait / passé simple', 'Participes passés'] },
          { id: 'cm2-fr-3', title: 'Lexique : préfixes, suffixes, sens propre / sens figuré, registres', periodOrTheme: 'Période 3', keyNotions: ['Familles de mots', 'Synonymes et antonymes', 'Niveaux de langue'] },
          { id: 'cm2-fr-4', title: 'Rédiger un récit argumenté ou explicatif avant la 6e', periodOrTheme: 'Période 4–5', keyNotions: ['Plan en 3 temps', 'Connecteurs', 'Auto-correction'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm2-ma-1', title: 'Fractions, nombres décimaux et pourcentages usuels', periodOrTheme: 'Période 1–2', keyNotions: ['Équivalences fraction/décimal', 'Comparaison fine', '10%, 25%, 50%'] },
          { id: 'cm2-ma-2', title: 'Opérations sur les décimaux et division décimale', periodOrTheme: 'Période 2–3', keyNotions: ['Produit de deux décimaux', 'Quotient décimal', 'Ordres de grandeur'] },
          { id: 'cm2-ma-3', title: 'Proportionnalité, échelles et vitesses simples', periodOrTheme: 'Période 3–4', keyNotions: ['Coefficient de proportionnalité', 'Règle de trois', 'Graphiques'] },
          { id: 'cm2-ma-4', title: 'Géométrie plane et solides : triangles, angles (rapporteur) et patrons', periodOrTheme: 'Période 4–5', keyNotions: ['Construction au compas', 'Pavé droit, cube, prisme', 'Programmes de construction'] },
          { id: 'cm2-ma-5', title: 'Aires (triangle, rectangle) et volumes (unités usuelles)', periodOrTheme: 'Période 5', keyNotions: ['Conversions d’aires', 'Formule du triangle rectangle', 'Problèmes complexes'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm2-hg-1', title: 'Le temps de la République et l’âge industriel', periodOrTheme: 'Histoire', keyNotions: ['1789 et 1848', 'École de Jules Ferry', 'Progrès techniques'] },
          { id: 'cm2-hg-2', title: 'Des guerres mondiales à l’Union européenne et au monde contemporain', periodOrTheme: 'Histoire', keyNotions: ['1914–1918 & 1939–1945', 'Mémoire et paix', 'Construction européenne'] },
          { id: 'cm2-hg-3', title: 'Se déplacer, communiquer par Internet et mieux habiter', periodOrTheme: 'Géographie', keyNotions: ['Transports durables', 'Réseaux numériques', 'Écoquartiers'] },
          { id: 'cm2-hg-4', title: 'Valeurs de la République, solidarité et médias (EMC)', periodOrTheme: 'EMC', keyNotions: ['Droits de l’enfant', 'Esprit critique', 'Débat réglé'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences & Technologie',
        track: 'tronc_commun',
        chapters: [
          { id: 'cm2-sc-1', title: 'Classification des êtres vivants et évolution des espèces', periodOrTheme: 'Thème 1', keyNotions: ['Critères partagés', 'Biodiversité', 'Fossiles'] },
          { id: 'cm2-sc-2', title: 'Reproduction, développement et puberté', periodOrTheme: 'Thème 2', keyNotions: ['Cycles de vie', 'Vivipare / ovipare', 'Respect de soi'] },
          { id: 'cm2-sc-3', title: 'Mouvements, vitesse et signaux lumineux / sonores', periodOrTheme: 'Thème 3', keyNotions: ['Trajectoires', 'Codage d’un signal', 'Sécurité'] },
          { id: 'cm2-sc-4', title: 'Fonctionnement d’un objet technique et algorithmes par blocs', periodOrTheme: 'Thème 4', keyNotions: ['Chaîne d’information', 'Matériaux', 'Boucles simples'] },
        ],
      },
    ],
  },
  {
    level_id: '6e',
    gradeCode: '6e',
    level_label: '6e — Sixième',
    cycle: 'Cycle 3',
    tierId: 'adventurer',
    exam: null,
    mascot_context: {
      savi: 'Savi t’aide à prendre tes marques au collège : organisation, rédaction rigoureuse et premiers défis de géométrie.',
      savia: 'Savia te donne les réflexes du collégien autonome tout en gardant le plaisir d’explorer chaque matière.',
      tone: 'Structurant et encourageant — transition CM2/6e (palier Aventurier)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: '6e-fr-1', title: 'Le monstre, aux limites de l’humain (contes et mythes)', periodOrTheme: 'Thème 1', keyNotions: ['L’Odyssée', 'Métamorphoses', 'Portrait'] },
          { id: '6e-fr-2', title: 'Récits d’aventures : Robinson, îles et épreuves', periodOrTheme: 'Thème 2', keyNotions: ['Schéma narratif', 'Champ lexical', 'Péripéties'] },
          { id: '6e-fr-3', title: 'Récits de création et création poétique', periodOrTheme: 'Thème 3', keyNotions: ['Cosmogonies', 'Rimes et strophes', 'Comparaison / métaphore'] },
          { id: '6e-fr-4', title: 'Grammaire : valeurs des temps, propositions juxtaposées/coordonnées', periodOrTheme: 'Langue', keyNotions: ['Fonctions essentielles', 'Voix active', 'Orthographe des accords'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: '6e-ma-1', title: 'Nombres décimaux, fractions partage et droite graduée', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Fractions égales', 'Encadrement', 'Priorités opératoires simples'] },
          { id: '6e-ma-2', title: 'Division euclidienne, divisibilité et division décimale', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Critères par 2, 3, 5, 9, 10', 'Problèmes concrets', 'Ordre de grandeur'] },
          { id: '6e-ma-3', title: 'Proportionnalité et pourcentages appliqués', periodOrTheme: 'Grandeurs', keyNotions: ['Tableaux', 'Échelles', 'Taux simples'] },
          { id: '6e-ma-4', title: 'Géométrie plane : médiatrice, cercle, triangles, symétrie axiale', periodOrTheme: 'Espace & Géométrie', keyNotions: ['Codage de figure', 'Propriétés de conservation', 'Rapporteur (angles)'] },
          { id: '6e-ma-5', title: 'Périmètres, aires (disque, triangle) et volume du pavé droit', periodOrTheme: 'Grandeurs & Mesures', keyNotions: ['Formule π', 'Conversions m²/cm²', 'Litres et dm³'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: '6e-hg-1', title: 'La longue histoire de l’humanité et les premiers États (Orient ancien)', periodOrTheme: 'Histoire', keyNotions: ['Néolithique', 'Écritures cunéiforme & hiéroglyphes', 'Mésopotamie & Égypte'] },
          { id: '6e-hg-2', title: 'Le monde grec antique et Rome, du mythe à l’Empire', periodOrTheme: 'Histoire', keyNotions: ['Cité d’Athènes', 'République romaine', 'Empire et romanisation (Carthage)'] },
          { id: '6e-hg-3', title: 'Habiter une métropole et habiter un espace à fortes contraintes', periodOrTheme: 'Géographie', keyNotions: ['Croissance urbaine', 'Déserts, montagnes', 'Adaptation humaine'] },
          { id: '6e-hg-4', title: 'Habiter les littoraux et le monde habité (répartition de la population)', periodOrTheme: 'Géographie & EMC', keyNotions: ['Littoralisation', 'Foyers de peuplement', 'Vie collégienne'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences & Technologie (SVT / PC / Techno)',
        track: 'tronc_commun',
        chapters: [
          { id: '6e-sc-1', title: 'La Terre, planète du système solaire et conditions de la vie', periodOrTheme: 'SVT / PC', keyNotions: ['Planètes rocheuses/gazeuses', 'Atmosphère', 'Saisons'] },
          { id: '6e-sc-2', title: 'Unité et diversité du vivant : la cellule et classification', periodOrTheme: 'SVT', keyNotions: ['Microscope', 'Clés de détermination', 'Cellule'] },
          { id: '6e-sc-3', title: 'Matière, mélanges, séparation et énergie au quotidien', periodOrTheme: 'Physique-Chimie', keyNotions: ['Filtration, décantation', 'Formes d’énergie', 'Masse'] },
          { id: '6e-sc-4', title: 'Besoins, fonctions techniques et algorithmes (Scratch)', periodOrTheme: 'Technologie', keyNotions: ['Objet technique', 'Familles de matériaux', 'Boucles et événements'] },
        ],
      },
      {
        subjectCode: 'langues',
        subjectLabel: 'Anglais (LV1)',
        track: 'tronc_commun',
        chapters: [
          { id: '6e-lv-1', title: 'Welcome to school: routines, horaires et goûts', periodOrTheme: 'Unité 1', keyNotions: ['Present simple', 'Be / Have got', 'Adverbes de fréquence'] },
          { id: '6e-lv-2', title: 'Home, family and pets: décrire son quotidien', periodOrTheme: 'Unité 2', keyNotions: ['Present continuous', 'Possessifs', 'There is / There are'] },
          { id: '6e-lv-3', title: 'Cities & landmarks around the English-speaking world', periodOrTheme: 'Unité 3', keyNotions: ['London, New York', 'Comparatifs simples', 'Itinéraires'] },
          { id: '6e-lv-4', title: 'Legends, festivals & storytelling', periodOrTheme: 'Unité 4', keyNotions: ['Can / Must', 'Past tense initiation', 'Interaction orale'] },
        ],
      },
    ],
  },
  {
    level_id: '5e',
    gradeCode: '5e',
    level_label: '5e — Cinquième',
    cycle: 'Cycle 4',
    tierId: 'strategist',
    exam: 'DNB (préparation progressive)',
    mascot_context: {
      savi: 'Savi passe en mode Stratège : défis chrono de 10 min, fiches de méthode et séries de régularité.',
      savia: 'Savia te forme aux méthodes du Cycle 4 : raisonnement scientifique, analyse de textes et autonomie.',
      tone: 'Analytique, clair et motivant, sans ton enfantin (palier Stratège)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: '5e-fr-1', title: 'Le voyage et l’aventure : pourquoi aller vers l’inconnu ?', periodOrTheme: 'Littérature', keyNotions: ['Marco Polo', 'Récits d’exploration', 'Point de vue'] },
          { id: '5e-fr-2', title: 'Héros, héroïnes et héroïsmes (littérature médiévale)', periodOrTheme: 'Littérature', keyNotions: ['Chevalerie', 'Romans de la Table Ronde', 'Valeurs héroïques'] },
          { id: '5e-fr-3', title: 'La comédie : avec autrui, familles, amis, réseaux (Molière)', periodOrTheme: 'Théâtre', keyNotions: ['Comique de geste/caractère', 'Didascalies', 'Scène d’exposition'] },
          { id: '5e-fr-4', title: 'Grammaire de la phrase complexe et subordonnées relatives/conjonctives', periodOrTheme: 'Langue', keyNotions: ['Proposition principale', 'Conditionnel / subjonctif', 'Accord des participes'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: '5e-ma-1', title: 'Enchaînements d’opérations et introduction au calcul littéral', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Priorités', 'Distributivité simple', 'Tester une égalité'] },
          { id: '5e-ma-2', title: 'Nombres relatifs : comparaison, addition et soustraction', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Droite graduée', 'Opposé', 'Somme algébrique'] },
          { id: '5e-ma-3', title: 'Fractions : égalité, comparaison et addition/soustraction', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Dénominateur commun', 'Simplification', 'Proportionnalité & ratios'] },
          { id: '5e-ma-4', title: 'Triangles, inégalité triangulaire, somme des angles et parallélogramme', periodOrTheme: 'Géométrie', keyNotions: ['Symétrie centrale', 'Angles alternes-internes', 'Aires et volumes (prisme, cylindre)'] },
          { id: '5e-ma-5', title: 'Statistiques et probabilités : fréquences, moyenne et hasard', periodOrTheme: 'Données', keyNotions: ['Diagrammes', 'Expérience aléatoire', 'Équiprobabilité simple'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: '5e-hg-1', title: 'Chrétientés et Islam (VIe–XIIIe siècles), des mondes en contact', periodOrTheme: 'Histoire', keyNotions: ['Byzance', 'Civilisation islamique', 'Méditerranée des échanges'] },
          { id: '5e-hg-2', title: 'Société féodale, affirmation de l’État et Renaissance (Humanisme)', periodOrTheme: 'Histoire', keyNotions: ['Seigneurs et paysans', 'Villes marchandes', 'Réformes et imprimerie'] },
          { id: '5e-hg-3', title: 'La question démographique et les ressources (eau, énergie, alimentation)', periodOrTheme: 'Géographie', keyNotions: ['Croissance démographique', 'Sécurité alimentaire', 'Transition énergétique'] },
          { id: '5e-hg-4', title: 'Prévenir les risques, s’adapter au changement global et EMC (égalité)', periodOrTheme: 'Géographie & EMC', keyNotions: ['Aléa et vulnérabilité', 'Lutte contre les discriminations', 'Solidarité'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences (Physique-Chimie & SVT)',
        track: 'tronc_commun',
        chapters: [
          { id: '5e-sc-1', title: 'Mélanges, corps purs, changements d’état et masse volumique (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Paliers de température', 'Conservation de la masse', 'Miscibilité'] },
          { id: '5e-sc-2', title: 'Circuits électriques en série et en dérivation, propagation de la lumière (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Schémas normalisés', 'Ombres', 'Sources primaires/secondaires'] },
          { id: '5e-sc-3', title: 'Climat, météo, respiration des êtres vivants et nutrition animale/végétale (SVT)', periodOrTheme: 'SVT', keyNotions: ['Photosynthèse', 'Échanges gazeux', 'Digestion & nutriments'] },
          { id: '5e-sc-4', title: 'Fonctionnement de l’organisme à l’effort et biodiversité (SVT)', periodOrTheme: 'SVT', keyNotions: ['Système cardiovasculaire', 'Risques environnementaux', 'Prévention santé'] },
        ],
      },
      {
        subjectCode: 'techno',
        subjectLabel: 'Technologie',
        track: 'tronc_commun',
        chapters: [
          { id: '5e-te-1', title: 'Analyse fonctionnelle, cahier des charges et cycle de vie', periodOrTheme: 'Design & Conception', keyNotions: ['Besoins', 'Écoconception', 'Croquis / CAO'] },
          { id: '5e-te-2', title: 'Chaîne d’énergie et capteurs dans un objet pluritechnique', periodOrTheme: 'Systèmes', keyNotions: ['Alimenter, distribuer, convertir', 'Capteurs', 'Actionneurs'] },
          { id: '5e-te-3', title: 'Algorithmique et programmation conditionnelle (Si... Alors... Sinon)', periodOrTheme: 'Informatique', keyNotions: ['Variables', 'Conditions imbriquées', 'Tests et débogage'] },
          { id: '5e-te-4', title: 'Réseaux informatiques locaux et données numériques', periodOrTheme: 'Informatique', keyNotions: ['Routeur, client, serveur', 'Stockage', 'Identité numérique'] },
        ],
      },
    ],
  },
  {
    level_id: '4e',
    gradeCode: '4e',
    level_label: '4e — Quatrième',
    cycle: 'Cycle 4',
    tierId: 'strategist',
    exam: 'DNB (préparation progressive)',
    mascot_context: {
      savi: 'Savi accompagne la montée en rigueur (Pythagore, calcul littéral, argumentation) avec des sprints chrono ciblés.',
      savia: 'Savia te donne les clés méthodologiques de 4e pour réussir démonstrations, commentaires et sciences.',
      tone: 'Méthodique, exigeant et motivant (palier Stratège)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français',
        track: 'tronc_commun',
        chapters: [
          { id: '4e-fr-1', title: 'Dire l’amour : lyrisme, poésie et théâtre (Corneille, Musset)', periodOrTheme: 'Littérature', keyNotions: ['Registre lyrique', 'Alexandrin', 'Dilemme'] },
          { id: '4e-fr-2', title: 'Individu et société : confrontations de valeurs (Maupassant, Hugo)', periodOrTheme: 'Littérature', keyNotions: ['Réalisme', 'Nouvelle', 'Critique sociale'] },
          { id: '4e-fr-3', title: 'La fiction pour interroger le réel : fantastique et science-fiction', periodOrTheme: 'Littérature', keyNotions: ['Hésitation fantastique', 'Chute', 'Focalisation'] },
          { id: '4e-fr-4', title: 'Informer, s’informer, déformer : presse et esprit critique', periodOrTheme: 'Médias & Langue', keyNotions: ['Argumentation', 'Modalisation', 'Sources fiables'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: '4e-ma-1', title: 'Théorème de Pythagore, réciproque et contraposée', periodOrTheme: 'Géométrie', keyNotions: ['Hypoténuse', 'Racine carrée', 'Rédaction de démonstration'] },
          { id: '4e-ma-2', title: 'Nombres relatifs (produit, quotient) et opérations sur les fractions', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Règle des signes', 'Inverse d’un nombre', 'Division de fractions'] },
          { id: '4e-ma-3', title: 'Puissances de 10, écriture scientifique et puissances entières', periodOrTheme: 'Nombres & Calculs', keyNotions: ['Exposants négatifs', 'Ordres de grandeur', 'Conversion unités'] },
          { id: '4e-ma-4', title: 'Calcul littéral (développer, factoriser) et équations du 1er degré', periodOrTheme: 'Algèbre', keyNotions: ['Distributivité', 'Mise en équation', 'Vérification'] },
          { id: '4e-ma-5', title: 'Proportionnalité graphique, translation, pyramide et cône', periodOrTheme: 'Espace & Grandeurs', keyNotions: ['Vitesse moyenne', 'Volume V = (B×h)/3', 'Probabilités'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: '4e-hg-1', title: 'Le XVIIIe siècle : traites négrières, commerce atlantique et Lumières', periodOrTheme: 'Histoire', keyNotions: ['Commerce triangulaire', 'Philosophes des Lumières', 'Encyclopédie'] },
          { id: '4e-hg-2', title: 'La Révolution française et l’Empire (1789–1815)', periodOrTheme: 'Histoire', keyNotions: ['DDHC', 'République', 'Code civil'] },
          { id: '4e-hg-3', title: 'L’Europe industrielle, sociétés ouvrières et conquêtes coloniales', periodOrTheme: 'Histoire', keyNotions: ['Industrialisation', 'Idéologies', 'Empires coloniaux'] },
          { id: '4e-hg-4', title: 'L’urbanisation du monde, les mobilités transnationales et la mondialisation', periodOrTheme: 'Géographie & EMC', keyNotions: ['Métropoles mondiales', 'Migrations', 'Libertés et justice'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences (Physique-Chimie & SVT)',
        track: 'tronc_commun',
        chapters: [
          { id: '4e-sc-1', title: 'Atomes, molécules, transformations chimiques et combustion (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Conservation des atomes', 'Équation de réaction', 'Masse volumique'] },
          { id: '4e-sc-2', title: 'Grandeurs électriques (U, I, R) et loi d’Ohm, vitesse du son et lumière (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Multimètre', 'U = R × I', 'Vitesse v = d/t'] },
          { id: '4e-sc-3', title: 'Dynamique interne de la Terre : séismes, volcanisme et tectonique (SVT)', periodOrTheme: 'SVT', keyNotions: ['Plaques lithosphériques', 'Risques géologiques', 'Dorsales et fosses'] },
          { id: '4e-sc-4', title: 'Système nerveux, reproduction humaine et maîtrise de la natalité (SVT)', periodOrTheme: 'SVT', keyNotions: ['Neurones & message nerveux', 'Hormones', 'Hygiène de vie'] },
        ],
      },
      {
        subjectCode: 'langues',
        subjectLabel: 'Anglais & Langues vivantes',
        track: 'tronc_commun',
        chapters: [
          { id: '4e-lv-1', title: 'Stories from the past: prétérit simple et continu', periodOrTheme: 'Unité 1', keyNotions: ['Verbes irréguliers', 'When / While', 'Biographies'] },
          { id: '4e-lv-2', title: 'Teen life, media & digital habits', periodOrTheme: 'Unité 2', keyNotions: ['Présent perfect', 'Since / For', 'Débattre'] },
          { id: '4e-lv-3', title: 'Environment, cities & sustainability', periodOrTheme: 'Unité 3', keyNotions: ['Modaux (should, must)', 'Will / Going to', 'Projets citoyens'] },
          { id: '4e-lv-4', title: 'Mystery, detective fiction & cultural heritage', periodOrTheme: 'Unité 4', keyNotions: ['Voix passive simple', 'Pronoms relatifs', 'Écrit structuré'] },
        ],
      },
    ],
  },
  {
    level_id: '3e',
    gradeCode: '3e',
    level_label: '3e — Troisième',
    cycle: 'Cycle 4',
    tierId: 'strategist',
    exam: 'DNB',
    mascot_context: {
      savi: 'Savi agit comme mentor Brevet (DNB) : annales chronométrées, fiches de synthèse et entraînement à l’oral.',
      savia: 'Savia t’entraîne sur les automatismes DNB, l’analyse de documents et la rédaction rigoureuse des copies.',
      tone: 'Focus Brevet (DNB), méthodologique et rassurant (palier Stratège)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français (Prépa DNB)',
        track: 'tronc_commun',
        chapters: [
          { id: '3e-fr-1', title: 'Se raconter, se représenter : autobiographie et récit de soi', periodOrTheme: 'DNB Thème 1', keyNotions: ['Pacte autobiographique', 'Mémoire', 'Style'] },
          { id: '3e-fr-2', title: 'Dénoncer les travers de la société : satire, caricature et fable', periodOrTheme: 'DNB Thème 2', keyNotions: ['Ironie', 'Registre satirique', 'Implicite'] },
          { id: '3e-fr-3', title: 'Agir dans la cité : individu et pouvoir (poésie et littérature engagées)', periodOrTheme: 'DNB Thème 3', keyNotions: ['Résistance', 'Antigone / Éluard', 'Argumentation'] },
          { id: '3e-fr-4', title: 'Méthodologie DNB : dictée, réécriture, questions et sujet de réflexion', periodOrTheme: 'Méthode Examen', keyNotions: ['Analyse grammaticale', 'Paragraphe argumenté', 'Gestion du temps'] },
        ],
      },
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques (Prépa DNB)',
        track: 'tronc_commun',
        chapters: [
          { id: '3e-ma-1', title: 'Arithmétique (PGCD, nombres premiers) et calcul littéral avancé', periodOrTheme: 'Nombres & Algèbre', keyNotions: ['Identités remarquables', 'Équation produit nul', 'Inéquations simples'] },
          { id: '3e-ma-2', title: 'Fonctions linéaires et fonctions affines (représentations et lecture)', periodOrTheme: 'Fonctions', keyNotions: ['Coefficient directeur', 'Ordonnée à l’origine', 'Image / antécédent'] },
          { id: '3e-ma-3', title: 'Théorème de Thalès, triangles semblables et trigonométrie', periodOrTheme: 'Géométrie', keyNotions: ['Configurations de Thalès', 'Cos, Sin, Tan', 'Homothétie'] },
          { id: '3e-ma-4', title: 'Sphère, boule, sections de solides et repérage sur la Terre', periodOrTheme: 'Espace', keyNotions: ['Aire et volume sphère', 'Latitude / longitude', 'Agrandissement k²/k³'] },
          { id: '3e-ma-5', title: 'Statistiques (médiane, étendue), probabilités à 2 épreuves et algorithmique', periodOrTheme: 'Données & DNB', keyNotions: ['Arbre de probabilités', 'Scratch DNB', 'Annales type Brevet'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC (Prépa DNB)',
        track: 'tronc_commun',
        chapters: [
          { id: '3e-hg-1', title: 'L’Europe, théâtre majeur des guerres totales (1914–1945) et démocraties/totalitarismes', periodOrTheme: 'Histoire', keyNotions: ['Première et Seconde Guerre mondiale', 'Régimes totalitaires', 'France libre & Résistance'] },
          { id: '3e-hg-2', title: 'Le monde depuis 1945 : Guerre froide, décolonisations et Ve République', periodOrTheme: 'Histoire', keyNotions: ['Monde bipolaire', 'Indépendances (Maghreb/Afrique)', 'Institutions françaises'] },
          { id: '3e-hg-3', title: 'Dynamiques territoriales de la France, aires urbaines et aménagement', periodOrTheme: 'Géographie', keyNotions: ['Métropolisation', 'Espaces productifs', 'Outre-mer et UE'] },
          { id: '3e-hg-4', title: 'La République, la citoyenneté et la Défense (EMC) + Développement construit DNB', periodOrTheme: 'EMC & Méthode', keyNotions: ['Symboles & laïcité', 'Justice', 'Méthode 20 lignes DNB'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Sciences DNB (Physique-Chimie, SVT, Techno)',
        track: 'tronc_commun',
        chapters: [
          { id: '3e-sc-1', title: 'Structure de l’atome, ions, pH et réactions acide-base (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Numéro atomique', 'Ions H+ / OH-', 'Équilibres'] },
          { id: '3e-sc-2', title: 'Forces, gravitation universelle, énergie mécanique et puissance électrique (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['P = m × g', 'P = U × I', 'Ec et Ep'] },
          { id: '3e-sc-3', title: 'Génétique, mitose/méiose, évolution et immunité (SVT)', periodOrTheme: 'SVT', keyNotions: ['ADN et chromosomes', 'Allèles', 'Vaccination & anticorps'] },
          { id: '3e-sc-4', title: 'Systèmes automatisés, capteurs, réseaux et projets Oral DNB (Techno)', periodOrTheme: 'Technologie', keyNotions: ['Algorigramme', 'Chaîne d’information', 'Oral du Brevet'] },
        ],
      },
    ],
  },
  {
    level_id: 'seconde',
    gradeCode: 'Seconde',
    level_label: 'Seconde Générale et Technologique',
    cycle: 'Lycée',
    tierId: 'coach',
    exam: 'Orientation spécialités Première',
    mascot_context: {
      savi: 'Savi devient Coach Lycée : synthèses structurées en 3 points clés, rigueur analytique et aide au choix des spécialités.',
      savia: 'Savia t’accompagne avec une méthodologie de lycéen exigeante pour consolider ton socle scientifique et littéraire.',
      tone: 'Sobre, analytique, non enfantin (palier Coach)',
    },
    subjects: [
      {
        subjectCode: 'maths',
        subjectLabel: 'Mathématiques',
        track: 'tronc_commun',
        chapters: [
          { id: '2de-ma-1', title: 'Ensembles de nombres, intervalles, valeur absolue et arithmétique', periodOrTheme: 'Nombres & Calculs', keyNotions: ['ℕ, ℤ, ℚ, ℝ', 'Distance sur droite réelle', 'Parité'] },
          { id: '2de-ma-2', title: 'Calcul littéral, inéquations du 1er degré et tableaux de signes', periodOrTheme: 'Algèbre', keyNotions: ['Identités remarquables', 'Produit et quotient', 'Résolution graphique'] },
          { id: '2de-ma-3', title: 'Vecteurs du plan, repères orthonormés et équations de droites', periodOrTheme: 'Géométrie', keyNotions: ['Colinéarité', 'Déterminant', 'Systèmes linéaires'] },
          { id: '2de-ma-4', title: 'Généralités sur les fonctions et fonctions de référence (carré, inverse, cube, racine)', periodOrTheme: 'Fonctions', keyNotions: ['Tableau de variations', 'Parité', 'Extremums'] },
          { id: '2de-ma-5', title: 'Information chiffrée, statistiques descriptives, probabilités et Python', periodOrTheme: 'Données & Python', keyNotions: ['Taux d’évolution', 'Échantillonnage', 'Fonctions Python'] },
        ],
      },
      {
        subjectCode: 'francais',
        subjectLabel: 'Français (Prépa EAF)',
        track: 'tronc_commun',
        chapters: [
          { id: '2de-fr-1', title: 'La poésie du Moyen Âge au XVIIIe siècle', periodOrTheme: 'Objet d’étude 1', keyNotions: ['Formes fixes', 'Pléiade & baroque', 'Analyse stylistique'] },
          { id: '2de-fr-2', title: 'La littérature d’idées et la presse du XIXe au XXIe siècle', periodOrTheme: 'Objet d’étude 2', keyNotions: ['Essai, pamphlet', 'Stratégies argumentatives', 'Contraction de texte'] },
          { id: '2de-fr-3', title: 'Le roman et le récit du XVIIIe au XXIe siècle', periodOrTheme: 'Objet d’étude 3', keyNotions: ['Personnage de roman', 'Réalisme et naturalisme', 'Incipit'] },
          { id: '2de-fr-4', title: 'Le théâtre du XVIIe au XXIe siècle & méthode du commentaire composé', periodOrTheme: 'Objet d’étude 4', keyNotions: ['Tragédie classique', 'Plan détaillé', 'Oral type EAF'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC',
        track: 'tronc_commun',
        chapters: [
          { id: '2de-hg-1', title: 'Le monde méditerranéen : empreintes de l’Antiquité et du Moyen Âge', periodOrTheme: 'Histoire', keyNotions: ['Athènes, Rome', 'Trois monothéismes', 'Carrefour méditerranéen'] },
          { id: '2de-hg-2', title: 'XVe–XVIe siècles : ouverture atlantique, Renaissance et Réforme', periodOrTheme: 'Histoire', keyNotions: ['Grandes découvertes', 'Humanisme', 'État royal'] },
          { id: '2de-hg-3', title: 'Environnement, développement et transition démographique (Géographie)', periodOrTheme: 'Géographie', keyNotions: ['Sociétés face aux risques', 'Ressources & tensions', 'Mobilités internationales'] },
          { id: '2de-hg-4', title: 'La liberté, les libertés et la question de document (Méthode)', periodOrTheme: 'EMC & Méthode', keyNotions: ['Libertés publiques', 'Analyse de 2 documents', 'Croquis'] },
        ],
      },
      {
        subjectCode: 'sciences',
        subjectLabel: 'Physique-Chimie & SVT',
        track: 'tronc_commun',
        chapters: [
          { id: '2de-sc-1', title: 'Constitution de la matière, mole, solutions aqueuses et transformations (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Quantité de matière', 'Concentration en masse', 'Stœchiométrie simple'] },
          { id: '2de-sc-2', title: 'Mouvement, principe d’inertie, ondes sonores et optique géométrique (PC)', periodOrTheme: 'Physique-Chimie', keyNotions: ['Vecteur vitesse', 'Lois de Snell-Descartes', 'Spectres lumineux'] },
          { id: '2de-sc-3', title: 'Organisation du vivant, ADN, métabolisme et biodiversité (SVT)', periodOrTheme: 'SVT', keyNotions: ['Cellules spécialisées', 'Enzymes', 'Sélection naturelle'] },
          { id: '2de-sc-4', title: 'Érosion, sédimentation, agrosystèmes et santé humaine (SVT)', periodOrTheme: 'SVT', keyNotions: ['Microbiote', 'Agents pathogènes', 'Sols durables'] },
        ],
      },
      {
        subjectCode: 'ses',
        subjectLabel: 'Sciences Économiques & Sociales (SES) & SNT',
        track: 'tronc_commun',
        chapters: [
          { id: '2de-ses-1', title: 'Création de richesses (PIB, valeur ajoutée) et facteurs de production (SES)', periodOrTheme: 'Économie', keyNotions: ['Entreprises', 'Travail & capital', 'Limites du PIB'] },
          { id: '2de-ses-2', title: 'Formation des prix sur un marché et socialisation des individus (SES)', periodOrTheme: 'Économie & Socio', keyNotions: ['Offre et demande', 'Normes et valeurs', 'Famille & école'] },
          { id: '2de-ses-3', title: 'Internet, Web, données structurées et réseaux sociaux (SNT)', periodOrTheme: 'SNT', keyNotions: ['Protocoles TCP/IP & HTTP', 'HTML/CSS', 'Algorithmes'] },
          { id: '2de-ses-4', title: 'Photographie numérique, géolocalisation et objets connectés (SNT)', periodOrTheme: 'SNT', keyNotions: ['Pixels & métadonnées EXIF', 'Trilatération GPS', 'Capteurs'] },
        ],
      },
    ],
  },
  {
    level_id: 'premiere',
    gradeCode: 'Première',
    level_label: 'Première Générale',
    cycle: 'Lycée',
    tierId: 'coach',
    exam: 'Baccalauréat - Épreuves anticipées',
    mascot_context: {
      savi: 'Savi structure tes révisions des spécialités et du Bac de français (EAF écrit et oral) avec suivi de maîtrise.',
      savia: 'Savia t’aide à maîtriser les plans de dissertation, l’explication linéaire et tes 3 spécialités.',
      tone: 'Analytique, orienté EAF et contrôle continu (palier Coach)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Français — Épreuves Anticipées du Bac (EAF)',
        track: 'tronc_commun',
        chapters: [
          { id: '1re-fr-1', title: 'La poésie du XIXe au XXIe siècle (Baudelaire, Rimbaud, Ponge)', periodOrTheme: 'EAF Objet 1', keyNotions: ['Alchimie poétique', 'Modernité', 'Explication linéaire'] },
          { id: '1re-fr-2', title: 'La littérature d’idées du XVIe au XVIIIe siècle (Montaigne, La Bruyère, Olympe de Gouges)', periodOrTheme: 'EAF Objet 2', keyNotions: ['Dissertation sur œuvre', 'Argumentation', 'Humanisme et Lumières'] },
          { id: '1re-fr-3', title: 'Le roman et le récit du Moyen Âge au XXIe siècle (Prévost, Stendhal, Colette)', periodOrTheme: 'EAF Objet 3', keyNotions: ['Évolution psychologique', 'Commentaire littéraire', 'Écriture du réel'] },
          { id: '1re-fr-4', title: 'Le théâtre du XVIIe au XXIe siècle & préparation complète de l’Oral EAF', periodOrTheme: 'EAF Objet 4', keyNotions: ['Lecture expressive', 'Question de grammaire', 'Entretien sur l’œuvre'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & Enseignement Scientifique',
        track: 'tronc_commun',
        chapters: [
          { id: '1re-hg-1', title: 'L’Europe face aux révolutions (1789–1848) et la France des années 1848–1914', periodOrTheme: 'Histoire', keyNotions: ['Congrès de Vienne', 'IIe et IIIe République', 'Affaire Dreyfus'] },
          { id: '1re-hg-2', title: 'La Première Guerre mondiale : suicide de l’Europe et bouleversements', periodOrTheme: 'Histoire', keyNotions: ['Guerre totale', 'Révolutions russes', 'Traités de paix'] },
          { id: '1re-hg-3', title: 'Métropolisation, espaces ruraux et mondialisation productive (Géographie)', periodOrTheme: 'Géographie', keyNotions: ['Chaînes de valeur', 'Multifonctionnalité', 'Croquis de synthèse'] },
          { id: '1re-hg-4', title: 'Enseignement Scientifique : cristaux, énergie solaire, son & histoire de l’âge de la Terre', periodOrTheme: 'Ens. Scientifique', keyNotions: ['Réaction nucléaire solaire', 'Bilan radiatif', 'Gammes musicales'] },
        ],
      },
      {
        subjectCode: 'spe-maths',
        subjectLabel: 'Spécialité Mathématiques',
        track: 'specialite',
        chapters: [
          { id: '1re-spm-1', title: 'Second degré : forme canonique, discriminant Δ, signe et factorisation', periodOrTheme: 'Algèbre', keyNotions: ['Paraboles', 'Somme et produit des racines', 'Inéquations'] },
          { id: '1re-spm-2', title: 'Suites numériques : arithmétiques, géométriques et modélisation', periodOrTheme: 'Algèbre', keyNotions: ['Sens de variation', 'Sommes de termes', 'Algorithme seuil Python'] },
          { id: '1re-spm-3', title: 'Dérivation locale et globale : tangentes, variations et fonction exponentielle', periodOrTheme: 'Analyse', keyNotions: ['Nombre dérivé', 'Formules de dérivation', 'exp(x)'] },
          { id: '1re-spm-4', title: 'Trigonométrie (cercle trigonométrique) et produit scalaire dans le plan', periodOrTheme: 'Géométrie', keyNotions: ['Radian', 'Théorème d’Al-Kashi', 'Équation de cercle'] },
          { id: '1re-spm-5', title: 'Probabilités conditionnelles, indépendance et variables aléatoires réelles', periodOrTheme: 'Probabilités', keyNotions: ['Arbre pondéré', 'Espérance E(X)', 'Variance'] },
        ],
      },
      {
        subjectCode: 'spe-pc',
        subjectLabel: 'Spécialité Physique-Chimie',
        track: 'specialite',
        chapters: [
          { id: '1re-sppc-1', title: 'Suivi d’une transformation chimique, tableau d’avancement et titrages colorimétriques', periodOrTheme: 'Chimie', keyNotions: ['Réactif limitant', 'Oxydoréduction', 'Spectrophotométrie'] },
          { id: '1re-sppc-2', title: 'Structure des entités organiques et synthèses chimiques', periodOrTheme: 'Chimie organique', keyNotions: ['Polarité', 'Spectroscopie IR', 'Chauffage à reflux'] },
          { id: '1re-sppc-3', title: 'Interactions fondamentales, champs et mécanique des fluides (statique)', periodOrTheme: 'Physique', keyNotions: ['Champ électrostatique/gravitationnel', 'Loi de Mariotte', 'Énergie mécanique'] },
          { id: '1re-sppc-4', title: 'Ondes mécaniques progressives, optique (lentilles convergentes) et photons', periodOrTheme: 'Ondes & Signaux', keyNotions: ['Relation v = λ/T', 'Relation de conjugaison', 'E = hν'] },
        ],
      },
      {
        subjectCode: 'spe-svt',
        subjectLabel: 'Spécialité SVT',
        track: 'specialite',
        chapters: [
          { id: '1re-spsvt-1', title: 'Transmission, variation et expression du patrimoine génétique', periodOrTheme: 'Génétique', keyNotions: ['Réplication semi-conservative', 'Transcription & traduction', 'Mutations'] },
          { id: '1re-spsvt-2', title: 'La dynamique interne de la Terre : structure du globe et convergence lithosphérique', periodOrTheme: 'Géologie', keyNotions: ['Ondes sismiques', 'Subduction', 'Collision continentale'] },
          { id: '1re-spsvt-3', title: 'Écosystèmes, services écosystémiques et gestion durable', periodOrTheme: 'Écologie', keyNotions: ['Flux de matière/énergie', 'Résilience', 'Perturbations humaines'] },
          { id: '1re-spsvt-4', title: 'Immunité innée, adaptative et médecine préventive (vaccination)', periodOrTheme: 'Corps humain', keyNotions: ['Anticorps', 'Lymphocytes T & B', 'Mémoire immunitaire'] },
        ],
      },
      {
        subjectCode: 'spe-hggsp',
        subjectLabel: 'Spécialité HGGSP',
        track: 'specialite',
        chapters: [
          { id: '1re-hggsp-1', title: 'Comprendre un régime politique : la démocratie (Athènes à nos jours)', periodOrTheme: 'Thème 1', keyNotions: ['Démocratie directe/représentative', 'Fragilités', 'UE'] },
          { id: '1re-hggsp-2', title: 'Analyser les dynamiques des puissances internationales (Ottomans, Russie, États-Unis)', periodOrTheme: 'Thème 2', keyNotions: ['Hard & Soft Power', 'Essor et déclin', 'Langue & numérique'] },
          { id: '1re-hggsp-3', title: 'Étudier les divisions politiques du monde : les frontières', periodOrTheme: 'Thème 3', keyNotions: ['Tracer, franchir, contester', 'Limes & Schengen', 'Frontières maritimes'] },
          { id: '1re-hggsp-4', title: 'S’informer & analyser les relations entre États et religions', periodOrTheme: 'Thèmes 4 & 5', keyNotions: ['Révolutions de l’information', 'Laïcité', 'Géopolitique'] },
        ],
      },
    ],
  },
  {
    level_id: 'terminale',
    gradeCode: 'Terminale',
    level_label: 'Terminale Générale',
    cycle: 'Lycée',
    tierId: 'coach',
    exam: 'Baccalauréat',
    mascot_context: {
      savi: 'Savi accompagne la dernière ligne droite : annales Bac, simulateur d’objectifs, philosophie et Grand Oral.',
      savia: 'Savia optimise tes révisions par répétition espacée et prépare tes copies d’examen avec rigueur.',
      tone: 'Analytique, focalisé Baccalauréat & Grand Oral (palier Coach)',
    },
    subjects: [
      {
        subjectCode: 'francais',
        subjectLabel: 'Philosophie (Tronc commun Bac)',
        track: 'tronc_commun',
        chapters: [
          { id: 'term-ph-1', title: 'La conscience, l’inconscient et le sujet face au temps', periodOrTheme: 'Notions 1', keyNotions: ['Descartes, Freud', 'Identité personnelle', 'Problématisation'] },
          { id: 'term-ph-2', title: 'La liberté, le devoir et le bonheur', periodOrTheme: 'Notions 2', keyNotions: ['Kant, Spinoza', 'Libre arbitre vs déterminisme', 'Morale'] },
          { id: 'term-ph-3', title: 'La vérité, la raison et la science', periodOrTheme: 'Notions 3', keyNotions: ['Popper, Platon', 'Démonstration vs interprétation', 'Doute'] },
          { id: 'term-ph-4', title: 'L’État, la justice, le travail, la technique et l’art', periodOrTheme: 'Notions 4', keyNotions: ['Rousseau, Arendt', 'Contrat social', 'Dissertation & explication de texte'] },
        ],
      },
      {
        subjectCode: 'histoire-geo',
        subjectLabel: 'Histoire-Géographie & EMC (Tronc commun)',
        track: 'tronc_commun',
        chapters: [
          { id: 'term-hg-1', title: 'Fragilités des démocraties, totalitarismes et Seconde Guerre mondiale (1929–1945)', periodOrTheme: 'Histoire', keyNotions: ['Crise de 1929', 'Régimes totalitaires', 'Reconstruction 1945'] },
          { id: 'term-hg-2', title: 'Nouveaux rapports de puissance et enjeux politiques (1945–1991 et depuis 1991)', periodOrTheme: 'Histoire', keyNotions: ['Fin de la Guerre froide', 'Trente Glorieuses', 'Monde multipolaire'] },
          { id: 'term-hg-3', title: 'Mers et océans au cœur de la mondialisation & dynamiques territoriales inégales', periodOrTheme: 'Géographie', keyNotions: ['Routes maritimes', 'ZEE', 'Métropoles et intégration'] },
          { id: 'term-hg-4', title: 'L’Union européenne dans la mondialisation et la France face aux mutations (Géographie)', periodOrTheme: 'Géographie & EMC', keyNotions: ['Territoires transfrontaliers', 'Démocratie contemporaine', 'Questions problématisées'] },
        ],
      },
      {
        subjectCode: 'spe-maths',
        subjectLabel: 'Spécialité Mathématiques (Bac)',
        track: 'specialite',
        chapters: [
          { id: 'term-spm-1', title: 'Combinatoire, dénombrement, suites (récurrence) et limites de suites', periodOrTheme: 'Algèbre & Suites', keyNotions: ['Raisonnement par récurrence', 'Théorème des gendarmes', 'Suites monotones bornées'] },
          { id: 'term-spm-2', title: 'Limites de fonctions, continuité (TVI), dérivation composée et convexité', periodOrTheme: 'Analyse', keyNotions: ['Asymptotes', 'Point d’inflexion', 'Fonction logarithme népérien ln'] },
          { id: 'term-spm-3', title: 'Primitives, équations différentielles (y’=ay+b) et calcul intégral', periodOrTheme: 'Analyse', keyNotions: ['Intégration par parties', 'Aire sous la courbe', 'Valeur moyenne'] },
          { id: 'term-spm-4', title: 'Vecteurs, droites et plans de l’espace, produit scalaire et orthogonalité', periodOrTheme: 'Géométrie 3D', keyNotions: ['Représentation paramétrique', 'Équation cartésienne de plan', 'Projeté orthogonal'] },
          { id: 'term-spm-5', title: 'Loi binomiale, somme de variables aléatoires, concentration et loi des grands nombres', periodOrTheme: 'Probabilités', keyNotions: ['Espérance & variance', 'Inégalité de Bienaymé-Tchebychev', 'Sujets Bac'] },
        ],
      },
      {
        subjectCode: 'spe-pc',
        subjectLabel: 'Spécialité Physique-Chimie (Bac)',
        track: 'specialite',
        chapters: [
          { id: 'term-sppc-1', title: 'Transformations acide-base, pH, cinétique chimique et piles/électrolyse', periodOrTheme: 'Chimie', keyNotions: ['pKa & constante d’équilibre', 'Temps de demi-réaction', 'Capacité d’une pile'] },
          { id: 'term-sppc-2', title: 'Stratégies de synthèse organique et spectroscopies', periodOrTheme: 'Chimie', keyNotions: ['Rendement', 'Groupes caractéristiques', 'Optimisation'] },
          { id: 'term-sppc-3', title: 'Mécanique de Newton : projectiles, satellites (Kepler) et mouvement dans un champ uniforme', periodOrTheme: 'Physique', keyNotions: ['2e loi de Newton', 'Vitesse satellite', 'Trajectoire parabolique'] },
          { id: 'term-sppc-4', title: 'Thermodynamique (1er principe), ondes (diffraction, interférences, Doppler) et circuit RC', periodOrTheme: 'Physique & Énergie', keyNotions: ['Constante de temps τ=RC', 'Interfrange', 'Effet Doppler'] },
        ],
      },
      {
        subjectCode: 'spe-svt',
        subjectLabel: 'Spécialité SVT (Bac)',
        track: 'specialite',
        chapters: [
          { id: 'term-spsvt-1', title: 'Origine du génotype des individus et complexification des génomes', periodOrTheme: 'Génétique & Évolution', keyNotions: ['Méiose & brassages', 'Transferts horizontaux', 'Arbres phylogénétiques'] },
          { id: 'term-spsvt-2', title: 'À la recherche du passé géologique et des climats de la Terre', periodOrTheme: 'Géologie & Climat', keyNotions: ['Datation relative/absolue', 'Effet de serre', 'Carottes glaciaires'] },
          { id: 'term-spsvt-3', title: 'De la plante sauvage à la plante domestiquée et photosynthèse', periodOrTheme: 'Biologie végétale', keyNotions: ['Reproduction végétale', 'Chloroplastes & ATP', 'Sélection variétale'] },
          { id: 'term-spsvt-4', title: 'Comportement, mouvement, contrôle des flux de glucose et stress chronique', periodOrTheme: 'Corps humain', keyNotions: ['Réflexe myotatique', 'Glycogénolyse', 'Cortisol & adaptabilité'] },
        ],
      },
      {
        subjectCode: 'spe-hggsp',
        subjectLabel: 'Spécialité HGGSP (Bac)',
        track: 'specialite',
        chapters: [
          { id: 'term-hggsp-1', title: 'De nouveaux espaces de conquête (océans et espace)', periodOrTheme: 'Thème 1', keyNotions: ['Course à l’espace', 'Dissuasion & ZEE', 'Coopération ISS'] },
          { id: 'term-hggsp-2', title: 'Faire la guerre, faire la paix : formes de conflits et modes de résolution', periodOrTheme: 'Thème 2', keyNotions: ['Clausewitz', 'Guerres asymétriques', 'ONU & traités de paix'] },
          { id: 'term-hggsp-3', title: 'Histoire et mémoires des conflits (Première Guerre mondiale, Algérie, génocides)', periodOrTheme: 'Thème 3', keyNotions: ['Histoire vs mémoire', 'Justice internationale', 'Réconciliation'] },
          { id: 'term-hggsp-4', title: 'Identifier, protéger et valoriser le patrimoine + l’environnement et la connaissance', periodOrTheme: 'Thèmes 4–6', keyNotions: ['UNESCO (Carthage/Tunis)', 'Changement climatique', 'Sociétés du savoir'] },
        ],
      },
    ],
  },
];

export function getAefeLevelTree(gradeCode: string): AefeLevelTree | undefined {
  const normalized = gradeCode === '2nde' ? 'Seconde' : gradeCode === '1re' ? 'Première' : gradeCode;
  return AEFE_CURRICULUM_TREE.find((level) => level.gradeCode === normalized);
}
