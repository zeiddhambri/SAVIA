import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  integer,
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users (Auth & RBAC)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Apprenant SAVIA'),
  role: text('role').notNull().default('student'), // 'student' | 'parent' | 'teacher' | 'admin'
  preferredCycle: text('preferred_cycle').default('college'), // 'primaire' | 'college' | 'lycee'
  parentalConsentVerified: boolean('parental_consent_verified').notNull().default(false),
  privacyPolicyAccepted: boolean('privacy_policy_accepted').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Schools (Établissements homologués en Tunisie et partenaires)
export const schools = pgTable('schools', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  country: text('country').notNull().default('Tunisie'),
  curriculumType: text('curriculum_type').notNull().default('Éducation nationale française'),
  isHomologated: boolean('is_homologated').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Grades (12 niveaux CP–Terminale)
export const grades = pgTable('grades', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // 'CP' .. 'Terminale'
  label: text('label').notNull(),
  cycle: text('cycle').notNull(), // 'primaire' | 'college' | 'lycee'
  orderIndex: integer('order_index').notNull(),
});

// 4. Subjects
export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  cycle: text('cycle').notNull(), // 'all' | 'primaire' | 'college' | 'lycee'
  colorHex: text('color_hex').notNull().default('#00B4A6'),
});

// 5. Curricula & CurriculumVersions (extensible multi-pays)
export const curricula = pgTable('curricula', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  country: text('country').notNull().default('Tunisie'),
  referenceSystem: text('reference_system').notNull().default('Éducation nationale française'),
  active: boolean('active').notNull().default(true),
});

export const curriculumVersions = pgTable('curriculum_versions', {
  id: serial('id').primaryKey(),
  curriculumId: integer('curriculum_id')
    .references(() => curricula.id, { onDelete: 'cascade' })
    .notNull(),
  versionLabel: text('version_label').notNull(),
  schoolYear: text('school_year').notNull(),
  publishedAt: timestamp('published_at').defaultNow(),
});

// 6. Classes (gérées par les enseignants)
export const classes = pgTable('classes', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id').references(() => schools.id),
  teacherUserId: integer('teacher_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeCode: text('grade_code').notNull(),
  name: text('name').notNull(),
  schoolYear: text('school_year').notNull().default('2026-2027'),
  inviteCode: text('invite_code').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. StudentProfiles
export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  parentUserId: integer('parent_user_id').references(() => users.id),
  schoolId: integer('school_id').references(() => schools.id),
  classId: integer('class_id').references(() => classes.id),
  gradeCode: text('grade_code').notNull().default('4e'),
  cycle: text('cycle').notNull().default('college'),
  specialtiesJson: jsonb('specialties_json').$type<string[]>().default([]),
  xpPoints: integer('xp_points').notNull().default(120),
  starsCount: integer('stars_count').notNull().default(6),
  levelNumber: integer('level_number').notNull().default(2),
  streakDays: integer('streak_days').notNull().default(3),
  weeklyGoalMinutes: integer('weekly_goal_minutes').notNull().default(150),
  weeklyDoneMinutes: integer('weekly_done_minutes').notNull().default(65),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. ParentProfiles
export const parentProfiles = pgTable('parent_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  city: text('city').default('Tunis'),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  privacyConsentAt: timestamp('privacy_consent_at').defaultNow(),
});

// 9. TeacherProfiles
export const teacherProfiles = pgTable('teacher_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  schoolId: integer('school_id').references(() => schools.id),
  subjectSpecialty: text('subject_specialty').notNull().default('Mathématiques'),
  bio: text('bio').default(''),
  verified: boolean('verified').notNull().default(true),
});

// 10. Chapters
export const chapters = pgTable('chapters', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  gradeCode: text('grade_code').notNull(),
  subjectCode: text('subject_code').notNull(),
  title: text('title').notNull(),
  orderIndex: integer('order_index').notNull().default(1),
  durationMinutes: integer('duration_minutes').notNull().default(35),
  publicationStatus: text('publication_status').notNull().default('published'), // 'published' | 'review' | 'draft'
  isCompleteContent: boolean('is_complete_content').notNull().default(false),
  summaryText: text('summary_text').notNull().default(''),
  objectivesJson: jsonb('objectives_json').$type<string[]>().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. Lessons
export const lessons = pgTable('lessons', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .references(() => chapters.id, { onDelete: 'cascade' })
    .notNull(),
  stepNumber: integer('step_number').notNull(),
  stepType: text('step_type').notNull(),
  title: text('title').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  simplifiedText: text('simplified_text').default(''),
});

// 12. Competencies
export const competencies = pgTable('competencies', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .references(() => chapters.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
});

// 13. Exercises
export const exercises = pgTable('exercises', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .references(() => chapters.id, { onDelete: 'cascade' })
    .notNull(),
  competencyId: integer('competency_id').references(() => competencies.id),
  difficulty: text('difficulty').notNull(), // 'diagnostic' | 'progressif' | 'avance' | 'evaluation'
  questionType: text('question_type').notNull().default('mcq'),
  prompt: text('prompt').notNull(),
  optionsJson: jsonb('options_json').$type<string[]>().default([]),
  correctAnswer: text('correct_answer').notNull(),
  hintText: text('hint_text').notNull(),
  explanationText: text('explanation_text').notNull(),
});

