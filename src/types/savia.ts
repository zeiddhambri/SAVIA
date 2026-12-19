import type { CycleId } from '../data/curriculumCatalog.ts';

export type UserRole = 'student' | 'parent' | 'teacher' | 'content_manager' | 'admin';
export type CompanionGender = 'boy' | 'girl';

export type AppView =
  | 'landing'
  | 'curriculum'
  | 'programme-cp'
  | 'campus'
  | 'subjects'
  | 'chapter'
  | 'tools'
  | 'ai-generator'
  | 'exams'
  | 'student'
  | 'parent'
  | 'teacher'
  | 'content_manager'
  | 'admin'
  | 'command-center'
  | 'pricing'
  | 'privacy'
  | 'blog'
  | 'marketing'
  | 'auth';

export interface AccountBundle {
  user: {
    id: number;
    uid: string;
    email: string;
    displayName: string;
    role: UserRole;
    preferredCycle: CycleId;
    parentalConsentVerified: boolean;
    privacyPolicyAccepted: boolean;
  };
  studentProfile?: {
    id: number;
    gradeCode: string;
    cycle: CycleId;
    specialtiesJson: string[];
    xpPoints: number;
    starsCount: number;
    levelNumber: number;
    streakDays: number;
    weeklyGoalMinutes: number;
    weeklyDoneMinutes: number;
  };
  progress: Array<{
    id: number;
    chapterSlug: string;
    competencyCode: string;
    competencyTitle: string;
    status: 'not_started' | 'in_progress' | 'mastered';
    masteryScore: number;
    attemptsCount: number;
    consecutiveSuccesses: number;
    nextReviewAt: string | null;
    lastPracticedAt: string;
  }>;
  assessments: Array<{
    id: number;
    chapterSlug: string;
    title: string;
    scorePercent: number;
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
    completedAt: string;
  }>;
  resources: Array<{
    id: number;
    gradeCode: string;
    subjectCode: string;
    resourceType: string;
    title: string;
    contentJson: Record<string, unknown>;
    uncertaintyNotice: string | null;
    createdAt: string;
  }>;
  subscription?: {
    id: number;
    planCode: string;
    status: string;
    currency: 'TND' | 'EUR';
    priceMonthly: number;
    billingCycle?: 'monthly' | 'annual';
    trialEndsAt?: string | null;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
    providerCode?: string;
    maxChildren?: number;
  };
  children: Array<{
    id: number;
    childName: string;
    gradeCode: string;
    schoolName: string;
    weeklyMinutes: number;
    averageScore: number;
    tutorAllowed: boolean;
  }>;
  teacherClasses: Array<{
    id: number;
    name: string;
    gradeCode: string;
    schoolYear: string;
    inviteCode: string;
  }>;
  assignments: Array<{
    id: number;
    classId: number;
    chapterSlug: string;
    title: string;
    dueDate: string;
    instructions: string;
  }>;
}

export interface TutorContext {
  gradeCode: string;
  cycle: CycleId;
  subjectName: string;
  chapterTitle: string;
  chapterSummary: string;
}

export type ExerciseDifficulty = 'decouverte' | 'entrainement' | 'approfondissement' | 'evaluation';

export type EngineExerciseType =
  | 'mcq'
  | 'drag_drop'
  | 'matching'
  | 'dictation'
  | 'short_answer'
  | 'calculation'
  | 'ranking'
  | 'reading_comp'
  | 'audio'
  | 'interactive_image';

export type PublicationStatus = 'draft' | 'review' | 'published';

export interface PedagogicalReferential {
  id: number;
  code: string;
  title: string;
  referenceSystem: string;
  country: string;
  schoolYear: string;
  versionLabel: string;
  sourceTitle: string;
  sourceReference: string;
  sourceUrl: string | null;
  sourceAuthority: string;
  sourcePublishedAt: string | null;
  effectiveFromSchoolYear: string;
  effectiveToSchoolYear: string;
  supersedesCode: string | null;
  verificationStatus: 'unverified' | 'source_verified' | 'pedagogically_reviewed';
  verifiedByUserId: number | null;
  verifiedAt: string | null;
  tunisiaAdaptationSummary: string;
  nonOfficialDisclaimer: string;
  active: boolean;
  updatedAt: string;
}

