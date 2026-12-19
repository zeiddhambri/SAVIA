import type { Locale } from '../i18n/translations.ts';

export interface ComplianceSection {
  id: string;
  tabLabel: string;
  title: string;
  scopeBadge: string;
  summary: string;
  obligations: string[];
  warningNote?: string;
}

export interface MarketingTestimonial {
  id: string;
  authorLabel: string;
  roleLabel: string;
  location: string;
  quote: string;
  consentStatus: 'exemple_editorial_en_attente_consentement';
  consentBadge: string;
}

export interface SeedBlogArticle {
  slug: string;
  locale: Locale;
  category: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  authorLabel: string;
  readingMinutes: number;
}

export const COMPLIANCE_SECTIONS: ComplianceSection[] = [
  {
    id: 'data_protection',
    tabLabel: 'Données personnelles',
    title: 'Protection des données (Tunisie Loi n° 2004-63 & principes RGPD)',
    scopeBadge: 'Tunisie (INPDP) + International (UE / RGPD)',
    summary:
      'SAVIA applique une conception sobre (minimisation des données, journalisation des accès sensibles et export/suppression à la demande). Avant l’ouverture commerciale, une validation juridique formelle et une déclaration/autorisation auprès de l’INPDP restent nécessaires.',
    obligations: [
      'Déclaration / autorisation préalable auprès de l’Instance Nationale de Protection des Données Personnelles (INPDP) en Tunisie pour tout traitement automatisé de données personnelles.',
      'Désignation d’un référent protection des données (DPO / correspondant) et tenue d’un registre des traitements (hébergement, IA, paiements, messagerie).',
      'Encadrement contractuel des transferts hors Tunisie (clauses contractuelles types et garanties équivalentes pour Cloud SQL, Firebase Auth et API IA).',
      'Droits d’accès, de rectification, de portabilité (export JSON disponible) et d’effacement complet du compte.',
      'Politique de conservation limitée : aucun document importé dans le générateur IA n’est stocké sur disque ; les historiques du tuteur sont bornés.',
    ],
  },
  {
    id: 'minors_consent',
    tabLabel: 'Mineurs & Consentement',
    title: 'Protection des mineurs et consentement parental vérifiable',
    scopeBadge: 'Priorité absolue · Zéro publicité',
    summary:
      'Une simple case à cocher « J’ai l’accord de mes parents » ne constitue PAS une conformité juridique suffisante ni en droit tunisien (Loi n° 2004-63, protection de l’enfance) ni au titre du RGPD (art. 8).',
    warningNote:
      'Point de vigilance majeur : SAVIA intègre des consentements granulaires horodatés et une liaison parent-enfant par code famille, mais le déploiement commercial doit compléter ce dispositif par une vérification d’identité ou double validation du représentant légal (e-mail vérifié / justificatif / moyen de paiement au nom du parent).',
    obligations: [
      'Recueillir le consentement préalable, libre, éclairé et spécifique du tuteur légal pour chaque finalité (suivi pédagogique, usage du tuteur IA, partage enseignant).',
      'Permettre le retrait immédiat d’un consentement sans pénaliser l’accès aux cours statiques.',
      'Interdire strictement toute publicité comportementale, revente de données ou classement public nominatif entre mineurs.',
      'Filtrer les données personnelles sensibles dans les échanges avec l’IA et ne jamais demander d’adresse, numéro de téléphone ou photo d’identité à l’enfant.',
    ],
  },
  {
    id: 'payments_security',
    tabLabel: 'Paiements & Facturation',
    title: 'Sécurité des paiements et délégation PCI-DSS',
    scopeBadge: 'Zéro stockage de carte bancaire',
    summary:
      'SAVIA ne collecte, ne transite et ne stocke jamais de numéro de carte bancaire, de cryptogramme ni d’identifiant e-Dinar. Tous les règlements futurs sont délégués à des pages de paiement hébergées certifiées.',
    obligations: [
      'Intégration modulaire prévue pour la Tunisie (Konnect, Paymee, Flouci, ClickToPay/SMT) et l’international (Stripe Checkout).',
      'Activation commerciale conditionnée à la configuration des clés serveur, à la validation des webhooks signés et à la recette bancaire réelle.',
      'Émission de factures et références comptables conformes à la réglementation fiscale tunisienne (matricule fiscal, TVA applicable, mentions légales de l’éditeur) à valider par un expert-comptable.',
      'Aucune simulation de paiement réussi : les demandes sans prestataire actif restent explicitement en statut « en attente de configuration ».',
    ],
  },
  {
    id: 'cgu_cgv',
    tabLabel: 'CGU & CGV',
    title: 'Conditions Générales d’Utilisation (CGU) & de Vente (CGV)',
    scopeBadge: 'Cadre contractuel à faire valider par un avocat',
    summary:
      'Ce socle présente les rubriques obligatoires à finaliser avant la mise en ligne commerciale payante en Tunisie et à l’international.',
    obligations: [
      'CGU : objet éducatif (complément scolaire non diplômant), règles d’usage acceptable, responsabilité limitée sur les réponses IA (vérification humaine recommandée), intégrité académique.',
      'CGV : détail des 3 offres (SAVIA Découverte, SAVIA Premium, SAVIA Famille), devise (TND / EUR), périodicité mensuelle ou annuelle, période d’essai facultative et conditions de renouvellement.',
      'Modalités d’annulation, droit de rétractation applicable selon le pays de résidence du client, et suspension de compte en cas d’impayé ou d’abus.',
      'Mentions légales complètes : dénomination sociale, siège social, registre national des entreprises (RNE), adresse de contact et hébergeur.',
    ],
  },
  {
    id: 'intellectual_property',
    tabLabel: 'Propriété intellectuelle',
    title: 'Propriété intellectuelle des contenus pédagogiques',
    scopeBadge: 'Sources documentées & droits réservés',
    summary:
      'SAVIA distingue clairement ses contenus originaux, les références aux programmes publics et les contenus assistés par IA.',
    obligations: [
      'Les cours originaux, fiches, exercices, illustrations de Savi/Savia, interfaces et code source demeurent la propriété exclusive de l’éditeur de SAVIA.',
      'Ne pas reproduire intégralement d’ouvrages scolaires protégés par le droit d’auteur ni de sujets officiels sans autorisation ou citation conforme.',
      'Identifier systématiquement les exercices, corrigés et sujets blancs générés par IA pour préserver la transparence pédagogique.',
      'Ne revendiquer aucune homologation ni labellisation officielle AEFE / Éducation nationale / Ministère tunisien sans accord écrit.',
    ],
  },
];