// 14. Assessments (tentatives & évaluations finales)
export const assessments = pgTable('assessments', {
  id: serial('id').primaryKey(),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  chapterSlug: text('chapter_slug').notNull(),
  title: text('title').notNull(),
  scorePercent: integer('score_percent').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  correctCount: integer('correct_count').notNull(),
  durationSeconds: integer('duration_seconds').notNull().default(0),
  answersJson: jsonb('answers_json').$type<Record<string, unknown>>().default({}),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

// 15. LearningProgress (moteur adaptatif & répétition espacée + remédiation)
export const learningProgress = pgTable('learning_progress', {
  id: serial('id').primaryKey(),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeCode: text('grade_code').notNull().default('CP'),
  subjectCode: text('subject_code').notNull().default('general'),
  domainCode: text('domain_code').notNull().default('general'),
  chapterSlug: text('chapter_slug').notNull(),
  competencyCode: text('competency_code').notNull(),
  competencyTitle: text('competency_title').notNull(),
  status: text('status').notNull().default('not_started'), // 'not_started' | 'in_progress' | 'mastered'
  masteryScore: integer('mastery_score').notNull().default(0),
  attemptsCount: integer('attempts_count').notNull().default(0),
  wrongAttemptsCount: integer('wrong_attempts_count').notNull().default(0),
  consecutiveSuccesses: integer('consecutive_successes').notNull().default(0),
  needsRemediation: boolean('needs_remediation').notNull().default(false),
  lastMistakeNote: text('last_mistake_note').default(''),
  nextReviewAt: timestamp('next_review_at'),
  lastPracticedAt: timestamp('last_practiced_at').defaultNow().notNull(),
});

// 16. LearningResources (ressources générées par IA ou créées par l'enseignant)
export const learningResources = pgTable('learning_resources', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeCode: text('grade_code').notNull(),
  subjectCode: text('subject_code').notNull(),
  resourceType: text('resource_type').notNull(), // 'fiche' | 'quiz' | 'flashcards' | 'exercices' | 'evaluation'
  title: text('title').notNull(),
  contentJson: jsonb('content_json').$type<Record<string, unknown>>().notNull(),
  uncertaintyNotice: text('uncertainty_notice'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 17. Subscriptions & 18. Payments
export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  planCode: text('plan_code').notNull().default('decouverte'), // 'decouverte' | 'premium' | 'famille' (legacy codes tolerated)
  status: text('status').notNull().default('active'), // 'active' | 'trialing' | 'pending_provider' | 'canceled' | 'expired'
  currency: text('currency').notNull().default('TND'),
  priceMonthly: integer('price_monthly').notNull().default(0),
  billingCycle: text('billing_cycle').notNull().default('monthly'), // 'monthly' | 'annual'
  trialEndsAt: timestamp('trial_ends_at'),
  currentPeriodEnd: timestamp('current_period_end'),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
  canceledAt: timestamp('canceled_at'),
  providerCode: text('provider_code').notNull().default('none'), // 'none' | 'stripe' | 'konnect' | 'paymee' | 'flouci' | 'clicktopay'
  externalSubscriptionId: text('external_subscription_id'),
  maxChildren: integer('max_children').notNull().default(1),
  renewalNotifiedAt: timestamp('renewal_notified_at'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  subscriptionId: integer('subscription_id')
    .references(() => subscriptions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  amount: integer('amount').notNull().default(0),
  currency: text('currency').notNull().default('TND'),
  status: text('status').notNull().default('non_simule'), // 'non_simule' | 'en_attente_prestataire' | 'paid_verified' | 'failed' | 'refunded'
  invoiceRef: text('invoice_ref').notNull(),
  description: text('description').notNull(),
  providerCode: text('provider_code').notNull().default('unconfigured'),
  externalPaymentRef: text('external_payment_ref'),
  invoicePeriodLabel: text('invoice_period_label'),
  paymentMethodLabel: text('payment_method_label'), // Non-sensitive label only; NEVER store PAN/card numbers
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 19. TeacherAssignments (devoirs, exercices et évaluations assignés)
export const teacherAssignments = pgTable('teacher_assignments', {
  id: serial('id').primaryKey(),
  classId: integer('class_id')
    .references(() => classes.id, { onDelete: 'cascade' })
    .notNull(),
  teacherUserId: integer('teacher_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  chapterSlug: text('chapter_slug').notNull(),
  subjectCode: text('subject_code').notNull().default('maths'),
  assignmentType: text('assignment_type').notNull().default('devoir'), // 'exercice' | 'evaluation' | 'devoir'
  competenciesJson: jsonb('competencies_json')
    .$type<Array<{ code: string; title: string }>>()
    .notNull()
    .default([]),
  maxScore: integer('max_score').notNull().default(100),
  title: text('title').notNull(),
  dueDate: text('due_date').notNull(),
  instructions: text('instructions').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 20. AuditLogs (journal des opérations & conformité RGPD/Tunisie)
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Durable Command Center work queue. A separate Cloud Run worker claims jobs
 * with expiring leases; the web process only enqueues and observes them.
 */
export const commandCenterJobs = pgTable('command_center_jobs', {
  id: text('id').primaryKey(),
  missionId: text('mission_id').notNull().unique(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  requestedByUserId: integer('requested_by_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  team: text('team').notNull(),
  agentId: text('agent_id').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  gradeCode: text('grade_code').notNull().default('CP'),
  subjectCode: text('subject_code').notNull().default('all'),
  status: text('status').notNull().default('queued'),
  attempts: integer('attempts').notNull().default(0),
  maxAttempts: integer('max_attempts').notNull().default(3),
  availableAt: timestamp('available_at').notNull().defaultNow(),
  leaseToken: text('lease_token'),
  leasedBy: text('leased_by'),
  leaseExpiresAt: timestamp('lease_expires_at'),
  lastError: text('last_error'),
  resultJson: jsonb('result_json').$type<Record<string, unknown> | null>().default(null),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  cancelledAt: timestamp('cancelled_at'),
}, (table) => ({
  readyQueueIdx: index('command_center_jobs_ready_idx')
    .on(table.status, table.availableAt, table.createdAt),
  leaseExpiryIdx: index('command_center_jobs_lease_idx')
    .on(table.status, table.leaseExpiresAt),
}));

export const commandCenterWorkers = pgTable('command_center_workers', {
  workerId: text('worker_id').primaryKey(),
  status: text('status').notNull().default('active'),
  version: text('version').notNull().default('unknown'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 21. ChildLinks (gestion multi-enfants dans Espace Parents)
export const parentChildren = pgTable('parent_children', {
  id: serial('id').primaryKey(),
  parentUserId: integer('parent_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  linkedStudentUserId: integer('linked_student_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  familyLinkCode: text('family_link_code').notNull().default(''),
  childName: text('child_name').notNull(),
  gradeCode: text('grade_code').notNull(),
  schoolName: text('school_name').default('Établissement français de Tunis'),
  guardianRelation: text('guardian_relation').notNull().default('Parent / Tuteur légal'),
  weeklyGoalMinutes: integer('weekly_goal_minutes').notNull().default(150),
  weeklyMinutes: integer('weekly_minutes').notNull().default(95),
  averageScore: integer('average_score').notNull().default(78),
  tutorAllowed: boolean('tutor_allowed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  familyLinkCodeUnique: uniqueIndex('parent_children_family_link_code_unique')
    .on(table.familyLinkCode)
    .where(sql`${table.familyLinkCode} <> ''`),
  linkedStudentUserIdUnique: uniqueIndex('parent_children_linked_student_user_id_unique')
    .on(table.linkedStudentUserId)
    .where(sql`${table.linkedStudentUserId} IS NOT NULL`),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  studentProfile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  parentProfile: one(parentProfiles, {
    fields: [users.id],
    references: [parentProfiles.userId],
  }),
  teacherProfile: one(teacherProfiles, {
    fields: [users.id],
    references: [teacherProfiles.userId],
  }),
  assessments: many(assessments),
  learningProgress: many(learningProgress),
  learningResources: many(learningResources),
}));

// 22. PedagogicalReferentials (documentation des sources, versions et adaptations Tunisie)
export const pedagogicalReferentials = pgTable('pedagogical_referentials', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  referenceSystem: text('reference_system').notNull().default('Programme français (AEFE / Éducation nationale)'),
  country: text('country').notNull().default('Tunisie'),
  schoolYear: text('school_year').notNull().default('2026-2027'),
  versionLabel: text('version_label').notNull().default('v2.0'),
  sourceTitle: text('source_title').notNull(),
  sourceReference: text('source_reference').notNull(),
  sourceUrl: text('source_url').default(''),
  tunisiaAdaptationSummary: text('tunisia_adaptation_summary').notNull(),
  nonOfficialDisclaimer: text('non_official_disclaimer').notNull(),
  active: boolean('active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 23. LearningDomains (domaines d'apprentissage par niveau, période et matière)
export const learningDomains = pgTable('learning_domains', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  referentialCode: text('referential_code').notNull().default('AEFE-TN-2026'),
  gradeCode: text('grade_code').notNull(),
  subjectCode: text('subject_code').notNull(),
  subjectLabel: text('subject_label').notNull(),
  periodCode: text('period_code').notNull().default('P1'),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  orderIndex: integer('order_index').notNull().default(1),
});

// 24. PedagogicalLessons (structure complète en 10 rubriques obligatoires)
export const pedagogicalLessons = pgTable('pedagogical_lessons', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  referentialCode: text('referential_code').notNull().default('AEFE-TN-2026'),
  gradeCode: text('grade_code').notNull(),
  periodCode: text('period_code').notNull().default('P1'), // 'P1' .. 'P5'
  subjectCode: text('subject_code').notNull(),
  subjectLabel: text('subject_label').notNull(),
  domainCode: text('domain_code').notNull(),
  domainTitle: text('domain_title').notNull(),
  chapterTitle: text('chapter_title').notNull(),
  lessonTitle: text('lesson_title').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(20),
  publicationStatus: text('publication_status').notNull().default('published'), // 'draft' | 'review' | 'published'
  versionNumber: integer('version_number').notNull().default(1),
  isRemediation: boolean('is_remediation').notNull().default(false),
  remediationForCompetency: text('remediation_for_competency').default(''),
  tunisiaAdaptationNote: text('tunisia_adaptation_note').default(''),
  // 1. Objectif pédagogique
  objective: text('objective').notNull(),
  // 2. Compétences visées
  competenciesJson: jsonb('competencies_json')
    .$type<Array<{ code: string; title: string; description: string }>>()
    .notNull()
    .default([]),
  // 3. Prérequis
  prerequisitesJson: jsonb('prerequisites_json').$type<string[]>().notNull().default([]),
  // 4. Explication adaptée au niveau
  levelExplanation: text('level_explanation').notNull(),
  // 5. Exemple illustré
  illustratedExampleJson: jsonb('illustrated_example_json')
    .$type<{
      title: string;
      visualType: string;
      prompt: string;
      items: string[];
      caption: string;
    }>()
    .notNull(),
  // 6. Activité interactive
  interactiveActivityJson: jsonb('interactive_activity_json')
    .$type<{
      title: string;
      instruction: string;
      activityType: 'tap_select' | 'pair_build' | 'sequence_order';
      items: Array<{ id: string; label: string; target?: string; isCorrect?: boolean }>;
      feedbackSuccess: string;
    }>()
    .notNull(),
  // 8. Correction détaillée
  detailedCorrectionJson: jsonb('detailed_correction_json')
    .$type<Array<{ stepLabel: string; explanation: string; tip: string }>>()
    .notNull()
    .default([]),
  // 9. Métadonnées évaluation finale
  finalEvaluationJson: jsonb('final_evaluation_json')
    .$type<{
      title: string;
      passingScore: number;
      durationMinutes: number;
      summaryPrompt: string;
    }>()
    .notNull(),
  // 10. Bilan de maîtrise
  masterySummaryJson: jsonb('mastery_summary_json')
    .$type<{
      successMessage: string;
      reviewAdvice: string;
      nextStepLabel: string;
      rewardStars: number;
      rewardXp: number;
    }>()
    .notNull(),
  updatedByUserId: integer('updated_by_user_id').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 25. EngineExercises (moteur réutilisable multi-formats + difficultés)
export const engineExercises = pgTable('engine_exercises', {
  id: serial('id').primaryKey(),
  lessonId: integer('lesson_id')
    .references(() => pedagogicalLessons.id, { onDelete: 'cascade' })
    .notNull(),
  gradeCode: text('grade_code').notNull(),
  subjectCode: text('subject_code').notNull(),
  domainCode: text('domain_code').notNull(),
  competencyCode: text('competency_code').notNull(),
  competencyTitle: text('competency_title').notNull(),
  difficulty: text('difficulty').notNull().default('entrainement'), // 'decouverte' | 'entrainement' | 'approfondissement' | 'evaluation'
  exerciseType: text('exercise_type').notNull().default('mcq'), // 'mcq' | 'drag_drop' | 'matching' | 'dictation' | 'short_answer' | 'calculation' | 'ranking' | 'reading_comp' | 'audio' | 'interactive_image'
  prompt: text('prompt').notNull(),
  readingPassage: text('reading_passage').default(''),
  audioText: text('audio_text').default(''),
  audioLang: text('audio_lang').notNull().default('fr-FR'),
  optionsJson: jsonb('options_json').$type<string[]>().notNull().default([]),
  orderedItemsJson: jsonb('ordered_items_json').$type<string[]>().notNull().default([]),
  matchingPairsJson: jsonb('matching_pairs_json')
    .$type<Array<{ left: string; right: string }>>()
    .notNull()
    .default([]),
  expectedAnswer: text('expected_answer').notNull(),
  acceptedVariantsJson: jsonb('accepted_variants_json').$type<string[]>().notNull().default([]),
  hintText: text('hint_text').notNull().default(''),
  explanationText: text('explanation_text').notNull(),
  mistakeFeedback: text('mistake_feedback').default(''),
  isRemediation: boolean('is_remediation').notNull().default(false),
  orderIndex: integer('order_index').notNull().default(1),
});

// 26. TutorAdaptiveProfiles (profil adaptatif & synthèse parentale sans conversation brute)
export const tutorAdaptiveProfiles = pgTable('tutor_adaptive_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  companionGender: text('companion_gender').notNull().default('girl'), // 'boy' | 'girl'
  difficultyTier: text('difficulty_tier').notNull().default('debutant'), // 'debutant' | 'intermediaire' | 'avance'
  consecutiveSuccesses: integer('consecutive_successes').notNull().default(0),
  consecutiveFailures: integer('consecutive_failures').notNull().default(0),
  totalTutorTurns: integer('total_tutor_turns').notNull().default(0),
  tutorMinutesTotal: integer('tutor_minutes_total').notNull().default(0),
  workedSubjectsJson: jsonb('worked_subjects_json')
    .$type<Record<string, { sessions: number; minutes: number; lastChapter: string }>>()
    .notNull()
    .default({}),
  recurringTopicsJson: jsonb('recurring_topics_json')
    .$type<string[]>()
    .notNull()
    .default([]),
  lastWorkedTopic: text('last_worked_topic').default(''),
  parentRecommendation: text('parent_recommendation').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 27. TutorMessages (historique conversationnel borné à 24 échanges récents par élève)
export const tutorMessages = pgTable('tutor_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeCode: text('grade_code').notNull().default('CP'),
  subjectName: text('subject_name').notNull().default('Français'),
  chapterTitle: text('chapter_title').notNull().default('Accompagnement'),
  mode: text('mode').notNull().default('expliquer'), // 'expliquer' | 'entrainer' | 'erreurs' | 'indices' | 'revision' | 'professeur'
  role: text('role').notNull(), // 'user' | 'assistant'
  contentText: text('content_text').notNull(),
  structuredJson: jsonb('structured_json').$type<Record<string, unknown> | null>().default(null),
  difficultyTier: text('difficulty_tier').notNull().default('debutant'),
  isCorrectAttempt: boolean('is_correct_attempt'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==================== PHASE 4 : GAMIFICATION & UNIVERS D'AVENTURE ====================

// 28. GamificationWorlds (les 5 mondes SAVIA)
export const gamificationWorlds = pgTable('gamification_worlds', {
  id: serial('id').primaryKey(),
  worldKey: text('world_key').notNull().unique(), // 'monde_des_mots' | 'royaume_nombres' | 'planete_decouverte' | 'village_explorateurs' | 'atelier_creatif'
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  description: text('description').notNull(),
  subjectCodesJson: jsonb('subject_codes_json').$type<string[]>().notNull().default([]),
  imageUrl: text('image_url').notNull(),
  accentColor: text('accent_color').notNull().default('#6256D9'),
  rewardFocus: text('reward_focus').notNull().default(''),
  orderIndex: integer('order_index').notNull().default(1),
  active: boolean('active').notNull().default(true),
});

// 29. GamificationBadges (badges & trophées administrables avec conditions vérifiées côté serveur)
export const gamificationBadges = pgTable('gamification_badges', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull().default('progression'), // 'lecture' | 'nombres' | 'calcul' | 'sciences' | 'regularite' | 'perseverance' | 'monde'
  conditionType: text('condition_type').notNull(), // 'subject_lessons' | 'maths_calc' | 'streak_days' | 'effort_recoveries' | 'total_stars' | 'missions_completed'
  conditionTarget: text('condition_target').notNull().default('all'),
  conditionValue: integer('condition_value').notNull().default(1),
  worldKey: text('world_key').notNull().default('monde_des_mots'),
  visualKey: text('visual_key').notNull().default('book_star'),
  accentColor: text('accent_color').notNull().default('#6256D9'),
  rewardStars: integer('reward_stars').notNull().default(10),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 30. GamificationMissions (modèles de missions quotidiennes administrables par niveau)
export const gamificationMissions = pgTable('gamification_missions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  gradeCode: text('grade_code').notNull().default('ALL'), // 'CP'..'CM2' or 'ALL'
  worldKey: text('world_key').notNull(),
  subjectCode: text('subject_code').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  missionType: text('mission_type').notNull().default('exercise'), // 'reading' | 'calculation' | 'discovery' | 'effort' | 'tutor'
  targetCount: integer('target_count').notNull().default(1),
  rewardStars: integer('reward_stars').notNull().default(8),
  lessonSlug: text('lesson_slug').default(''),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 31. StudentGamificationProfiles (Étoiles SAVIA + personnalisation sans achat compulsif)
export const studentGamificationProfiles = pgTable('student_gamification_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  saviaStars: integer('savia_stars').notNull().default(0),
  lifetimeStarsEarned: integer('lifetime_stars_earned').notNull().default(0),
  regularityDays: integer('regularity_days').notNull().default(1),
  lastActiveDate: text('last_active_date').notNull().default(''),
  activeWorldKey: text('active_world_key').notNull().default('monde_des_mots'),
  equippedFrame: text('equipped_frame').notNull().default('frame_classic'),
  equippedAccessory: text('equipped_accessory').notNull().default('acc_none'),
  equippedBanner: text('equipped_banner').notNull().default('banner_ivoire'),
  unlockedCosmeticsJson: jsonb('unlocked_cosmetics_json')
    .$type<string[]>()
    .notNull()
    .default(['frame_classic', 'acc_none', 'banner_ivoire']),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 32. StudentStarLedger (journal anti-doublon des Étoiles SAVIA attribuées côté serveur)
export const studentStarLedger = pgTable(
  'student_star_ledger',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    awardKey: text('award_key').notNull(),
    reasonType: text('reason_type').notNull(), // 'exercise' | 'comprehension' | 'regularity' | 'progress' | 'effort' | 'challenge' | 'mission' | 'badge'
    starsDelta: integer('stars_delta').notNull(),
    worldKey: text('world_key').notNull().default('monde_des_mots'),
    label: text('label').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('star_ledger_user_award_uidx').on(table.userId, table.awardKey)],
);

// 33. StudentBadges (badges vérifiés côté serveur, sans double attribution)
export const studentBadges = pgTable(
  'student_badges',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    badgeCode: text('badge_code').notNull(),
    unlockedAt: timestamp('unlocked_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('student_badges_user_code_uidx').on(table.userId, table.badgeCode)],
);

// 34. StudentDailyMissions (3 missions quotidiennes renouvelées selon niveau et progrès)
export const studentDailyMissions = pgTable(
  'student_daily_missions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    missionDate: text('mission_date').notNull(), // YYYY-MM-DD
    slotIndex: integer('slot_index').notNull(), // 1, 2, 3
    missionCode: text('mission_code').notNull(),
    gradeCode: text('grade_code').notNull().default('CP'),
    progressCount: integer('progress_count').notNull().default(0),
    targetCount: integer('target_count').notNull().default(1),
    completed: boolean('completed').notNull().default(false),
    starsClaimed: boolean('stars_claimed').notNull().default(false),
    completedAt: timestamp('completed_at'),
  },
  (table) => [
    uniqueIndex('student_daily_missions_slot_uidx').on(
      table.userId,
      table.missionDate,
      table.slotIndex,
    ),
  ],
);

// 35. CollectiveChallenges (défis collectifs coopératifs — zéro classement individuel compétitif)
export const collectiveChallenges = pgTable('collective_challenges', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  worldKey: text('world_key').notNull().default('planete_decouverte'),
  targetStars: integer('target_stars').notNull().default(500),
  currentStars: integer('current_stars').notNull().default(140),
  contributorsCount: integer('contributors_count').notNull().default(24),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
// ==================== PHASE 5 : ESPACE PARENTS & ENSEIGNANTS ====================

// 36. ParentalConsents (consentements granulaires vérifiables & protection des mineurs)
export const parentalConsents = pgTable(
  'parental_consents',
  {
    id: serial('id').primaryKey(),
    parentUserId: integer('parent_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    childId: integer('child_id').references(() => parentChildren.id, { onDelete: 'cascade' }),
    consentScope: text('consent_scope').notNull(), // 'pedagogical_tracking' | 'ai_tutor' | 'teacher_sharing' | 'data_processing'
    granted: boolean('granted').notNull().default(false),
    consentSource: text('consent_source').notNull().default('legacy_unknown'), // legacy_unknown | system_default | parent_action
    consentVersion: text('consent_version').notNull().default('SAVIA-RGPD-TN-2026.1'),
    guardianDeclaration: text('guardian_declaration')
      .notNull()
      .default('Consentement parental explicite pour le suivi pédagogique du mineur.'),
    grantedAt: timestamp('granted_at'),
    revokedAt: timestamp('revoked_at'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('parental_consents_parent_child_scope_uidx').on(
      table.parentUserId,
      table.childId,
      table.consentScope,
    ),
  ],
);

// 37. StudyActivityLogs (activités réalisées et temps d'apprentissage quotidien/hebdo/mensuel)
export const studyActivityLogs = pgTable('study_activity_logs', {
  id: serial('id').primaryKey(),
  studentUserId: integer('student_user_id').references(() => users.id, { onDelete: 'cascade' }),
  parentChildId: integer('parent_child_id').references(() => parentChildren.id, {
    onDelete: 'cascade',
  }),
  gradeCode: text('grade_code').notNull().default('CP'),
  subjectCode: text('subject_code').notNull().default('francais'),
  activityType: text('activity_type').notNull().default('exercise'), // 'lesson' | 'exercise' | 'evaluation' | 'tutor' | 'homework'
  title: text('title').notNull(),
  competencyCode: text('competency_code').default(''),
  competencyTitle: text('competency_title').default(''),
  durationMinutes: integer('duration_minutes').notNull().default(10),
  scorePercent: integer('score_percent'),
  activityDate: text('activity_date').notNull(), // YYYY-MM-DD
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 38. ChildCompetencyRecords (distinction stricte des 4 états de compétence par enfant)
export const childCompetencyRecords = pgTable(
  'child_competency_records',
  {
    id: serial('id').primaryKey(),
    parentChildId: integer('parent_child_id')
      .references(() => parentChildren.id, { onDelete: 'cascade' })
      .notNull(),
    subjectCode: text('subject_code').notNull(),
    competencyCode: text('competency_code').notNull(),
    competencyTitle: text('competency_title').notNull(),
    status: text('status').notNull().default('not_evaluated'), // 'acquired' | 'in_progress' | 'to_reinforce' | 'not_evaluated'
    masteryScore: integer('mastery_score'), // NULL when 'not_evaluated'
    attemptsCount: integer('attempts_count').notNull().default(0),
    lastEvaluatedAt: timestamp('last_evaluated_at'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('child_comp_records_child_code_uidx').on(table.parentChildId, table.competencyCode),
  ],
);

// 39. ClassEnrollments (inscription des élèves dans les classes, isolées par enseignant)
export const classEnrollments = pgTable(
  'class_enrollments',
  {
    id: serial('id').primaryKey(),
    classId: integer('class_id')
      .references(() => classes.id, { onDelete: 'cascade' })
      .notNull(),
    studentUserId: integer('student_user_id').references(() => users.id, { onDelete: 'set null' }),
    parentUserId: integer('parent_user_id').references(() => users.id, { onDelete: 'set null' }),
    parentChildId: integer('parent_child_id').references(() => parentChildren.id, {
      onDelete: 'set null',
    }),
    studentName: text('student_name').notNull(),
    gradeCode: text('grade_code').notNull().default('4e'),
    enrollmentStatus: text('enrollment_status').notNull().default('active'), // 'active' | 'invited'
    guardianShareApproved: boolean('guardian_share_approved').notNull().default(true),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('class_enrollments_class_student_uidx').on(table.classId, table.studentName),
  ],
);

// 40. HomeworkSubmissions (suivi des devoirs & évaluations par élève et difficultés communes)
export const homeworkSubmissions = pgTable(
  'homework_submissions',
  {
    id: serial('id').primaryKey(),
    assignmentId: integer('assignment_id')
      .references(() => teacherAssignments.id, { onDelete: 'cascade' })
      .notNull(),
    classId: integer('class_id')
      .references(() => classes.id, { onDelete: 'cascade' })
      .notNull(),
    enrollmentId: integer('enrollment_id')
      .references(() => classEnrollments.id, { onDelete: 'cascade' })
      .notNull(),
    studentUserId: integer('student_user_id').references(() => users.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('assigned'), // 'assigned' | 'submitted' | 'graded'
    scorePercent: integer('score_percent'),
    weakCompetenciesJson: jsonb('weak_competencies_json').$type<string[]>().notNull().default([]),
    teacherComment: text('teacher_comment').default(''),
    submittedAt: timestamp('submitted_at'),
    gradedAt: timestamp('graded_at'),
  },
  (table) => [
    uniqueIndex('homework_submissions_assign_enroll_uidx').on(
      table.assignmentId,
      table.enrollmentId,
    ),
  ],
);

// 41. PersonalizedLearningPaths (parcours personnalisés créés par l'enseignant)
export const personalizedLearningPaths = pgTable('personalized_learning_paths', {
  id: serial('id').primaryKey(),
  teacherUserId: integer('teacher_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  classId: integer('class_id')
    .references(() => classes.id, { onDelete: 'cascade' })
    .notNull(),
  enrollmentId: integer('enrollment_id').references(() => classEnrollments.id, {
    onDelete: 'cascade',
  }), // NULL = parcours collectif de classe
  title: text('title').notNull(),
  objective: text('objective').notNull().default(''),
  subjectCode: text('subject_code').notNull().default('francais'),
  competenciesJson: jsonb('competencies_json').$type<string[]>().notNull().default([]),
  lessonsJson: jsonb('lessons_json').$type<string[]>().notNull().default([]),
  dueDate: text('due_date').default(''),
  status: text('status').notNull().default('active'), // 'active' | 'completed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 42. ParentTeacherMessages (messagerie sécurisée et cloisonnée Parent <-> Enseignant)
export const parentTeacherMessages = pgTable('parent_teacher_messages', {
  id: serial('id').primaryKey(),
  threadKey: text('thread_key').notNull(),
  classId: integer('class_id')
    .references(() => classes.id, { onDelete: 'cascade' })
    .notNull(),
  teacherUserId: integer('teacher_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  parentUserId: integer('parent_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studentLabel: text('student_label').notNull(),
  senderUserId: integer('sender_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  senderRole: text('sender_role').notNull(), // 'parent' | 'teacher'
  senderName: text('sender_name').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 43. SensitiveAccessLogs (journalisation des accès sensibles aux données des mineurs)
export const sensitiveAccessLogs = pgTable('sensitive_access_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  actorRole: text('actor_role').notNull(),
  actionType: text('action_type').notNull(), // 'VIEW_CHILD_REPORT' | 'EXPORT_REPORT' | 'CONSENT_CHANGE' | 'VIEW_CLASS_DATA' | 'MESSAGE_SENT' | 'HOMEWORK_GRADED'
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id').notNull(),
  targetLabel: text('target_label').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==================== PHASE 6 : SAVIA CAMPUS (COLLÈGE & LYCÉE) ====================

// 44. CampusPreferences (tableau de bord personnalisable, matières épinglées et objectif d'examen)
export const campusPreferences = pgTable('campus_preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  activeGradeCode: text('active_grade_code').notNull().default('4e'),
  pinnedSubjectsJson: jsonb('pinned_subjects_json')
    .$type<string[]>()
    .notNull()
    .default(['francais', 'maths', 'histoire-geo']),
  dashboardWidgetsJson: jsonb('dashboard_widgets_json')
    .$type<Array<{ id: string; enabled: boolean; order: number }>>()
    .notNull()
    .default([
      { id: 'overview_kpis', enabled: true, order: 1 },
      { id: 'pinned_subjects', enabled: true, order: 2 },
      { id: 'teacher_homework', enabled: true, order: 3 },
      { id: 'exam_readiness', enabled: true, order: 4 },
      { id: 'orientation_focus', enabled: true, order: 5 },
    ]),
  targetExam: text('target_exam').notNull().default('DNB'), // 'DNB' | 'EAF' | 'BAC'
  targetScoreOutOf20: integer('target_score_out_of_20').notNull().default(14),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 45. CampusExamAttempts (simulations chronométrées Brevet / EAF / Bac avec distinction officiel vs IA)
export const campusExamAttempts = pgTable('campus_exam_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  examType: text('exam_type').notNull(), // 'DNB' | 'EAF' | 'BAC'
  gradeCode: text('grade_code').notNull(),
  subjectCode: text('subject_code').notNull(),
  subjectTitle: text('subject_title').notNull(),
  paperSourceType: text('paper_source_type').notNull().default('savia_original'), // 'official_reference' | 'savia_original' | 'ai_generated'
  scorePercent: integer('score_percent').notNull(),
  scoreOutOf20: integer('score_out_of_20').notNull(),
  durationSeconds: integer('duration_seconds').notNull().default(0),
  answersSummaryJson: jsonb('answers_summary_json').$type<Record<string, unknown>>().notNull().default({}),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

// 46. CampusOrientationProfiles (exploration non diagnostique des intérêts, métiers & checklist par niveau)
export const campusOrientationProfiles = pgTable('campus_orientation_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  gradeCode: text('grade_code').notNull().default('4e'),
  answersJson: jsonb('answers_json').$type<Record<string, string>>().notNull().default({}),
  topAxesJson: jsonb('top_axes_json')
    .$type<Array<{ axis: string; label: string; score: number }>>()
    .notNull()
    .default([]),
  recommendedSpecialtiesJson: jsonb('recommended_specialties_json')
    .$type<string[]>()
    .notNull()
    .default([]),
  savedCareersJson: jsonb('saved_careers_json').$type<string[]>().notNull().default([]),
  checklistDoneIdsJson: jsonb('checklist_done_ids_json').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ==================== PHASE 7 : MONÉTISATION, COMMERCIAL, IA COSTS & BLOG ====================

// 47. CommercialPlans (3 offres principales configurables depuis l'administration)
export const commercialPlans = pgTable('commercial_plans', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // 'decouverte' | 'premium' | 'famille'
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  taglineFr: text('tagline_fr').notNull().default(''),
  descriptionFr: text('description_fr').notNull().default(''),
  priceMonthlyTnd: integer('price_monthly_tnd').notNull().default(0),
  priceAnnualTnd: integer('price_annual_tnd').notNull().default(0),
  priceMonthlyEur: integer('price_monthly_eur').notNull().default(0),
  priceAnnualEur: integer('price_annual_eur').notNull().default(0),
  trialDays: integer('trial_days').notNull().default(0),
  maxChildren: integer('max_children').notNull().default(1),
  aiDailyQuota: integer('ai_daily_quota').notNull().default(5),
  aiMonthlyTokenBudget: integer('ai_monthly_token_budget').notNull().default(25000),
  featuresJson: jsonb('features_json').$type<string[]>().notNull().default([]),
  accessRulesJson: jsonb('access_rules_json')
    .$type<{
      fullCourses: boolean;
      unlimitedExercises: boolean;
      personalizedPaths: boolean;
      parentReports: boolean;
      examPrep: boolean;
      aiGenerator: boolean;
    }>()
    .notNull()
    .default({
      fullCourses: false,
      unlimitedExercises: false,
      personalizedPaths: false,
      parentReports: false,
      examPrep: false,
      aiGenerator: false,
    }),
  isHighlighted: boolean('is_highlighted').notNull().default(false),
  active: boolean('active').notNull().default(true),
  orderIndex: integer('order_index').notNull().default(1),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 48. BillingInvoices (gestion des factures et références comptables sans faux paiements)
export const billingInvoices = pgTable('billing_invoices', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: integer('subscription_id')
    .references(() => subscriptions.id, { onDelete: 'cascade' })
    .notNull(),
  planCode: text('plan_code').notNull(),
  billingCycle: text('billing_cycle').notNull().default('monthly'),
  amount: integer('amount').notNull().default(0),
  currency: text('currency').notNull().default('TND'),
  status: text('status').notNull().default('pending_provider'), // 'draft_unpaid' | 'pending_provider' | 'paid_verified' | 'voided'
  providerCode: text('provider_code').notNull().default('unconfigured'),
  notes: text('notes').default(''),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  dueDate: timestamp('due_date'),
});

// 49. AiUsageLogs (suivi consommation & coûts estimés des modèles IA en micro-USD entiers)
export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  endpoint: text('endpoint').notNull(), // 'tutor' | 'campus_ai' | 'resource_gen' | 'campus_exam_ai'
  modelName: text('model_name').notNull().default('gemini-4-hydrogen'),
  inputTokensEst: integer('input_tokens_est').notNull().default(0),
  outputTokensEst: integer('output_tokens_est').notNull().default(0),
  estimatedCostMicroUsd: integer('estimated_cost_micro_usd').notNull().default(0),
  cycle: text('cycle').notNull().default('other'), // 'kids' | 'campus' | 'other'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 50. RenewalNotifications (notifications de renouvellement, essai, annulation et activation)
export const renewalNotifications = pgTable('renewal_notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  subscriptionId: integer('subscription_id')
    .references(() => subscriptions.id, { onDelete: 'cascade' })
    .notNull(),
  notificationType: text('notification_type').notNull(), // 'trial_ending' | 'renewal_upcoming' | 'canceled' | 'provider_pending' | 'plan_activated'
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 51. BlogPosts (blog éducatif multilingue séparé des composants UI)
export const blogPosts = pgTable('blog_posts', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  locale: text('locale').notNull().default('fr'), // 'fr' | 'en' | 'ar'
  category: text('category').notNull(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  authorLabel: text('author_label').notNull().default('Équipe pédagogique SAVIA'),
  readingMinutes: integer('reading_minutes').notNull().default(4),
  published: boolean('published').notNull().default(true),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
});