export interface LearningDomain {
  id: number;
  code: string;
  referentialCode: string;
  gradeCode: string;
  subjectCode: string;
  subjectLabel: string;
  periodCode: string;
  title: string;
  description: string;
  orderIndex: number;
}

export interface EngineExercise {
  id: number;
  lessonId: number;
  gradeCode: string;
  subjectCode: string;
  domainCode: string;
  competencyCode: string;
  competencyTitle: string;
  difficulty: ExerciseDifficulty;
  exerciseType: EngineExerciseType;
  prompt: string;
  readingPassage?: string | null;
  audioText?: string | null;
  audioLang: string;
  optionsJson: string[];
  orderedItemsJson: string[];
  matchingPairsJson: Array<{ left: string; right: string }>;
  expectedAnswer: string;
  acceptedVariantsJson: string[];
  hintText: string;
  explanationText: string;
  mistakeFeedback?: string | null;
  isRemediation: boolean;
  orderIndex: number;
}

export interface PedagogicalLesson {
  id: number;
  slug: string;
  referentialCode: string;
  gradeCode: string;
  periodCode: string;
  subjectCode: string;
  subjectLabel: string;
  domainCode: string;
  domainTitle: string;
  chapterTitle: string;
  lessonTitle: string;
  durationMinutes: number;
  publicationStatus: PublicationStatus;
  versionNumber: number;
  isRemediation: boolean;
  remediationForCompetency: string | null;
  tunisiaAdaptationNote: string | null;
  objective: string;
  competenciesJson: Array<{ code: string; title: string; description: string }>;
  prerequisitesJson: string[];
  levelExplanation: string;
  illustratedExampleJson: {
    title: string;
    visualType: string;
    prompt: string;
    items: string[];
    caption: string;
  };
  interactiveActivityJson: {
    title: string;
    instruction: string;
    activityType: 'tap_select' | 'pair_build' | 'sequence_order';
    items: Array<{ id: string; label: string; target?: string; isCorrect?: boolean }>;
    feedbackSuccess: string;
  };
  detailedCorrectionJson: Array<{ stepLabel: string; explanation: string; tip: string }>;
  finalEvaluationJson: {
    title: string;
    passingScore: number;
    durationMinutes: number;
    summaryPrompt: string;
  };
  masterySummaryJson: {
    successMessage: string;
    reviewAdvice: string;
    nextStepLabel: string;
    rewardStars: number;
    rewardXp: number;
  };
  exercises?: EngineExercise[];
  updatedAt?: string;
}

export interface TrackingSummary {
  mastered: AccountBundle['progress'];
  inProgress: AccountBundle['progress'];
  recurringDifficulties: Array<
    AccountBundle['progress'][number] & {
      wrongAttemptsCount?: number;
      needsRemediation?: boolean;
      lastMistakeNote?: string | null;
    }
  >;
  toReview: AccountBundle['progress'];
  remediationLessons: PedagogicalLesson[];
  remediationExercises: EngineExercise[];
}

export type IntelligentTutorMode =
  | 'expliquer'
  | 'entrainer'
  | 'erreurs'
  | 'indices'
  | 'revision'
  | 'professeur';

export type AdaptiveDifficultyTier = 'debutant' | 'intermediaire' | 'avance';

export interface TutorInteractiveExercise {
  hasExercise: boolean;
  exerciseType: 'mcq' | 'calculation' | 'short_answer';
  competencyCode: string;
  competencyTitle: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
}

