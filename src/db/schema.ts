import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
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

// 15. LearningProgress (moteur adaptatif & répétition espacée)
export const learningProgress = pgTable('learning_progress', {
  id: serial('id').primaryKey(),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  chapterSlug: text('chapter_slug').notNull(),
  competencyCode: text('competency_code').notNull(),
  competencyTitle: text('competency_title').notNull(),
  status: text('status').notNull().default('not_started'), // 'not_started' | 'in_progress' | 'mastered'
  masteryScore: integer('mastery_score').notNull().default(0),
  attemptsCount: integer('attempts_count').notNull().default(0),
  consecutiveSuccesses: integer('consecutive_successes').notNull().default(0),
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
  planCode: text('plan_code').notNull().default('free'), // 'free' | 'student' | 'family' | 'premium' | 'teacher' | 'school'
  status: text('status').notNull().default('active'),
  currency: text('currency').notNull().default('TND'),
  priceMonthly: integer('price_monthly').notNull().default(0),
  startedAt: timestamp('started_at').defaultNow().notNull(),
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
  status: text('status').notNull().default('non_simule'),
  invoiceRef: text('invoice_ref').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 19. TeacherAssignments (devoirs et quiz assignés)
export const teacherAssignments = pgTable('teacher_assignments', {
  id: serial('id').primaryKey(),
  classId: integer('class_id')
    .references(() => classes.id, { onDelete: 'cascade' })
    .notNull(),
  teacherUserId: integer('teacher_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  chapterSlug: text('chapter_slug').notNull(),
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

// 21. ChildLinks (gestion multi-enfants dans Espace Parents)
export const parentChildren = pgTable('parent_children', {
  id: serial('id').primaryKey(),
  parentUserId: integer('parent_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  childName: text('child_name').notNull(),
  gradeCode: text('grade_code').notNull(),
  schoolName: text('school_name').default('Établissement français de Tunis'),
  weeklyMinutes: integer('weekly_minutes').notNull().default(95),
  averageScore: integer('average_score').notNull().default(78),
  tutorAllowed: boolean('tutor_allowed').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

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
