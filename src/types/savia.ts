import type { CycleId } from '../data/curriculumCatalog.ts';

export type UserRole = 'student' | 'parent' | 'teacher' | 'content_manager' | 'admin';
export type CompanionGender = 'boy' | 'girl';

export type AppView =
  | 'landing'
  | 'curriculum'
  | 'programme-cp'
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
  | 'pricing'
  | 'privacy'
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