export interface TutorStructuredResponse {
  conceptIdentified: string;
  prerequisiteCheck: string;
  explanation: string;
  example: string;
  verificationQuestion: string;
  hint: string;
  encouragement: string;
  difficultyUsed: AdaptiveDifficultyTier;
  interactiveExercise?: TutorInteractiveExercise | null;
}

export interface TutorHistoryMessage {
  id?: number;
  role: 'user' | 'assistant';
  mode: IntelligentTutorMode;
  text: string;
  structured?: TutorStructuredResponse | null;
  difficultyTier?: AdaptiveDifficultyTier;
  createdAt?: string;
}

export interface TutorSessionState {
  difficultyTier: AdaptiveDifficultyTier;
  consecutiveSuccesses: number;
  consecutiveFailures: number;
  totalTutorTurns: number;
  masteredCount: number;
  weakTopics: string[];
  history: TutorHistoryMessage[];
}

export interface ParentPedagogicalSummary {
  studentFirstName: string;
  gradeCode: string;
  difficultyTier: AdaptiveDifficultyTier;
  weeklyDoneMinutes: number;
  weeklyGoalMinutes: number;
  tutorMinutesTotal: number;
  totalSessions: number;
  workedSubjects: Array<{
    subjectName: string;
    sessions: number;
    minutes: number;
    lastChapter: string;
  }>;
  acquiredCompetencies: Array<{
    code: string;
    title: string;
    masteryScore: number;
  }>;
  recurringDifficulties: Array<{
    topic: string;
    masteryScore: number;
    wrongAttemptsCount: number;
    note: string;
  }>;
  recommendations: string[];
  privacyNote: string;
}

export type SaviaWorldKey =
  | 'monde_des_mots'
  | 'royaume_nombres'
  | 'planete_decouverte'
  | 'village_explorateurs'
  | 'atelier_creatif';

export type StarReasonType =
  | 'exercise'
  | 'comprehension'
  | 'regularity'
  | 'progress'
  | 'effort'
  | 'challenge'
  | 'mission'
  | 'badge';

export interface GamificationWorldDef {
  id: number;
  worldKey: SaviaWorldKey;
  title: string;
  subtitle: string;
  description: string;
  subjectCodesJson: string[];
  imageUrl: string;
  accentColor: string;
  rewardFocus: string;
  orderIndex: number;
  active: boolean;
}

export interface GamificationBadgeView {
  id: number;
  code: string;
  title: string;
  description: string;
  category: string;
  conditionType: string;
  conditionTarget: string;
  conditionValue: number;
  worldKey: SaviaWorldKey;
  visualKey: string;
  accentColor: string;
  rewardStars: number;
  unlocked: boolean;
  unlockedAt: string | null;
  progressCurrent: number;
  progressTarget: number;
}

export interface DailyMissionView {
  id: number;
  missionDate: string;
  slotIndex: number;
  missionCode: string;
  gradeCode: string;
  worldKey: SaviaWorldKey;
  subjectCode: string;
  title: string;
  description: string;
  missionType: string;
  progressCount: number;
  targetCount: number;
  rewardStars: number;
  lessonSlug: string | null;
  completed: boolean;
  starsClaimed: boolean;
}

export interface CosmeticItemDef {
  id: string;
  slot: 'frame' | 'accessory' | 'banner';
  title: string;
  description: string;
  unlockRequirementLabel: string;
  requiredStars: number;
  requiredBadgeCode?: string;
  unlocked: boolean;
  equipped: boolean;
  accentColor: string;
}

export interface CollectiveChallengeView {
  id: number;
  code: string;
  title: string;
  description: string;
  worldKey: SaviaWorldKey;
  targetStars: number;
  currentStars: number;
  contributorsCount: number;
  percentComplete: number;
}

export interface StarLedgerEntryView {
  id: number;
  reasonType: StarReasonType;
  starsDelta: number;
  worldKey: string;
  label: string;
  createdAt: string;
}

