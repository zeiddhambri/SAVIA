export type Locale = 'fr' | 'en' | 'ar';

export interface TranslationDict {
  dir: 'ltr' | 'rtl';
  brandTagline: string;
  navHome: string;
  navPaths: string;
  navSubjects: string;
  navChallenges: string;
  navParents: string;
  navHowItWorks: string;
  navPricing: string;
  navLogin: string;
  navSignup: string;
  navLogout: string;
  navSpaces: string;
  heroBadge: string;
  heroTitle: string;
  heroSecondaryTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  gradesTitle: string;
  gradesSubtitle: string;
  subjectsTitle: string;
  subjectsSubtitle: string;
  gamificationTitle: string;
  gamificationSubtitle: string;
  meetSaviTitle: string;
  meetSaviIntro: string;
  personalizedTitle: string;
  personalizedSubtitle: string;
  parentsTitle: string;
  parentsSubtitle: string;
  parentsCta: string;
  finalCtaTitle: string;
  finalCtaText: string;
  finalCtaButton: string;
  footerAbout: string;
  footerParents: string;
  footerContact: string;
  footerPrivacy: string;
  footerTerms: string;
  roleStudent: string;
  roleParent: string;
  roleTeacher: string;
  roleContentManager: string;
  roleAdmin: string;
  langLabel: string;
  navBlog: string;
  navDiscover: string;
  pricingTitle: string;
  pricingSubtitle: string;
  monthlyLabel: string;
  annualLabel: string;
  annualSaveBadge: string;
  noSimulatedPaymentNote: string;
  legalTitle: string;
  blogTitle: string;
  blogSubtitle: string;
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  fr: {
    dir: 'ltr',
    brandTagline: 'Chaque jour, un pas vers la réussite.',
    navHome: 'Accueil',
    navPaths: 'Mon parcours',
    navSubjects: 'Matières',
    navChallenges: 'Défis',
    navParents: 'Parents',
    navHowItWorks: 'Fonctionnement',
    navPricing: 'Tarifs',
    navLogin: 'Connexion',
    navSignup: 'Inscription',
    navLogout: 'Déconnexion',
    navSpaces: 'Mon espace',
    heroBadge: 'TON AVENTURE COMMENCE ICI !',
    heroTitle: 'Apprendre, c’est toute une aventure !',
    heroSecondaryTitle: 'Et si tu devenais le héros de tes apprentissages ?',
    heroSubtitle:
      'Explore, joue, découvre et relève des défis. Avec SAVIA, chaque petite victoire te rapproche de tes grands rêves !',
    heroPrimaryCta: 'C’est parti ! 🚀',
    heroSecondaryCta: 'Découvrir SAVIA',
    gradesTitle: 'Tu es en quelle classe ?',
    gradesSubtitle:
      'Du CP à la Terminale, choisis ton univers d’apprentissage adapté à ton âge et à tes objectifs.',
    subjectsTitle: 'Découvre toutes les aventures qui t’attendent !',
    subjectsSubtitle:
      'Chaque matière devient un terrain d’exploration avec des leçons claires et des défis interactifs.',
    gamificationTitle: 'Les défis SAVIA',
    gamificationSubtitle:
      'Une chasse au trésor éducative pour rester motivé jour après jour, sans pression ni classement injuste.',
    meetSaviTitle: 'Rencontre Savi & Savia, tes compagnons',
    meetSaviIntro:
      'Connecté en tant que garçon ? Savi t’accompagne pas à pas ! Connectée en tant que fille ? Savia est à tes côtés pour t’aider et célébrer chaque victoire !',
    personalizedTitle: 'Chacun avance à son rythme.',
    personalizedSubtitle:
      'Un accompagnement intelligent qui s’ajuste à tes forces et t’aide là où tu en as besoin.',
    parentsTitle: 'Et si votre enfant apprenait avec plaisir ?',
    parentsSubtitle:
      'Un environnement structuré, rassurant et conforme aux programmes pour accompagner la réussite scolaire en toute sérénité.',
    parentsCta: 'Découvrir l’espace parents',
    finalCtaTitle: 'Prêt à commencer ton aventure ?',
    finalCtaText: 'Rejoins SAVIA et découvre le plaisir de progresser chaque jour.',
    finalCtaButton: 'Je commence maintenant ! 🚀',
    footerAbout: 'À propos de SAVIA',
    footerParents: 'Espace parents',
    footerContact: 'Contact',
    footerPrivacy: 'Confidentialité',
    footerTerms: 'Conditions d’utilisation',
    roleStudent: 'Élève',
    roleParent: 'Parent',
    roleTeacher: 'Enseignant',
    roleContentManager: 'Gestionnaire de contenus',
    roleAdmin: 'Administrateur',
    langLabel: 'FR',
    navBlog: 'Blog',
    navDiscover: 'Découvrir SAVIA',
    pricingTitle: 'Choisissez l’offre adaptée à votre famille',
    pricingSubtitle:
      'Trois formules transparentes et configurables. Aucun paiement réel n’est déclenché ni simulé tant que les prestataires ne sont pas activés.',
    monthlyLabel: 'Mensuel',
    annualLabel: 'Annuel',
    annualSaveBadge: '−20 % environ',
    noSimulatedPaymentNote:
      'Aucun numéro de carte bancaire n’est stocké sur SAVIA. Aucun paiement réussi n’est simulé.',
    legalTitle: 'Conformité, protection des mineurs & cadre juridique',
    blogTitle: 'Le blog éducatif SAVIA',
    blogSubtitle:
      'Guides pratiques pour les parents, méthodes de révision pour les élèves et engagements de confiance numérique.',
  },
  en: {
    dir: 'ltr',
    brandTagline: 'Every day, a step toward success.',
    navHome: 'Home',
    navPaths: 'My Path',
    navSubjects: 'Subjects',
    navChallenges: 'Challenges',
    navParents: 'Parents',
    navHowItWorks: 'How it works',
    navPricing: 'Pricing',
    navLogin: 'Log in',
    navSignup: 'Sign up',
    navLogout: 'Log out',
    navSpaces: 'My Space',
    heroBadge: 'YOUR ADVENTURE STARTS HERE!',
    heroTitle: 'Learning is a wonderful adventure!',
    heroSecondaryTitle: 'What if you became the hero of your own learning?',
    heroSubtitle:
      'Explore, play, discover, and take on challenges. With SAVIA, every small victory brings you closer to your biggest dreams!',
    heroPrimaryCta: 'Let’s go! 🚀',
    heroSecondaryCta: 'Discover SAVIA',
    gradesTitle: 'What grade are you in?',
    gradesSubtitle:
      'From 1st to 12th grade, pick a learning world tailored to your age and goals.',
    subjectsTitle: 'Discover all the adventures waiting for you!',
    subjectsSubtitle:
      'Every subject becomes an exciting quest with clear lessons and interactive challenges.',
    gamificationTitle: 'SAVIA Challenges',
    gamificationSubtitle:
      'An educational treasure hunt designed to keep you motivated day after day.',
    meetSaviTitle: 'Meet Savi & Savia, your learning companions',
    meetSaviIntro:
      'Logged in as a boy? Savi guides and cheers you on! Logged in as a girl? Savia is right by your side to help you succeed!',
    personalizedTitle: 'Everyone progresses at their own pace.',
    personalizedSubtitle:
      'Smart guidance that adapts to your strengths and supports you whenever you need a hand.',
    parentsTitle: 'What if your child genuinely enjoyed learning?',
    parentsSubtitle:
      'A structured, reassuring, curriculum-aligned environment to support school success with peace of mind.',
    parentsCta: 'Explore the parent area',
    finalCtaTitle: 'Ready to start your adventure?',
    finalCtaText: 'Join SAVIA and discover the joy of progressing every day.',
    finalCtaButton: 'Start now! 🚀',
    footerAbout: 'About SAVIA',
    footerParents: 'Parent area',
    footerContact: 'Contact',
    footerPrivacy: 'Privacy policy',
    footerTerms: 'Terms of service',
    roleStudent: 'Student',
    roleParent: 'Parent',
    roleTeacher: 'Teacher',
    roleContentManager: 'Content Manager',
    roleAdmin: 'Administrator',
    langLabel: 'EN',
    navBlog: 'Blog',
    navDiscover: 'Discover SAVIA',
    pricingTitle: 'Choose the right plan for your family',
    pricingSubtitle:
      'Three transparent, configurable plans. No real payment is charged or simulated until payment providers are activated.',
    monthlyLabel: 'Monthly',
    annualLabel: 'Annual',
    annualSaveBadge: 'Save ~20%',
    noSimulatedPaymentNote:
      'No credit card numbers are ever stored on SAVIA. No successful payment is simulated.',
    legalTitle: 'Compliance, child safety & legal framework',
    blogTitle: 'SAVIA Educational Blog',
    blogSubtitle:
      'Practical guides for parents, study methods for students, and digital trust commitments.',
  },
  ar: {
    dir: 'rtl',
    brandTagline: 'كل يوم، خطوة نحو النجاح.',
    navHome: 'الرئيسية',
    navPaths: 'مساري',
    navSubjects: 'المواد',
    navChallenges: 'التحديات',
    navParents: 'الأولياء',
    navHowItWorks: 'كيف تعمل المنصة',
    navPricing: 'الأسعار',
    navLogin: 'تسجيل الدخول',
    navSignup: 'إنشاء حساب',
    navLogout: 'خروج',
    navSpaces: 'فضائي',
    heroBadge: 'مغامرتك تبدأ من هنا!',
    heroTitle: 'التعلّم مغامرة ممتعة كل يوم!',
    heroSecondaryTitle: 'ماذا لو أصبحتَ بطل رحلتك الدراسية؟',
    heroSubtitle:
      'استكشف، العب، تعلّم وخُض التحديات. مع SAVIA، كل خطوة صغيرة تقرّبك من أحلامك الكبيرة!',
    heroPrimaryCta: 'هيا نبدأ! 🚀',
    heroSecondaryCta: 'اكتشف SAVIA',
    gradesTitle: 'في أيّ قسم تدرس؟',
    gradesSubtitle:
      'من التحضيري إلى البكالوريا، اختر المسار التعليمي المناسب لعمرك وأهدافك.',
    subjectsTitle: 'اكتشف جميع المغامرات التي تنتظرك!',
    subjectsSubtitle:
      'كل مادة تتحول إلى تجربة استكشاف تفاعلية مع دروس واضحة وتمارين ممتعة.',
    gamificationTitle: 'تحديات SAVIA',
    gamificationSubtitle:
      'رحلة كنز تعليمية تشجّعك على التقدّم يومياً بمتعة وثقة.',
    meetSaviTitle: 'تعرّف على سافي وسافيا، رفيقَي التعلّم',
    meetSaviIntro:
      'عند الاتصال كولد يرافقك سافي ويساعدك خطوة بخطوة، وعند الاتصال كبنت ترافقك سافيا وتشجّعك في كل تحدٍ!',
    personalizedTitle: 'كل تلميذ يتقدّم بالنسق المناسب له.',
    personalizedSubtitle:
      'مرافقة ذكية تتكيّف مع مستواك وتدعمك في كل مرحلة.',
    parentsTitle: 'ماذا لو تعلّم ابنكم بشغف ومتعة؟',
    parentsSubtitle:
      'بيئة تعليمية منظّمة ومطمئنة ومتوافقة مع البرامج الرسمية لمتابعة النجاح الدراسي بثقة.',
    parentsCta: 'اكتشف فضاء الأولياء',
    finalCtaTitle: 'هل أنت مستعد لبدء مغامرتك؟',
    finalCtaText: 'انضم إلى SAVIA واكتشف متعة التقدّم كل يوم.',
    finalCtaButton: 'أبدأ الآن! 🚀',
    footerAbout: 'حول SAVIA',
    footerParents: 'فضاء الأولياء',
    footerContact: 'اتصل بنا',
    footerPrivacy: 'الخصوصية',
    footerTerms: 'شروط الاستخدام',
    roleStudent: 'تلميذ',
    roleParent: 'وليّ أمر',
    roleTeacher: 'أستاذ',
    roleContentManager: 'مسؤول المحتوى',
    roleAdmin: 'مدير النظام',
    langLabel: 'AR',
    navBlog: 'المدوّنة',
    navDiscover: 'اكتشف سافيا',
    pricingTitle: 'اختر الباقة المناسبة لعائلتك',
    pricingSubtitle:
      'ثلاث باقات واضحة وقابلة للضبط من الإدارة. لا يتم تنفيذ أي دفع حقيقي أو محاكاة دفع قبل تفعيل مزوّدي الدفع.',
    monthlyLabel: 'شهري',
    annualLabel: 'سنوي',
    annualSaveBadge: 'توفير يقارب 20%',
    noSimulatedPaymentNote:
      'لا يتم تخزين أي أرقام بطاقات بنكية على منصة SAVIA ولا تتم محاكاة أي عملية دفع ناجحة.',
    legalTitle: 'الامتثال القانوني وحماية التلاميذ والبيانات',
    blogTitle: 'المدوّنة التربوية لمنصة SAVIA',
    blogSubtitle:
      'مقالات وإرشادات للأولياء وطرق مراجعة فعّالة للتلاميذ وضمانات الثقة الرقمية.',
  },
};