export const MARKETING_TESTIMONIALS: MarketingTestimonial[] = [
  {
    id: 't1',
    authorLabel: 'Amina B.',
    roleLabel: 'Mère de deux élèves (CE2 et 4e)',
    location: 'Tunis',
    quote:
      'La distinction entre compétences acquises et compétences non encore évaluées nous évite beaucoup de stress à la maison. On sait exactement quoi réviser ensemble le week-end.',
    consentStatus: 'exemple_editorial_en_attente_consentement',
    consentBadge: 'Témoignage illustratif — consentement écrit requis avant publication commerciale',
  },
  {
    id: 't2',
    authorLabel: 'Karim M.',
    roleLabel: 'Professeur de Mathématiques (Collège)',
    location: 'La Marsa',
    quote:
      'Pouvoir repérer rapidement les difficultés communes d’une classe et assigner une fiche ciblée en deux clics fait gagner un temps précieux pendant la semaine.',
    consentStatus: 'exemple_editorial_en_attente_consentement',
    consentBadge: 'Témoignage illustratif — consentement écrit requis avant publication commerciale',
  },
  {
    id: 't3',
    authorLabel: 'Ines S.',
    roleLabel: 'Élève de Première',
    location: 'Sfax',
    quote:
      'Dans SAVIA Campus, j’apprécie surtout les simulations chronométrées et le coach qui me pose des questions pour trouver la méthode moi-même plutôt que de donner la réponse toute faite.',
    consentStatus: 'exemple_editorial_en_attente_consentement',
    consentBadge: 'Témoignage illustratif — consentement écrit requis avant publication commerciale',
  },
];