export interface GamificationDashboardData {
  gradeCode: string;
  saviaStars: number;
  lifetimeStarsEarned: number;
  regularityDays: number;
  activeWorldKey: SaviaWorldKey;
  equippedFrame: string;
  equippedAccessory: string;
  equippedBanner: string;
  worlds: GamificationWorldDef[];
  badges: GamificationBadgeView[];
  dailyMissions: DailyMissionView[];
  cosmetics: CosmeticItemDef[];
  collectiveChallenges: CollectiveChallengeView[];
  recentStarsLedger: StarLedgerEntryView[];
  personalMilestones: Array<{
    id: string;
    title: string;
    current: number;
    target: number;
    completed: boolean;
  }>;
  privacyGuarantee: string;
}

// ==================== PHASE 5 : ESPACE PARENTS & ENSEIGNANTS ====================

export type CompetencyMasteryState =
  | 'acquired'
  | 'in_progress'
  | 'to_reinforce'
  | 'not_evaluated';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export type ConsentScope =
  | 'pedagogical_tracking'
  | 'ai_tutor'
  | 'teacher_sharing'
  | 'data_processing';

export interface ChildCompetencyItem {
  competencyCode: string;
  competencyTitle: string;
  subjectCode: string;
  subjectLabel: string;
  state: CompetencyMasteryState;
  masteryScore: number | null; // null strictly when state === 'not_evaluated'
  attemptsCount: number;
  lastEvaluatedAt: string | null;
}

export interface StudyActivityEntry {
  id: number;
  activityDate: string;
  activityType: 'lesson' | 'exercise' | 'evaluation' | 'tutor' | 'homework';
  subjectCode: string;
  subjectLabel: string;
  title: string;
  competencyTitle: string;
  durationMinutes: number;
  scorePercent: number | null;
}

export interface ParentConsentRecord {
  scope: ConsentScope;
  label: string;
  description: string;
  granted: boolean;
  consentVersion: string;
  updatedAt: string;
}

export interface IntelligentRecommendationItem {
  id: string;
  priority: 'renforcement' | 'consolidation' | 'ouverture';
  subjectCode: string;
  subjectLabel: string;
  headline: string;
  rationale: string;
  suggestedActivities: Array<{
    title: string;
    durationMinutes: number;
    lessonSlug?: string;
  }>;
}

export interface ParentReportBucket {
  label: string;
  minutes: number;
  activitiesCount: number;
  avgScorePercent: number | null;
}

export interface ParentSubjectBreakdown {
  subjectCode: string;
  subjectLabel: string;
  acquiredCount: number;
  inProgressCount: number;
  toReinforceCount: number;
  notEvaluatedCount: number;
  totalMinutes: number;
  averageScorePercent: number | null;
}

export interface ParentChildDetailedReport {
  child: {
    id: number;
    childName: string;
    gradeCode: string;
    schoolName: string;
    guardianRelation: string;
    familyLinkCode: string;
    linkedStudentUserId: number | null;
    weeklyGoalMinutes: number;
    weeklyDoneMinutes: number;
    tutorAllowed: boolean;
  };
  period: ReportPeriod;
  kpis: {
    overallMasteryPercent: number | null;
    totalMinutesInPeriod: number;
    activitiesInPeriod: number;
    acquiredCount: number;
    inProgressCount: number;
    toReinforceCount: number;
    notEvaluatedCount: number;
    evaluationsCount: number;
  };
  competencies: ChildCompetencyItem[];
  subjectBreakdown: ParentSubjectBreakdown[];
  timeSeries: ParentReportBucket[];
  evaluations: Array<{
    id: number;
    title: string;
    subjectLabel: string;
    scorePercent: number;
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
    completedAt: string;
  }>;
  recentActivities: StudyActivityEntry[];
  recommendations: IntelligentRecommendationItem[];
  consents: ParentConsentRecord[];
  linkedTeachers: Array<{
    classId: number;
    className: string;
    gradeCode: string;
    teacherUserId: number;
    teacherName: string;
    subjectSpecialty: string;
  }>;
}