export const INITIAL_BLOG_ARTICLES: SeedBlogArticle[] = [
  {
    slug: 'organiser-revisions-cp-cm2-sans-stress',
    locale: 'fr',
    category: 'Parentalité & Méthode',
    title: 'Comment organiser des séances de révision sereines du CP au CM2 ?',
    excerpt:
      'Des routines courtes, une progression visible et des encouragements centrés sur l’effort pour ancrer les acquis durablement.',
    authorLabel: 'Équipe pédagogique SAVIA',
    readingMinutes: 4,
    contentMarkdown: `### Privilégier la régularité plutôt que la durée
En primaire, trois séances de 15 à 20 minutes par semaine valent mieux qu’une longue révision le dimanche soir. Un rythme court préserve la concentration et la confiance de l’enfant.

### Valoriser l’effort et l’erreur utile
Une compétence n’est jamais déclarée « acquise » après un seul exercice réussi : elle se construit par essais successifs. Sur SAVIA Kids, chaque tentative sérieuse et chaque reprise après une erreur sont encouragées.

### Suivre sans comparer
Évitez les comparaisons avec les camarades ou les frères et sœurs. Appuyez-vous sur quatre repères clairs : acquise, en cours d’acquisition, à renforcer, et non encore évaluée.`,
  },
  {
    slug: 'preparer-brevet-bac-simulations-chronometrees',
    locale: 'fr',
    category: 'Collège & Lycée',
    title: 'Réussir le Brevet et le Baccalauréat grâce aux simulations chronométrées',
    excerpt:
      'Pourquoi s’entraîner dans les conditions réelles de temps change la gestion du stress et la qualité des copies.',
    authorLabel: 'Pôle SAVIA Campus',
    readingMinutes: 5,
    contentMarkdown: `### Maîtriser le découpage du temps
Pendant un examen écrit, lire l’ensemble du sujet, bâtir un brouillon structuré et relire sa copie comptent presque autant que la connaissance pure du cours.

### Distinguer sujets officiels et entraînements générés par IA
SAVIA Campus affiche systématiquement la provenance de chaque sujet. Les annales de référence servent à comprendre les attentes du jury, tandis que les entraînements IA offrent des variantes supplémentaires ciblées sur vos points faibles.

### Transformer chaque simulation en plan d’action
Après chaque épreuve blanche, notez deux points solides et une seule priorité de méthode pour la semaine suivante.`,
  },
  {
    slug: 'protection-mineurs-ia-educative',
    locale: 'fr',
    category: 'Confiance & Numérique',
    title: 'IA éducative et protection des mineurs : les garanties indispensables',
    excerpt:
      'Comment concilier accompagnement personnalisé par l’IA, respect de la vie privée et rôle irremplaçable des parents et enseignants.',
    authorLabel: 'Direction Conformité SAVIA',
    readingMinutes: 4,
    contentMarkdown: `### Un tuteur qui guide sans remplacer l’effort
L’IA pédagogique doit expliquer, donner des indices progressifs et encourager la vérification. Elle ne doit ni faire les devoirs à la place de l’élève ni créer de dépendance.

### Minimisation des données et transparence
Ne saisissez jamais de données personnelles sensibles (adresse, téléphone, identité complète) dans un outil d’IA. En Tunisie (Loi n° 2004-63) comme en Europe (RGPD), le consentement parental granulaire est essentiel.

### Contrôle humain permanent
Les parents conservent la main sur l’activation du tuteur IA, la consultation des synthèses pédagogiques (sans exposer les brouillons bruts) et la suppression ou l’export des données du compte.`,
  },
  {
    slug: 'how-savia-supports-bilingual-families',
    locale: 'en',
    category: 'International Families',
    title: 'Supporting French-curriculum students in Tunisia and abroad',
    excerpt:
      'Clear progression milestones, gentle AI guidance, and transparent parent dashboards across primary, middle, and high school.',
    authorLabel: 'SAVIA Editorial Team',
    readingMinutes: 3,
    contentMarkdown: `### Structured progression from Grade 1 to Grade 12
SAVIA separates playful primary exploration (SAVIA Kids) from mature middle and high school exam preparation (SAVIA Campus).

### Honest progress states
Parents always see whether a skill is mastered, in progress, needs reinforcement, or has simply not been evaluated yet.

### Built for peace of mind
Zero behavioral ads, modular payment gateways without storing card details, and full data export controls.`,
  },
  {
    slug: 'كيف-نرافق-التلميذ-في-المراجعة-اليومية',
    locale: 'ar',
    category: 'إرشادات الأولياء',
    title: 'كيف نرافق التلميذ في المراجعة اليومية بثقة وهدوء؟',
    excerpt:
      'نصائح عملية لتنظيم الوقت بين المدرسة والمنزل ومتابعة التقدّم دون ضغط أو مقارنة سلبية.',
    authorLabel: 'الفريق التربوي لمنصة SAVIA',
    readingMinutes: 3,
    contentMarkdown: `### الاستمرارية أهم من طول الجلسة
تساعد الجلسات القصيرة والمنتظمة التلميذ على ترسيخ المفاهيم الأساسية دون إرهاق أو ملل.

### التمييز بين الكفايات المقيّمة وغير المقيّمة
لا تعني الكفاية التي لم تُقيّم بعد أن التلميذ يواجه صعوبة فيها، بل فقط أنه لم يتدرّب عليها بعد.

### دور الأولياء والأساتذة
تبقى التكنولوجيا أداة مساعدة لتعزيز الفهم، بينما يظل التوجيه الإنساني والحوار اليومي أساس النجاح.`,
  },
];