export interface SensitiveAccessLogView {
  id: number;
  actorRole: string;
  actionType: string;
  resourceType: string;
  targetLabel: string;
  details: string;
  createdAt: string;
}

export interface ParentProDashboardPayload {
  children: Array<{
    id: number;
    childName: string;
    gradeCode: string;
    schoolName: string;
    familyLinkCode: string;
    linkedStudentUserId: number | null;
    weeklyMinutes: number;
    weeklyGoalMinutes: number;
    averageScore: number;
    tutorAllowed: boolean;
  }>;
  selectedChildReport: ParentChildDetailedReport | null;
  sensitiveAccessLogs: SensitiveAccessLogView[];
  privacyStatement: string;
}

export interface ClassEnrollmentView {
  id: number;
  classId: number;
  studentUserId: number | null;
  parentUserId: number | null;
  parentChildId: number | null;
  studentName: string;
  gradeCode: string;
  enrollmentStatus: string;
  guardianShareApproved: boolean;
  joinedAt: string;
  masteryPercent: number | null;
  acquiredCount: number;
  inProgressCount: number;
  toReinforceCount: number;
  notEvaluatedCount: number;
  weeklyMinutes: number;
  completedAssignmentsCount: number;
}

export interface TeacherAssignmentDetailedView {
  id: number;
  classId: number;
  className: string;
  chapterSlug: string;
  subjectCode: string;
  subjectLabel: string;
  assignmentType: 'exercice' | 'evaluation' | 'devoir';
  competenciesJson: Array<{ code: string; title: string }>;
  maxScore: number;
  title: string;
  dueDate: string;
  instructions: string;
  createdAt: string;
  submissionsTotal: number;
  submittedCount: number;
  gradedCount: number;
  averageScorePercent: number | null;
  commonDifficulties: Array<{
    competencyLabel: string;
    studentsAffected: number;
  }>;
  submissions: Array<{
    id: number;
    enrollmentId: number;
    studentName: string;
    status: 'assigned' | 'submitted' | 'graded';
    scorePercent: number | null;
    weakCompetenciesJson: string[];
    teacherComment: string;
    submittedAt: string | null;
  }>;
}

export interface PersonalizedLearningPathView {
  id: number;
  classId: number;
  enrollmentId: number | null;
  targetStudentName: string | null;
  title: string;
  objective: string;
  subjectCode: string;
  subjectLabel: string;
  competenciesJson: string[];
  lessonsJson: string[];
  dueDate: string;
  status: string;
  createdAt: string;
}

export interface TeacherClassAnalyticsPayload {
  classes: Array<{
    id: number;
    name: string;
    gradeCode: string;
    schoolYear: string;
    inviteCode: string;
    studentsCount: number;
    assignmentsCount: number;
  }>;
  selectedClassId: number | null;
  enrollments: ClassEnrollmentView[];
  assignments: TeacherAssignmentDetailedView[];
  learningPaths: PersonalizedLearningPathView[];
  classCompetencySummary: {
    acquiredCount: number;
    inProgressCount: number;
    toReinforceCount: number;
    notEvaluatedCount: number;
    classAverageScore: number | null;
    commonDifficulties: Array<{
      competencyCode: string;
      competencyTitle: string;
      subjectLabel: string;
      affectedStudents: number;
    }>;
  };
  selectedStudentDetail: {
    enrollment: ClassEnrollmentView;
    competencies: ChildCompetencyItem[];
    submissions: Array<{
      assignmentId: number;
      assignmentTitle: string;
      dueDate: string;
      status: string;
      scorePercent: number | null;
    }>;
    recentActivities: StudyActivityEntry[];
  } | null;
  availableLessons: Array<{
    slug: string;
    gradeCode: string;
    subjectCode: string;
    subjectLabel: string;
    lessonTitle: string;
    competencies: Array<{ code: string; title: string }>;
  }>;
  sensitiveAccessLogs: SensitiveAccessLogView[];
}