export const MARKETING_PILLARS = [
  {
    id: 'kids',
    title: 'SAVIA Kids (CP – CM2)',
    badge: 'Primaire · Univers ludique',
    summary:
      'Cinq mondes éducatifs illustrés, des leçons en 10 étapes, des exercices interactifs variés et une gamification coopérative fondée sur les Étoiles SAVIA.',
    highlights: [
      'Français, Mathématiques, Questionner le monde, Histoire-Géo, Langues',
      'Savi & Savia IA en 6 modes adaptés à l’âge',
      'Zéro classement compétitif anxiogène',
    ],
  },
  {
    id: 'campus',
    title: 'SAVIA Campus (6e – Terminale)',
    badge: 'Collège & Lycée · Focus examens',
    summary:
      'Une interface mature dédiée à l’autonomie, aux fiches de synthèse, aux simulations chronométrées Brevet / EAF / Baccalauréat et à l’exploration d’orientation.',
    highlights: [
      'Cours structurés, exercices corrigés, quiz, annales et devoirs',
      'Simulateur de moyenne & mention Brevet / Baccalauréat',
      'Coach IA méthodologique respectant l’intégrité académique',
    ],
  },
  {
    id: 'pro',
    title: 'SAVIA Parents & Enseignants',
    badge: 'Suivi rigoureux & protection des mineurs',
    summary:
      'Tableaux de bord professionnels avec distinction des 4 états de maîtrise, gestion multi-enfants, classes, devoirs, parcours personnalisés et messagerie sécurisée.',
    highlights: [
      'Consentements parentaux granulaires et journalisation des accès',
      'Recommandations pédagogiques hebdomadaires concrètes',
      'Export des données et contrôle complet de l’accès IA',
    ],
  },
];