export interface ParentTeacherThreadView {
  threadKey: string;
  classId: number;
  className: string;
  gradeCode: string;
  studentLabel: string;
  teacherUserId: number;
  teacherName: string;
  parentUserId: number;
  parentName: string;
  unreadCount: number;
  messages: Array<{
    id: number;
    senderUserId: number;
    senderRole: 'parent' | 'teacher';
    senderName: string;
    subject: string;
    body: string;
    isRead: boolean;
    createdAt: string;
  }>;
}

// ==================== PHASE 6 : SAVIA CAMPUS (COLLÈGE & LYCÉE) ====================

export type CampusGradeCode = '6e' | '5e' | '4e' | '3e' | 'Seconde' | 'Première' | 'Terminale';

export type CampusExamType = 'DNB' | 'EAF' | 'BAC';

export type CampusPaperSourceType = 'official_reference' | 'savia_original' | 'ai_generated';

export type CampusSubjectFeatureTab =
  | 'cours'
  | 'fiches'
  | 'exercices'
  | 'quiz'
  | 'devoirs'
  | 'evaluations'
  | 'annales'
  | 'examens';

export type CampusAiMode =
  | 'explication'
  | 'methodologie'
  | 'resolution'
  | 'examens'
  | 'redaction'
  | 'synthese'
  | 'entrainement';

export interface CampusSubjectDef {
  code: string;
  name: string;
  shortLabel: string;
  category: 'tronc_commun' | 'sciences' | 'humanites' | 'langues' | 'specialite' | 'technologie';
  applicableGrades: CampusGradeCode[];
  isSpecialty?: boolean;
  accentHex: string;
  description: string;
  examRelevance?: string;
}

export interface CampusCourseSection {
  heading: string;
  content: string;
  keyFormulaOrConcept?: string;
}

export interface CampusCorrectedExercise {
  id: string;
  title: string;
  difficulty: 'fondamental' | 'standard' | 'approfondi';
  prompt: string;
  competencyCode: string;
  competencyTitle: string;
  options?: string[];
  expectedAnswer: string;
  hints: string[];
  detailedSteps: string[];
}

export interface CampusQuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CampusPastPaperRef {
  id: string;
  year: string;
  sessionLabel: string;
  title: string;
  examType: CampusExamType;
  sourceType: CampusPaperSourceType;
  sourceNote: string;
  durationMinutes: number;
  keyTopics: string[];
  methodOutline: string[];
}

export interface CampusChapterDetail {
  slug: string;
  gradeCode: CampusGradeCode;
  subjectCode: string;
  subjectName: string;
  title: string;
  periodLabel: string;
  durationMinutes: number;
  summary: string;
  objectives: string[];
  courseSections: CampusCourseSection[];
  revisionSheet: {
    essentialPoints: string[];
    commonPitfalls: string[];
    flashcards: Array<{ front: string; back: string }>;
  };
  correctedExercises: CampusCorrectedExercise[];
  quiz: CampusQuizItem[];
  guidedHomework: {
    title: string;
    estimatedMinutes: number;
    instructions: string;
    evaluationCriteria: string[];
  };
  evaluationTest: {
    title: string;
    passingScore: number;
    durationMinutes: number;
    questions: CampusQuizItem[];
  };
  pastPapers: CampusPastPaperRef[];
  examTips: string[];
}

export interface CampusExamQuestion {
  id: string;
  prompt: string;
  points: number;
  options: string[];
  correctIndex: number;
  detailedCorrection: string;
  methodologyTip: string;
}

export interface CampusExamPaper {
  id: string;
  examType: CampusExamType;
  gradeCode: CampusGradeCode;
  subjectCode: string;
  subjectLabel: string;
  title: string;
  sourceType: CampusPaperSourceType;
  sourceLabel: string;
  sourceDisclaimer: string;
  sessionYear: string;
  durationMinutes: number;
  coefficient?: number;
  questions: CampusExamQuestion[];
}

export interface CampusDashboardWidget {
  id: string;
  enabled: boolean;
  order: number;
}

export interface CampusPreferencesView {
  activeGradeCode: CampusGradeCode;
  pinnedSubjects: string[];
  selectedSpecialties: string[];
  dashboardWidgets: CampusDashboardWidget[];
  targetExam: CampusExamType;
  targetScoreOutOf20: number;
}

export interface CampusExamAttemptView {
  id: number;
  examType: CampusExamType;
  gradeCode: string;
  subjectCode: string;
  subjectTitle: string;
  paperSourceType: CampusPaperSourceType;
  scorePercent: number;
  scoreOutOf20: number;
  durationSeconds: number;
  completedAt: string;
}

export interface CampusOrientationAxisScore {
  axis: string;
  label: string;
  score: number;
}

export interface CampusOrientationStateView {
  gradeCode: CampusGradeCode;
  answers: Record<string, string>;
  topAxes: CampusOrientationAxisScore[];
  recommendedSpecialties: string[];
  savedCareers: string[];
  checklistDoneIds: string[];
  nonDiagnosticNotice: string;
}

export interface CampusCareerPath {
  id: string;
  title: string;
  sector: string;
  axis: 'sciences' | 'lettres_humanites' | 'social_eco' | 'numerique_ingenierie' | 'sante_bio';
  summary: string;
  recommendedSpecialties: string[];
  degreeExamples: string[];
  universityPathways: string[];
}

export interface CampusFormationTrack {
  id: string;
  title: string;
  levelAfterBac: string;
  durationLabel: string;
  description: string;
  keyRequirements: string[];
  careerExamples: string[];
}

export interface CampusUserState {
  isAuthenticated: boolean;
  studentFirstName: string;
  preferences: CampusPreferencesView;
  progress: AccountBundle['progress'];
  assessments: AccountBundle['assessments'];
  teacherAssignments: Array<{
    id: number;
    title: string;
    chapterSlug: string;
    dueDate: string;
    instructions: string;
  }>;
  examAttempts: CampusExamAttemptView[];
  orientation: CampusOrientationStateView;
  weeklyDoneMinutes: number;
  weeklyGoalMinutes: number;
  xpPoints: number;
}

export interface CampusAiCoachResponse {
  mode: CampusAiMode;
  academicIntegrityRefusal: boolean;
  headline: string;
  structuredAnswer: string;
  methodSteps: string[];
  guidingQuestions: string[];
  nextStudyAction: string;
  synthesisCard?: {
    title: string;
    bulletPoints: string[];
    pitfallsToAvoid: string[];
  } | null;
}

// ==================== PHASE 7 : BUSINESS MODEL, MONÉTISATION & LANCEMENT ====================

export type BillingCycle = 'monthly' | 'annual';
export type CommercialPlanCode = 'decouverte' | 'premium' | 'famille';
export type PaymentProviderCode =
  | 'none'
  | 'stripe'
  | 'konnect'
  | 'paymee'
  | 'flouci'
  | 'clicktopay';

export interface CommercialAccessRules {
  fullCourses: boolean;
  unlimitedExercises: boolean;
  personalizedPaths: boolean;
  parentReports: boolean;
  examPrep: boolean;
  aiGenerator: boolean;
}

export interface CommercialPlanView {
  id: number;
  code: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  taglineFr: string;
  descriptionFr: string;
  priceMonthlyTnd: number;
  priceAnnualTnd: number;
  priceMonthlyEur: number;
  priceAnnualEur: number;
  trialDays: number;
  maxChildren: number;
  aiDailyQuota: number;
  aiMonthlyTokenBudget: number;
  featuresJson: string[];
  accessRulesJson: CommercialAccessRules;
  isHighlighted: boolean;
  active: boolean;
  orderIndex: number;
  updatedAt: string;
}

export interface PaymentProviderStatus {
  code: Exclude<PaymentProviderCode, 'none'>;
  name: string;
  region: 'tunisia' | 'international';
  supportedCurrencies: Array<'TND' | 'EUR' | 'USD'>;
  description: string;
  envVarsRequired: string[];
  configured: boolean;
  cardDataStored: false;
  modeLabel: string;
}

export interface BillingInvoiceView {
  id: number;
  invoiceNumber: string;
  userId: number;
  subscriptionId: number;
  planCode: string;
  billingCycle: BillingCycle;
  amount: number;
  currency: string;
  status: string;
  providerCode: string;
  notes: string | null;
  issuedAt: string;
  dueDate: string | null;
}

export interface BillingPaymentView {
  id: number;
  subscriptionId: number;
  amount: number;
  currency: string;
  status: string;
  invoiceRef: string;
  description: string;
  providerCode: string;
  invoicePeriodLabel: string | null;
  paymentMethodLabel: string | null;
  createdAt: string;
}

export interface RenewalNotificationView {
  id: number;
  subscriptionId: number;
  notificationType: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface BillingOverviewPayload {
  activeSubscription: {
    id: number;
    planCode: string;
    status: string;
    currency: 'TND' | 'EUR';
    priceMonthly: number;
    billingCycle: BillingCycle;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    canceledAt: string | null;
    providerCode: string;
    maxChildren: number;
    startedAt: string;
  } | null;
  activePlan: CommercialPlanView | null;
  aiUsageToday: number;
  aiUsageMonthTokens: number;
  payments: BillingPaymentView[];
  invoices: BillingInvoiceView[];
  notifications: RenewalNotificationView[];
  providers: PaymentProviderStatus[];
  paymentsEnabled: boolean;
}

export interface AdminUserRow {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  preferredCycle: string | null;
  parentalConsentVerified: boolean;
  createdAt: string;
  activePlanCode: string;
  subscriptionStatus: string;
}

export interface AdminCommercialOverviewPayload {
  kpis: {
    totalUsers: number;
    totalSubscribers: number;
    activeSubscriptions: number;
    trialSubscriptions: number;
    pendingProviderSubscriptions: number;
    canceledSubscriptions: number;
    kidsUsersCount: number;
    campusUsersCount: number;
    otherUsersCount: number;
    realCollectedRevenueTnd: number;
    realCollectedRevenueEur: number;
    configuredTargetMrrTnd: number;
    configuredTargetArrTnd: number;
    conversionRatePercent: number;
    churnRatePercent: number;
    totalAiCalls: number;
    totalAiTokensEst: number;
    estimatedAiCostUsd: number;
  };
  aiBreakdownByEndpoint: Array<{
    endpoint: string;
    calls: number;
    tokensEst: number;
    costUsd: number;
  }>;
  aiBreakdownByCycle: Array<{
    cycle: string;
    calls: number;
    costUsd: number;
  }>;
  plans: CommercialPlanView[];
  providers: PaymentProviderStatus[];
  recentInvoices: Array<
    BillingInvoiceView & {
      userEmail: string;
    }
  >;
  revenueNotice: string;
}

export interface SystemMonitoringSnapshot {
  status: 'healthy' | 'degraded';
  checkedAt: string;
  uptimeSeconds: number;
  databaseConnected: boolean;
  databaseLatencyMs: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  aiConfigured: boolean;
  paymentsLiveCount: number;
  backupExportReady: boolean;
  totalAiCostUsd30d: number;
  recommendations: string[];
}

export interface BlogPostView {
  id: number;
  slug: string;
  locale: 'fr' | 'en' | 'ar';
  category: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  authorLabel: string;
  readingMinutes: number;
  published: boolean;
  publishedAt: string;
}






