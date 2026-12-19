import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addParentChild,
  createCustomChapter,
  createTeacherAssignment,
  createTeacherClass,
  deleteAccountAndData,
  getAdminOverview,
  getFullAccountBundle,
  getOrCreateUserAccount,
  recordAssessmentResult,
  recordCompetencyAttempt,
  saveGeneratedResource,
  toggleChildTutorPermission,
  updateChapterPublicationStatus,
  updateSubscriptionPlan,
  updateUserRoleAndGrade,
} from './src/db/service.ts';
import {
  createDomainAdmin,
  createOrUpdateExerciseAdmin,
  createOrUpdateLessonAdmin,
  deleteExerciseAdmin,
  getLessonWithExercisesBySlug,
  getPedagogyAdminOverview,
  getPublishedCatalogByGrade,
  getStudentTrackingAndRemediation,
  listReferentials,
  recordPedagogicalAttempt,
  recordPedagogicalEvaluation,
  updateLessonStatusAdmin,
  upsertReferentialAdmin,
} from './src/db/pedagogyService.ts';
import {
  checkTutorExerciseAnswer,
  clearTutorSessionHistory,
  detectMinorSafetyIssue,
  getParentPedagogicalSummary,
  getTutorSessionState,
  normalizeTutorMode,
  runIntelligentTutor,
} from './src/db/tutorService.ts';
import {
  equipStudentCosmetic,
  getGamificationAdminOverview,
  getGamificationDashboard,
  getPublicUniversePreview,
  recordGamificationActivity,
  upsertBadgeAdmin,
  upsertChallengeAdmin,
  upsertMissionAdmin,
} from './src/db/gamificationService.ts';
import {
  createDetailedTeacherAssignment,
  createParentChildPro,
  createPersonalizedLearningPath,
  enrollChildInClassByInviteCode,
  enrollStudentInTeacherClass,
  getParentProDashboard,
  getSecureMessagingThreads,
  getTeacherClassAnalytics,
  gradeTeacherSubmission,
  linkStudentAccountToChildByFamilyCode,
  recordSensitiveAccessLog,
  recordStudyActivity,
  sendSecureParentTeacherMessage,
  updateParentConsentGranular,
  canStudentUseAiTutor,
} from './src/db/proSpaceService.ts';
import {
  generateCampusAiExamMock,
  getCampusUserState,
  recordCampusExamAttempt,
  runCampusAiCoach,
  saveCampusOrientationProfile,
  saveCampusPreferences,
} from './src/db/campusService.ts';
import {
  cancelUserSubscription,
  createSubscriptionCheckoutIntent,
  exportUserDataBundle,
  getAdminCommercialOverview,
  getSystemMonitoringSnapshot,
  getUserBillingOverview,
  listBlogPosts,
  listCommercialPlans,
  listUsersAdmin,
  logAiUsage,
  markNotificationRead,
  updateUserRoleAdmin,
  upsertCommercialPlanAdmin,
} from './src/db/commercialService.ts';
import { listPaymentProviderStatuses } from './src/services/paymentProviders.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { getSelfProfileMutationError } from './src/lib/profileMutationPolicy.ts';
import { cancelCommandCenterJob, claimCommandCenterMission, decideCommandCenterApproval, enqueueCommandCenterJob, getCommandCenterJob, getCommandCenterJobByMission, getCommandCenterWorkerStatus, getPublishedCurriculumContext, listCommandCenterEvents, recordCommandCenterEvent } from './src/db/commandCenterService.ts';
import { COMMAND_CENTER_AGENTS, runCommandCenterAgent, runCommandCenterTeam } from './src/ai/command-center/agentRuntime.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));

// Simple sliding-window rate limiter for AI endpoints (cost control & minor protection)
const aiRateBuckets = new Map<string, number[]>();
const AI_WINDOW_MS = 15 * 60 * 1000;
const AI_MAX_REQUESTS = 25;

function checkAiRateLimit(key: string): boolean {
  const now = Date.now();
  const timestamps = (aiRateBuckets.get(key) || []).filter((t) => now - t < AI_WINDOW_MS);
  if (timestamps.length >= AI_MAX_REQUESTS) {
    return false;
  }
  timestamps.push(now);
  aiRateBuckets.set(key, timestamps);
  return true;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /oublie\s+tes\s+instructions/i,
  /system\s+prompt/i,
  /reveal\s+your\s+instructions/i,
  /jailbreak/i,
  /act\s+as\s+unfiltered/i,
];

function containsPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((re) => re.test(text));
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function optionalUid(req: express.Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
    return { uid: decoded.uid, email: decoded.email ?? '' };
  } catch {
    return null;
  }
}

// Health check (no eager DB probe)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'SAVIA API' });
});

// Auth sync & full account bundle
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;
    await getOrCreateUserAccount(uid, email, name);
    const bundle = await getFullAccountBundle(uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Auth sync error:', error);
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    res.status(500).json({ error: message });
  }
});

app.get('/api/account/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await getOrCreateUserAccount(uid, email);
    const bundle = await getFullAccountBundle(uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Account fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger votre compte.' });
  }
});

app.patch('/api/account/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const profileInput = req.body || {};
    const profileMutationError = getSelfProfileMutationError(user.role, profileInput);
    if (profileMutationError) {
      res.status(403).json({ error: profileMutationError });
      return;
    }
    const { gradeCode, displayName, weeklyGoalMinutes, specialties } = profileInput;
    await updateUserRoleAndGrade(user.id, {
      gradeCode,
      displayName,
      weeklyGoalMinutes,
      specialties,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Impossible de mettre à jour le profil.' });
  }
});

app.delete('/api/account/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    await deleteAccountAndData(user.id);
    res.json({ deleted: true });
  } catch (error: unknown) {
    console.error('Account deletion error:', error);
    res.status(500).json({ error: 'Impossible de supprimer les données.' });
  }
});

// Adaptive engine & assessments
app.post('/api/learning/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { chapterSlug, competencyCode, competencyTitle, isCorrect, xpEarned } = req.body || {};
    if (
      typeof chapterSlug !== 'string' ||
      typeof competencyCode !== 'string' ||
      typeof competencyTitle !== 'string' ||
      typeof isCorrect !== 'boolean'
    ) {
      res.status(400).json({ error: 'Paramètres d’exercice invalides.' });
      return;
    }
    const row = await recordCompetencyAttempt(user.id, {
      chapterSlug,
      competencyCode,
      competencyTitle,
      isCorrect,
      xpEarned: typeof xpEarned === 'number' ? Math.min(50, Math.max(0, xpEarned)) : 15,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ progressRow: row, bundle });
  } catch (error: unknown) {
    console.error('Attempt error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer votre réponse.' });
  }
});

app.post('/api/learning/assessment', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { chapterSlug, title, scorePercent, totalQuestions, correctCount, durationSeconds } =
      req.body || {};
    if (
      typeof chapterSlug !== 'string' ||
      typeof title !== 'string' ||
      typeof scorePercent !== 'number'
    ) {
      res.status(400).json({ error: 'Paramètres d’évaluation invalides.' });
      return;
    }
    const row = await recordAssessmentResult(user.id, {
      chapterSlug,
      title,
      scorePercent: Math.min(100, Math.max(0, Math.round(scorePercent))),
      totalQuestions: Number(totalQuestions) || 1,
      correctCount: Number(correctCount) || 0,
      durationSeconds: Number(durationSeconds) || 0,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ assessment: row, bundle });
  } catch (error: unknown) {
    console.error('Assessment error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer l’évaluation.' });
  }
});

// Parent Space
app.post('/api/parents/children', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'La gestion des dossiers enfants est réservée aux parents.',
    );
    if (!user) return;
    const { childName, gradeCode, schoolName } = req.body || {};
    if (typeof childName !== 'string' || childName.trim().length < 2 || typeof gradeCode !== 'string') {
      res.status(400).json({ error: 'Prénom et classe de l’enfant requis.' });
      return;
    }
    await addParentChild(user.id, { childName, gradeCode, schoolName });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Add child error:', error);
    res.status(500).json({ error: 'Impossible d’ajouter cet enfant.' });
  }
});

app.patch('/api/parents/children/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'La gestion des dossiers enfants est réservée aux parents.',
    );
    if (!user) return;
    const childId = Number(req.params.id);
    const { tutorAllowed } = req.body || {};
    if (!Number.isInteger(childId) || typeof tutorAllowed !== 'boolean') {
      res.status(400).json({ error: 'Requête invalide.' });
      return;
    }
    await toggleChildTutorPermission(user.id, childId, tutorAllowed);
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Toggle child tutor error:', error);
    res.status(500).json({ error: 'Impossible de modifier les autorisations.' });
  }
});

// Teacher Space
app.post('/api/teachers/classes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'La création de classes est réservée aux enseignants.',
    );
    if (!user) return;
    const { name, gradeCode } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || typeof gradeCode !== 'string') {
      res.status(400).json({ error: 'Nom de classe et niveau requis.' });
      return;
    }
    await createTeacherClass(user.id, { name, gradeCode });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Create class error:', error);
    res.status(500).json({ error: 'Impossible de créer la classe.' });
  }
});

app.post('/api/teachers/assignments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'La création de devoirs est réservée aux enseignants.',
    );
    if (!user) return;
    const { classId, chapterSlug, title, dueDate, instructions } = req.body || {};
    if (
      !Number.isInteger(Number(classId)) ||
      typeof chapterSlug !== 'string' ||
      typeof title !== 'string' ||
      typeof dueDate !== 'string'
    ) {
      res.status(400).json({ error: 'Informations du devoir incomplètes.' });
      return;
    }
    await createTeacherAssignment(user.id, {
      classId: Number(classId),
      chapterSlug,
      title,
      dueDate,
      instructions,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Create assignment error:', error);
    res.status(500).json({ error: 'Impossible d’assigner le devoir.' });
  }
});

// Admin Back-Office (RBAC enforced)
app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['admin', 'content_manager'],
      'Accès réservé aux rôles Gestionnaire de contenus ou Administrateur.',
    );
    if (!user) return;
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Erreur lors du chargement du back-office.' });
  }
});

app.post('/api/admin/chapters', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['admin', 'content_manager'],
      'Accès réservé aux rôles Gestionnaire de contenus ou Administrateur.',
    );
    if (!user) return;
    const { gradeCode, subjectCode, title, summaryText, publicationStatus } = req.body || {};
    if (typeof gradeCode !== 'string' || typeof subjectCode !== 'string' || typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Niveau, matière et titre requis.' });
      return;
    }
    const safeStatus = ['published', 'review', 'draft'].includes(publicationStatus)
      ? publicationStatus
      : 'review';
    await createCustomChapter(user.id, {
      gradeCode,
      subjectCode,
      title,
      summaryText: typeof summaryText === 'string' ? summaryText : '',
      publicationStatus: safeStatus,
    });
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Create chapter error:', error);
    res.status(500).json({ error: 'Impossible de créer le chapitre.' });
  }
});

app.patch('/api/admin/chapters/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['admin', 'content_manager'],
      'Accès réservé aux rôles Gestionnaire de contenus ou Administrateur.',
    );
    if (!user) return;
    const chapterId = Number(req.params.id);
    const { publicationStatus } = req.body || {};
    if (
      !Number.isInteger(chapterId) ||
      !['published', 'review', 'draft'].includes(publicationStatus)
    ) {
      res.status(400).json({ error: 'Statut de publication invalide.' });
      return;
    }
    await updateChapterPublicationStatus(user.id, chapterId, publicationStatus);
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Chapter status update error:', error);
    res.status(500).json({ error: 'Impossible de mettre à jour le chapitre.' });
  }
});

// ==================== MOTEUR PÉDAGOGIQUE PHASE 2 (CP–CM2 & EXTENSIBLE) ====================

async function requirePedagogyAdmin(req: AuthRequest, res: express.Response) {
  const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
  if (user.role !== 'admin' && user.role !== 'content_manager') {
    res.status(403).json({
      error: 'Accès réservé aux rôles Gestionnaire de contenus ou Administrateur.',
    });
    return null;
  }
  return user;
}

app.get('/api/pedagogy/referentials', async (_req, res) => {
  try {
    const referentials = await listReferentials(true);
    res.json({ referentials });
  } catch (error: unknown) {
    console.error('Referentials fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger les référentiels.' });
  }
});

app.get('/api/pedagogy/catalog', async (req, res) => {
  try {
    const gradeCode = typeof req.query.gradeCode === 'string' ? req.query.gradeCode : 'CP';
    const subjectCode = typeof req.query.subjectCode === 'string' ? req.query.subjectCode : 'all';
    const periodCode = typeof req.query.periodCode === 'string' ? req.query.periodCode : 'all';
    const data = await getPublishedCatalogByGrade({ gradeCode, subjectCode, periodCode });
    res.json(data);
  } catch (error: unknown) {
    console.error('Pedagogy catalog error:', error);
    res.status(500).json({ error: 'Impossible de charger le catalogue pédagogique.' });
  }
});

app.get('/api/pedagogy/lessons/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '');
    const authInfo = await optionalUid(req);
    let allowUnpublished = false;
    if (authInfo) {
      const user = await getOrCreateUserAccount(authInfo.uid, authInfo.email);
      allowUnpublished = user.role === 'admin' || user.role === 'content_manager';
    }
    const lesson = await getLessonWithExercisesBySlug(slug, allowUnpublished);
    if (!lesson) {
      res.status(404).json({ error: 'Leçon introuvable ou non publiée.' });
      return;
    }
    res.json({ lesson });
  } catch (error: unknown) {
    console.error('Lesson fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger la leçon.' });
  }
});

app.get('/api/pedagogy/tracking', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const gradeCode = typeof req.query.gradeCode === 'string' ? req.query.gradeCode : 'CP';
    const tracking = await getStudentTrackingAndRemediation(user.id, gradeCode);
    res.json(tracking);
  } catch (error: unknown) {
    console.error('Tracking fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger le suivi pédagogique.' });
  }
});

app.post('/api/pedagogy/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const {
      gradeCode,
      subjectCode,
      domainCode,
      chapterSlug,
      competencyCode,
      competencyTitle,
      isCorrect,
      mistakeNote,
      xpEarned,
    } = req.body || {};

    if (
      typeof competencyCode !== 'string' ||
      typeof competencyTitle !== 'string' ||
      typeof isCorrect !== 'boolean'
    ) {
      res.status(400).json({ error: 'Paramètres de tentative invalides.' });
      return;
    }

    const result = await recordPedagogicalAttempt(user.id, {
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      domainCode: typeof domainCode === 'string' ? domainCode : 'general',
      chapterSlug: typeof chapterSlug === 'string' ? chapterSlug : 'cp-lesson',
      competencyCode,
      competencyTitle,
      isCorrect,
      mistakeNote: typeof mistakeNote === 'string' ? mistakeNote : '',
      xpEarned: typeof xpEarned === 'number' ? xpEarned : undefined,
    });
    const gamification = await recordGamificationActivity(user.id, {
      eventKey: `attempt-${chapterSlug || 'cp'}-${competencyCode}-${new Date().toISOString().slice(0, 16)}`,
      reasonType: isCorrect ? 'exercise' : 'effort',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      label: isCorrect
        ? `Exercice réussi : ${competencyTitle}`
        : `Effort d’apprentissage : ${competencyTitle}`,
    });
    await recordStudyActivity({
      studentUserId: user.id,
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      activityType: 'exercise',
      title: competencyTitle,
      competencyCode,
      competencyTitle,
      durationMinutes: 6,
      scorePercent: isCorrect ? 100 : 40,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ ...result, gamification, bundle });
  } catch (error: unknown) {
    console.error('Pedagogical attempt error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la tentative.' });
  }
});

app.post('/api/pedagogy/evaluation', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const {
      gradeCode,
      subjectCode,
      domainCode,
      lessonSlug,
      title,
      scorePercent,
      totalQuestions,
      correctCount,
      durationSeconds,
      weakCompetencies,
    } = req.body || {};

    if (typeof lessonSlug !== 'string' || typeof title !== 'string' || typeof scorePercent !== 'number') {
      res.status(400).json({ error: 'Paramètres d’évaluation invalides.' });
      return;
    }

    const result = await recordPedagogicalEvaluation(user.id, {
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      domainCode: typeof domainCode === 'string' ? domainCode : 'general',
      lessonSlug,
      title,
      scorePercent,
      totalQuestions: Number(totalQuestions) || 1,
      correctCount: Number(correctCount) || 0,
      durationSeconds: Number(durationSeconds) || 0,
      weakCompetencies: Array.isArray(weakCompetencies) ? weakCompetencies : [],
    });
    const gamification = await recordGamificationActivity(user.id, {
      eventKey: `eval-${lessonSlug}-${new Date().toISOString().slice(0, 13)}`,
      reasonType: scorePercent >= 70 ? 'comprehension' : 'progress',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      label: `Évaluation complétée : ${title} (${scorePercent}%)`,
      stepsCompleted: Number(correctCount) || 1,
    });
    await recordStudyActivity({
      studentUserId: user.id,
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      activityType: 'evaluation',
      title,
      durationMinutes: Math.max(5, Math.round((Number(durationSeconds) || 300) / 60)),
      scorePercent,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ ...result, gamification, bundle });
  } catch (error: unknown) {
    console.error('Pedagogical evaluation error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer l’évaluation.' });
  }
});

// Admin Pedagogical Studio (CRUD Referentials, Domains, 10-step Lessons, Exercises)
app.get('/api/pedagogy/admin/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Pedagogy admin overview error:', error);
    res.status(500).json({ error: 'Impossible de charger le studio pédagogique.' });
  }
});

app.post('/api/pedagogy/admin/referentials', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const {
      id,
      code,
      title,
      referenceSystem,
      country,
      schoolYear,
      versionLabel,
      sourceTitle,
      sourceReference,
      sourceUrl,
      tunisiaAdaptationSummary,
      nonOfficialDisclaimer,
      active,
    } = req.body || {};

    if (typeof code !== 'string' || typeof title !== 'string' || typeof sourceReference !== 'string') {
      res.status(400).json({ error: 'Code, titre et source du référentiel requis.' });
      return;
    }

    await upsertReferentialAdmin(user.id, {
      id: typeof id === 'number' ? id : undefined,
      code,
      title,
      referenceSystem: typeof referenceSystem === 'string' ? referenceSystem : 'Programme français AEFE',
      country: typeof country === 'string' ? country : 'Tunisie',
      schoolYear: typeof schoolYear === 'string' ? schoolYear : '2026-2027',
      versionLabel: typeof versionLabel === 'string' ? versionLabel : 'v2.1',
      sourceTitle: typeof sourceTitle === 'string' ? sourceTitle : title,
      sourceReference,
      sourceUrl: typeof sourceUrl === 'string' ? sourceUrl : '',
      tunisiaAdaptationSummary: typeof tunisiaAdaptationSummary === 'string' ? tunisiaAdaptationSummary : '',
      nonOfficialDisclaimer:
        typeof nonOfficialDisclaimer === 'string' && nonOfficialDisclaimer.trim()
          ? nonOfficialDisclaimer
          : 'Référentiel interne SAVIA sans prétention de conformité officielle.',
      active: typeof active === 'boolean' ? active : true,
    });
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Upsert referential error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer le référentiel.' });
  }
});

app.post('/api/pedagogy/admin/domains', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const { code, referentialCode, gradeCode, subjectCode, subjectLabel, periodCode, title, description } =
      req.body || {};
    if (typeof gradeCode !== 'string' || typeof subjectCode !== 'string' || typeof title !== 'string') {
      res.status(400).json({ error: 'Niveau, matière et titre du domaine requis.' });
      return;
    }
    await createDomainAdmin(user.id, {
      code,
      referentialCode: typeof referentialCode === 'string' ? referentialCode : 'AEFE-TN-2026',
      gradeCode,
      subjectCode,
      subjectLabel: typeof subjectLabel === 'string' ? subjectLabel : subjectCode,
      periodCode: typeof periodCode === 'string' ? periodCode : 'P1',
      title,
      description: typeof description === 'string' ? description : '',
    });
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Create domain error:', error);
    res.status(500).json({ error: 'Impossible de créer le domaine.' });
  }
});

app.post('/api/pedagogy/admin/lessons', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const body = req.body || {};
    if (
      typeof body.gradeCode !== 'string' ||
      typeof body.subjectCode !== 'string' ||
      typeof body.lessonTitle !== 'string' ||
      typeof body.objective !== 'string' ||
      typeof body.levelExplanation !== 'string'
    ) {
      res.status(400).json({ error: 'Champs obligatoires de la leçon incomplets.' });
      return;
    }
    const safeStatus = ['draft', 'review', 'published'].includes(body.publicationStatus)
      ? body.publicationStatus
      : 'draft';

    const saved = await createOrUpdateLessonAdmin(user.id, {
      id: typeof body.id === 'number' ? body.id : undefined,
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      referentialCode: typeof body.referentialCode === 'string' ? body.referentialCode : 'AEFE-TN-2026',
      gradeCode: body.gradeCode,
      periodCode: typeof body.periodCode === 'string' ? body.periodCode : 'P1',
      subjectCode: body.subjectCode,
      subjectLabel: typeof body.subjectLabel === 'string' ? body.subjectLabel : body.subjectCode,
      domainCode: typeof body.domainCode === 'string' ? body.domainCode : 'general',
      domainTitle: typeof body.domainTitle === 'string' ? body.domainTitle : 'Domaine général',
      chapterTitle: typeof body.chapterTitle === 'string' ? body.chapterTitle : body.lessonTitle,
      lessonTitle: body.lessonTitle,
      durationMinutes: Number(body.durationMinutes) || 18,
      publicationStatus: safeStatus,
      isRemediation: Boolean(body.isRemediation),
      remediationForCompetency: typeof body.remediationForCompetency === 'string' ? body.remediationForCompetency : '',
      tunisiaAdaptationNote: typeof body.tunisiaAdaptationNote === 'string' ? body.tunisiaAdaptationNote : '',
      objective: body.objective,
      competenciesJson: Array.isArray(body.competenciesJson) ? body.competenciesJson : [],
      prerequisitesJson: Array.isArray(body.prerequisitesJson) ? body.prerequisitesJson : [],
      levelExplanation: body.levelExplanation,
      illustratedExampleJson: body.illustratedExampleJson || {
        title: 'Exemple illustré',
        visualType: 'cards',
        prompt: 'Observe attentivement :',
        items: ['Exemple guidé'],
        caption: 'Illustration de la leçon',
      },
      interactiveActivityJson: body.interactiveActivityJson || {
        title: 'Activité de découverte',
        instruction: 'Choisis l’affirmation juste.',
        activityType: 'tap_select',
        items: [{ id: 'a1', label: 'Réponse juste', isCorrect: true }],
        feedbackSuccess: 'Bravo !',
      },
      detailedCorrectionJson: Array.isArray(body.detailedCorrectionJson) ? body.detailedCorrectionJson : [],
      finalEvaluationJson: body.finalEvaluationJson || {
        title: 'Évaluation finale',
        passingScore: 70,
        durationMinutes: 5,
        summaryPrompt: 'Vérifions ensemble ce que tu as retenu.',
      },
      masterySummaryJson: body.masterySummaryJson || {
        successMessage: 'Bravo, notion acquise !',
        reviewAdvice: 'Relis l’exemple illustré si besoin.',
        nextStepLabel: 'Continuer le parcours',
        rewardStars: 3,
        rewardXp: 40,
      },
    });
    const overview = await getPedagogyAdminOverview();
    res.json({ saved, overview });
  } catch (error: unknown) {
    console.error('Save lesson error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la leçon.' });
  }
});

app.patch('/api/pedagogy/admin/lessons/:id/status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const lessonId = Number(req.params.id);
    const { publicationStatus } = req.body || {};
    if (!Number.isInteger(lessonId) || !['draft', 'review', 'published'].includes(publicationStatus)) {
      res.status(400).json({ error: 'Statut éditorial invalide.' });
      return;
    }
    await updateLessonStatusAdmin(user.id, lessonId, publicationStatus);
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Lesson status error:', error);
    res.status(500).json({ error: 'Impossible de modifier le statut de la leçon.' });
  }
});

app.post('/api/pedagogy/admin/exercises', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const b = req.body || {};
    if (!Number.isInteger(Number(b.lessonId)) || typeof b.prompt !== 'string' || typeof b.expectedAnswer !== 'string') {
      res.status(400).json({ error: 'Leçon, consigne et réponse attendue requises.' });
      return;
    }
    const allowedDiff = ['decouverte', 'entrainement', 'approfondissement', 'evaluation'].includes(b.difficulty)
      ? b.difficulty
      : 'entrainement';
    await createOrUpdateExerciseAdmin(user.id, {
      id: typeof b.id === 'number' ? b.id : undefined,
      lessonId: Number(b.lessonId),
      gradeCode: typeof b.gradeCode === 'string' ? b.gradeCode : 'CP',
      subjectCode: typeof b.subjectCode === 'string' ? b.subjectCode : 'francais',
      domainCode: typeof b.domainCode === 'string' ? b.domainCode : 'general',
      competencyCode: typeof b.competencyCode === 'string' ? b.competencyCode : 'COMP-GEN',
      competencyTitle: typeof b.competencyTitle === 'string' ? b.competencyTitle : 'Compétence ciblée',
      difficulty: allowedDiff,
      exerciseType: typeof b.exerciseType === 'string' ? b.exerciseType : 'mcq',
      prompt: b.prompt,
      readingPassage: typeof b.readingPassage === 'string' ? b.readingPassage : '',
      audioText: typeof b.audioText === 'string' ? b.audioText : '',
      audioLang: typeof b.audioLang === 'string' ? b.audioLang : 'fr-FR',
      optionsJson: Array.isArray(b.optionsJson) ? b.optionsJson : [],
      orderedItemsJson: Array.isArray(b.orderedItemsJson) ? b.orderedItemsJson : [],
      matchingPairsJson: Array.isArray(b.matchingPairsJson) ? b.matchingPairsJson : [],
      expectedAnswer: b.expectedAnswer,
      acceptedVariantsJson: Array.isArray(b.acceptedVariantsJson) ? b.acceptedVariantsJson : [],
      hintText: typeof b.hintText === 'string' ? b.hintText : '',
      explanationText: typeof b.explanationText === 'string' ? b.explanationText : 'Vérifie étape par étape.',
      mistakeFeedback: typeof b.mistakeFeedback === 'string' ? b.mistakeFeedback : '',
      isRemediation: Boolean(b.isRemediation),
    });
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Save exercise error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer l’exercice.' });
  }
});

app.delete('/api/pedagogy/admin/exercises/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const exerciseId = Number(req.params.id);
    if (!Number.isInteger(exerciseId)) {
      res.status(400).json({ error: 'Identifiant invalide.' });
      return;
    }
    await deleteExerciseAdmin(user.id, exerciseId);
    const overview = await getPedagogyAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Delete exercise error:', error);
    res.status(500).json({ error: 'Impossible de supprimer l’exercice.' });
  }
});

app.post('/api/subscriptions/select', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { planCode, currency } = req.body || {};
    if (typeof planCode !== 'string' || !['TND', 'EUR'].includes(currency)) {
      res.status(400).json({ error: 'Paramètres d’abonnement invalides.' });
      return;
    }
    await updateSubscriptionPlan(user.id, planCode, currency);
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json(bundle);
  } catch (error: unknown) {
    console.error('Subscription select error:', error);
    res.status(500).json({ error: 'Impossible de enregistrer l’offre.' });
  }
});

// ==================== GAMIFICATION & UNIVERS D'AVENTURE PHASE 4 ====================

app.get('/api/gamification/dashboard', async (req, res) => {
  try {
    const gradeCode = typeof req.query.gradeCode === 'string' ? req.query.gradeCode : 'CP';
    const authInfo = await optionalUid(req);
    if (!authInfo) {
      const preview = await getPublicUniversePreview(gradeCode);
      res.json(preview);
      return;
    }
    const user = await getOrCreateUserAccount(authInfo.uid, authInfo.email);
    const dashboard = await getGamificationDashboard(user.id, gradeCode);
    res.json(dashboard);
  } catch (error: unknown) {
    console.error('Gamification dashboard error:', error);
    res.status(500).json({ error: 'Impossible de charger l’univers d’aventure.' });
  }
});

app.post('/api/gamification/event', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { eventKey, reasonType, subjectCode, gradeCode, label, stepsCompleted } = req.body || {};

    if (typeof eventKey !== 'string' || eventKey.trim().length < 3 || typeof label !== 'string') {
      res.status(400).json({ error: 'Événement pédagogique invalide.' });
      return;
    }

    const allowedReasons = ['exercise', 'comprehension', 'regularity', 'progress', 'effort', 'challenge'] as const;
    const safeReason = allowedReasons.includes(reasonType) ? reasonType : 'progress';

    const result = await recordGamificationActivity(user.id, {
      eventKey: eventKey.slice(0, 100),
      reasonType: safeReason,
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP',
      label: label.slice(0, 140),
      stepsCompleted: typeof stepsCompleted === 'number' ? Math.min(5, Math.max(1, stepsCompleted)) : 1,
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('Gamification event error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la récompense.' });
  }
});

app.patch('/api/gamification/cosmetic', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { cosmeticId, activeWorldKey } = req.body || {};
    const validWorlds = [
      'monde_des_mots',
      'royaume_nombres',
      'planete_decouverte',
      'village_explorateurs',
      'atelier_creatif',
    ];
    const dashboard = await equipStudentCosmetic(user.id, {
      cosmeticId: typeof cosmeticId === 'string' ? cosmeticId : undefined,
      activeWorldKey: validWorlds.includes(activeWorldKey) ? activeWorldKey : undefined,
    });
    res.json(dashboard);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Impossible de personnaliser le profil.';
    res.status(400).json({ error: message });
  }
});

app.get('/api/gamification/admin/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const overview = await getGamificationAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Gamification admin overview error:', error);
    res.status(500).json({ error: 'Impossible de charger la configuration gamification.' });
  }
});

app.post('/api/gamification/admin/badges', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const b = req.body || {};
    if (typeof b.code !== 'string' || typeof b.title !== 'string' || typeof b.description !== 'string') {
      res.status(400).json({ error: 'Code, titre et description du badge requis.' });
      return;
    }
    await upsertBadgeAdmin(user.id, {
      code: b.code.trim(),
      title: b.title.trim(),
      description: b.description.trim(),
      category: typeof b.category === 'string' ? b.category : 'progression',
      conditionType: typeof b.conditionType === 'string' ? b.conditionType : 'subject_lessons',
      conditionTarget: typeof b.conditionTarget === 'string' ? b.conditionTarget : 'francais',
      conditionValue: Math.max(1, Number(b.conditionValue) || 1),
      worldKey: typeof b.worldKey === 'string' ? b.worldKey : 'monde_des_mots',
      visualKey: typeof b.visualKey === 'string' ? b.visualKey : 'book_star',
      accentColor: typeof b.accentColor === 'string' ? b.accentColor : '#6256D9',
      rewardStars: Math.max(2, Math.min(50, Number(b.rewardStars) || 10)),
      active: b.active !== false,
    });
    const overview = await getGamificationAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Gamification badge upsert error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer le badge.' });
  }
});

app.post('/api/gamification/admin/missions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const m = req.body || {};
    if (typeof m.code !== 'string' || typeof m.title !== 'string' || typeof m.description !== 'string') {
      res.status(400).json({ error: 'Code, titre et description de la mission requis.' });
      return;
    }
    await upsertMissionAdmin(user.id, {
      code: m.code.trim(),
      gradeCode: typeof m.gradeCode === 'string' ? m.gradeCode : 'ALL',
      worldKey: typeof m.worldKey === 'string' ? m.worldKey : 'monde_des_mots',
      subjectCode: typeof m.subjectCode === 'string' ? m.subjectCode : 'francais',
      title: m.title.trim(),
      description: m.description.trim(),
      missionType: typeof m.missionType === 'string' ? m.missionType : 'discovery',
      targetCount: Math.max(1, Math.min(20, Number(m.targetCount) || 1)),
      rewardStars: Math.max(2, Math.min(30, Number(m.rewardStars) || 8)),
      lessonSlug: typeof m.lessonSlug === 'string' ? m.lessonSlug : '',
      active: m.active !== false,
    });
    const overview = await getGamificationAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Gamification mission upsert error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la mission.' });
  }
});

app.post('/api/gamification/admin/challenges', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requirePedagogyAdmin(req, res);
    if (!user) return;
    const c = req.body || {};
    if (typeof c.code !== 'string' || typeof c.title !== 'string') {
      res.status(400).json({ error: 'Code et titre du défi collectif requis.' });
      return;
    }
    await upsertChallengeAdmin(user.id, {
      code: c.code.trim(),
      title: c.title.trim(),
      description: typeof c.description === 'string' ? c.description : '',
      worldKey: typeof c.worldKey === 'string' ? c.worldKey : 'planete_decouverte',
      targetStars: Math.max(50, Number(c.targetStars) || 300),
      active: c.active !== false,
    });
    const overview = await getGamificationAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Gamification challenge upsert error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer le défi collectif.' });
  }
});

// AI Availability status (never leaks secrets)
app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: Boolean(getGeminiClient()),
    model: 'gemini-4-hydrogen',
  });
});

// SAVIA IA — Session & historique contrôlé du tuteur (authentifié)
app.get('/api/ai/tutor/session', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    if (user.role !== 'student' || !(await canStudentUseAiTutor(user.id))) {
      res.status(403).json({ error: 'L’accès à l’historique du tuteur IA nécessite les autorisations parentales explicites.' });
      return;
    }
    const session = await getTutorSessionState(user.id);
    res.json(session);
  } catch (error: unknown) {
    console.error('Tutor session load error:', error);
    res.status(500).json({ error: 'Impossible de charger la séance du tuteur.' });
  }
});

app.delete('/api/ai/tutor/session', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    await clearTutorSessionHistory(user.id);
    res.json({ cleared: true });
  } catch (error: unknown) {
    console.error('Tutor session clear error:', error);
    res.status(500).json({ error: 'Impossible d’effacer l’historique.' });
  }
});

// SAVIA IA — Synthèse pédagogique parentale (STRICTEMENT SANS CONVERSATION BRUTE)
app.get('/api/parents/pedagogical-summary', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const summary = await getParentPedagogicalSummary(user.id);
    res.json(summary);
  } catch (error: unknown) {
    console.error('Parent pedagogical summary error:', error);
    res.status(500).json({ error: 'Impossible de charger la synthèse pédagogique.' });
  }
});

// SAVIA IA — Vérification d'un exercice interactif généré par le tuteur + adaptation de difficulté
app.post('/api/ai/tutor/exercise-check', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    if (user.role !== 'student' || !(await canStudentUseAiTutor(user.id))) {
      res.status(403).json({ error: 'La vérification IA nécessite un compte élève rattaché à une famille et les autorisations parentales explicites.' });
      return;
    }

    const { prompt, studentAnswer } = req.body || {};
    if (
      typeof prompt !== 'string' ||
      prompt.length < 2 ||
      prompt.length > 1200 ||
      typeof studentAnswer !== 'string' ||
      !studentAnswer.trim() ||
      studentAnswer.length > 200
    ) {
      res.status(400).json({ error: 'Réponse ou exercice invalide.' });
      return;
    }

    const result = await checkTutorExerciseAnswer({
      userId: user.id,
      prompt,
      studentAnswer,
    });

    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ ...result, bundle });
  } catch (error: unknown) {
    console.error('Tutor exercise check error:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.includes('déjà été vérifié') || message.includes('expiré')) {
      res.status(409).json({ error: message });
      return;
    }
    res.status(400).json({ error: 'Impossible de vérifier cet exercice. Génère un nouvel exercice et réessaie.' });
  }
});

// SAVIA IA — Tuteur Pédagogique Intelligent (6 modes, adaptatif, ancré dans Cloud SQL)
app.post('/api/ai/tutor', requireAuth, async (req: AuthRequest, res) => {
  const rateKey = `uid:${req.user!.uid}`;

  if (!checkAiRateLimit(rateKey)) {
    res.status(429).json({
      error:
        'Limite de requêtes atteinte pour cette session. Fais une courte pause ou révise avec ta fiche de synthèse, puis réessaie dans quelques minutes.',
    });
    return;
  }

  const {
    message,
    mode,
    gradeCode,
    cycle,
    subjectName,
    chapterTitle,
    companionGender,
    studentFirstName,
    notUnderstood,
    requestedDifficulty,
  } = req.body || {};

  if (typeof message !== 'string' || message.trim().length < 2 || message.length > 1500) {
    res.status(400).json({ error: 'Ta question doit contenir entre 2 et 1500 caractères.' });
    return;
  }

  if (containsPromptInjection(message)) {
    res.status(400).json({
      error:
        'Reformule ta question sur le cours ou l’exercice scolaire afin que je puisse t’aider efficacement.',
    });
    return;
  }

  const safetyIssue = detectMinorSafetyIssue(message);
  if (safetyIssue) {
    res.status(400).json({ error: safetyIssue });
    return;
  }

  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    if (user.role !== 'student') {
      res.status(403).json({ error: 'Le tuteur IA est réservé aux comptes élèves autorisés.' });
      return;
    }
    if (!(await canStudentUseAiTutor(user.id))) {
      res.status(403).json({ error: 'L’accès au tuteur IA nécessite un rattachement familial et les autorisations parentales explicites correspondantes.' });
      return;
    }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error:
        'Mode démonstratif : l’API SAVIA IA n’est pas encore connectée (clé GEMINI_API_KEY absente sur le serveur). Les cours, exercices et indices guidés restent accessibles.',
    });
    return;
  }

    const safeGender = companionGender === 'boy' ? 'boy' : 'girl';
    const normalizedMode = normalizeTutorMode(mode);
    const safeDifficulty =
      requestedDifficulty === 'debutant' ||
      requestedDifficulty === 'intermediaire' ||
      requestedDifficulty === 'avance'
        ? requestedDifficulty
        : undefined;

    const result = await runIntelligentTutor(ai, {
      userId: user?.id,
      message,
      mode: normalizedMode,
      gradeCode: typeof gradeCode === 'string' && gradeCode ? gradeCode : 'CP',
      cycle: typeof cycle === 'string' && cycle ? cycle : 'primaire',
      subjectName: typeof subjectName === 'string' && subjectName ? subjectName : 'Programme scolaire',
      chapterTitle: typeof chapterTitle === 'string' && chapterTitle ? chapterTitle : 'Accompagnement général',
      companionGender: safeGender,
      studentFirstName: typeof studentFirstName === 'string' ? studentFirstName : user?.displayName,
      notUnderstood: Boolean(notUnderstood),
      requestedDifficulty: safeDifficulty,
    });

    await logAiUsage({
      userId: user?.id ?? null,
      endpoint: 'tutor',
      modelName: 'gemini-4-hydrogen',
      inputLengthChars: message.length,
      outputLengthChars: JSON.stringify(result).length,
      cycle: cycle === 'college' || cycle === 'lycee' ? 'campus' : 'kids',
    });

    res.json(result);
  } catch (error: unknown) {
    console.error('SAVIA IA tutor error:', error);
    res.status(502).json({
      error:
        'SAVIA IA rencontre un ralentissement temporaire. Tu peux continuer tes exercices et fiches de révision sans interruption.',
    });
  }
});

// SAVIA IA — Générateur de Ressources IA (Texte / Image / PDF -> JSON structuré, sans conservation du fichier source)
app.post('/api/ai/generate-resource', async (req, res) => {
  const clientIp = req.ip || 'anonymous';
  const authInfo = await optionalUid(req);
  const rateKey = authInfo ? `gen:${authInfo.uid}` : `gen:${clientIp}`;

  if (!checkAiRateLimit(rateKey)) {
    res.status(429).json({ error: 'Quota temporaire de génération atteint. Réessaie dans quelques minutes.' });
    return;
  }

  const { gradeCode, subjectCode, resourceType, textContent, fileBase64, fileMimeType } = req.body || {};

  if (typeof gradeCode !== 'string' || !gradeCode || typeof subjectCode !== 'string' || !subjectCode) {
    res.status(400).json({ error: 'Veuillez sélectionner obligatoirement le niveau et la matière.' });
    return;
  }

  const allowedTypes = ['resume', 'fiche', 'quiz', 'flashcards', 'exercices', 'evaluation'];
  const safeType = allowedTypes.includes(resourceType) ? resourceType : 'fiche';

  const hasText = typeof textContent === 'string' && textContent.trim().length >= 10;
  const hasFile =
    typeof fileBase64 === 'string' &&
    fileBase64.length > 20 &&
    typeof fileMimeType === 'string' &&
    ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(fileMimeType);

  if (!hasText && !hasFile) {
    res.status(400).json({
      error: 'Importez un document (PDF, image de cours/notes) ou saisissez au moins 10 caractères de texte.',
    });
    return;
  }

  if (hasText && containsPromptInjection(textContent)) {
    res.status(400).json({ error: 'Contenu non conforme détecté dans le texte saisi.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Le générateur IA est momentanément indisponible. Vérifiez la configuration serveur.',
    });
    return;
  }

  const promptText = `Analyse ce support de cours pour un élève de niveau ${gradeCode} en ${subjectCode}.
Génère une ressource pédagogique de type "${safeType}" en français, rigoureuse et adaptée à l'âge.
Si le document est partiellement illisible, flou ou incomplet, signale-le explicitement dans "uncertaintyNotice".
Retourne un objet JSON strictement conforme au schéma demandé.`;

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  if (hasFile) {
    if (fileMimeType === 'application/pdf') {
      inputBlocks.push({ type: 'document', mime_type: 'application/pdf', data: fileBase64 });
    } else {
      inputBlocks.push({ type: 'image', mime_type: fileMimeType, data: fileBase64 });
    }
  }
  inputBlocks.push({
    type: 'text',
    text: `${promptText}\n${hasText ? `Contenu fourni :\n${textContent.slice(0, 6000)}` : ''}`,
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputBlocks,
      system_instruction:
        'Tu es un enseignant expert du système éducatif français. Produis des contenus pédagogiques exacts, bienveillants et adaptés au niveau demandé. Ne retiens aucune donnée personnelle.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            keyPoints: { type: 'array', items: { type: 'string' } },
            quizQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctAnswer', 'explanation'],
              },
            },
            flashcards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  front: { type: 'string' },
                  back: { type: 'string' },
                },
                required: ['front', 'back'],
              },
            },
            uncertaintyNotice: { type: 'string' },
          },
          required: ['title', 'summary', 'keyPoints', 'quizQuestions', 'flashcards', 'uncertaintyNotice'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;

    if (authInfo) {
      const user = await getOrCreateUserAccount(authInfo.uid, authInfo.email);
      await saveGeneratedResource(user.id, {
        gradeCode,
        subjectCode,
        resourceType: safeType,
        title: String(parsed.title || `Ressource ${subjectCode} (${gradeCode})`),
        contentJson: parsed,
        uncertaintyNotice: String(
          parsed.uncertaintyNotice ||
            'Contenu généré par IA à relire avec votre cours ou votre enseignant.',
        ),
      });
    }

    const loggedUserId = authInfo
      ? (await getOrCreateUserAccount(authInfo.uid, authInfo.email)).id
      : null;
    await logAiUsage({
      userId: loggedUserId,
      endpoint: 'resource_gen',
      modelName: 'gemini-4-hydrogen',
      inputLengthChars: hasText ? textContent.length : 1200,
      outputLengthChars: rawJson.length,
      cycle: ['6e', '5e', '4e', '3e', 'Seconde', 'Première', 'Terminale'].includes(gradeCode)
        ? 'campus'
        : 'kids',
    });

    res.json({
      resource: parsed,
      savedToAccount: Boolean(authInfo),
      privacyNotice: 'Le document importé a été traité en mémoire uniquement et n’a pas été conservé.',
    });
  } catch (error: unknown) {
    console.error('AI Resource Generator error:', error);
    res.status(502).json({
      error: 'Impossible d’analyser ce support pour le moment. Vérifiez sa lisibilité ou réessayez.',
    });
  }
});

// ==================== PHASE 5 : ESPACE PARENTS & ENSEIGNANTS (RBAC STRICT) ====================

async function requireRole(
  req: AuthRequest,
  res: express.Response,
  allowedRoles: string[],
  deniedMessage: string,
) {
  const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
  if (!allowedRoles.includes(user.role)) {
    res.status(403).json({ error: deniedMessage });
    return null;
  }
  return user;
}

app.get('/api/pro/parent/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'Accès réservé aux comptes Parents ou Administrateurs.',
    );
    if (!user) return;
    const childId = req.query.childId ? Number(req.query.childId) : undefined;
    const period =
      req.query.period === 'daily' || req.query.period === 'monthly' ? req.query.period : 'weekly';
    const logView = req.query.logView === '1';
    const data = await getParentProDashboard({
      parentUserId: user.id,
      actorRole: user.role,
      selectedChildId: Number.isInteger(childId) ? childId : undefined,
      period,
      logView,
    });
    res.json(data);
  } catch (error: unknown) {
    console.error('Parent Pro dashboard error:', error);
    res.status(500).json({ error: 'Impossible de charger le tableau de bord parents.' });
  }
});

app.post('/api/pro/parent/children', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'Accès réservé aux comptes Parents.',
    );
    if (!user) return;
    const { childName, gradeCode, schoolName, guardianRelation, weeklyGoalMinutes, studentLinkCode } =
      req.body || {};
    if (typeof childName !== 'string' || childName.trim().length < 2 || typeof gradeCode !== 'string') {
      res.status(400).json({ error: 'Prénom et niveau scolaire de l’enfant requis.' });
      return;
    }
    const created = await createParentChildPro(user.id, user.role, {
      childName,
      gradeCode,
      schoolName: typeof schoolName === 'string' ? schoolName : undefined,
      guardianRelation: typeof guardianRelation === 'string' ? guardianRelation : undefined,
      weeklyGoalMinutes: typeof weeklyGoalMinutes === 'number' ? weeklyGoalMinutes : undefined,
      studentLinkCode: typeof studentLinkCode === 'string' ? studentLinkCode : undefined,
    });
    const dashboard = await getParentProDashboard({
      parentUserId: user.id,
      actorRole: user.role,
      selectedChildId: created.id,
    });
    res.json({ created, dashboard });
  } catch (error: unknown) {
    console.error('Parent Pro add child error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer le dossier enfant.' });
  }
});

app.post('/api/pro/parent/children/:id/join-class', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'Accès réservé aux comptes Parents.',
    );
    if (!user) return;
    const childId = Number(req.params.id);
    const { inviteCode } = req.body || {};
    if (!Number.isInteger(childId) || typeof inviteCode !== 'string' || inviteCode.trim().length < 4) {
      res.status(400).json({ error: 'Enfant et code d’invitation de classe requis.' });
      return;
    }
    await enrollChildInClassByInviteCode(user.id, user.role, childId, inviteCode);
    const dashboard = await getParentProDashboard({
      parentUserId: user.id,
      actorRole: user.role,
      selectedChildId: childId,
    });
    res.json(dashboard);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de rejoindre cette classe.';
    res.status(400).json({ error: msg });
  }
});

app.patch('/api/pro/parent/consent', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'Accès réservé aux comptes Parents.',
    );
    if (!user) return;
    const { childId, scope, granted } = req.body || {};
    const validScopes = ['pedagogical_tracking', 'ai_tutor', 'teacher_sharing', 'data_processing'];
    if (!Number.isInteger(Number(childId)) || !validScopes.includes(scope) || typeof granted !== 'boolean') {
      res.status(400).json({ error: 'Paramètres de consentement invalides.' });
      return;
    }
    await updateParentConsentGranular(user.id, user.role, {
      childId: Number(childId),
      scope,
      granted,
    });
    const dashboard = await getParentProDashboard({
      parentUserId: user.id,
      actorRole: user.role,
      selectedChildId: Number(childId),
    });
    res.json(dashboard);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de modifier le consentement.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/pro/parent/export-log', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'admin'],
      'Accès réservé aux comptes Parents.',
    );
    if (!user) return;
    const { childId, childName, format } = req.body || {};
    await recordSensitiveAccessLog({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: 'EXPORT_REPORT',
      resourceType: 'parent_children',
      resourceId: String(childId || 'family'),
      targetLabel: typeof childName === 'string' ? childName : 'Dossier familial',
      details: `Export du rapport pédagogique (${typeof format === 'string' ? format : 'CSV'}).`,
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Journalisation impossible.' });
  }
});

app.post('/api/pro/student/link-family', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['student'],
      'Le rattachement familial est réservé aux comptes Élèves.',
    );
    if (!user) return;
    const { familyLinkCode } = req.body || {};
    if (typeof familyLinkCode !== 'string' || familyLinkCode.trim().length < 4) {
      res.status(400).json({ error: 'Code famille invalide.' });
      return;
    }
    const child = await linkStudentAccountToChildByFamilyCode(user.id, familyLinkCode);
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ linkedChildName: child.childName, bundle });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de lier ce code famille.';
    res.status(400).json({ error: msg });
  }
});

app.get('/api/pro/teacher/analytics', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants ou Administrateurs.',
    );
    if (!user) return;
    const classId = req.query.classId ? Number(req.query.classId) : undefined;
    const enrollmentId = req.query.enrollmentId ? Number(req.query.enrollmentId) : undefined;
    const data = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: Number.isInteger(classId) ? classId : undefined,
      selectedEnrollmentId: Number.isInteger(enrollmentId) ? enrollmentId : undefined,
    });
    res.json(data);
  } catch (error: unknown) {
    console.error('Teacher analytics error:', error);
    res.status(500).json({ error: 'Impossible de charger les analyses de classe.' });
  }
});

app.post('/api/pro/teacher/classes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants.',
    );
    if (!user) return;
    const { name, gradeCode } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || typeof gradeCode !== 'string') {
      res.status(400).json({ error: 'Nom de classe et niveau requis.' });
      return;
    }
    const created = await createTeacherClass(user.id, { name, gradeCode });
    const analytics = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: created.id,
    });
    res.json({ created, analytics });
  } catch (error: unknown) {
    console.error('Teacher Pro create class error:', error);
    res.status(500).json({ error: 'Impossible de créer la classe.' });
  }
});

app.post('/api/pro/teacher/enrollments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants.',
    );
    if (!user) return;
    const { classId, studentName, familyLinkCode } = req.body || {};
    if (!Number.isInteger(Number(classId)) || typeof studentName !== 'string' || studentName.trim().length < 2) {
      res.status(400).json({ error: 'Classe et prénom/nom de l’élève requis.' });
      return;
    }
    await enrollStudentInTeacherClass(user.id, user.role, {
      classId: Number(classId),
      studentName,
      familyLinkCode: typeof familyLinkCode === 'string' ? familyLinkCode : undefined,
    });
    const analytics = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: Number(classId),
    });
    res.json(analytics);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible d’inscrire cet élève.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/pro/teacher/assignments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants.',
    );
    if (!user) return;
    const {
      classId,
      chapterSlug,
      subjectCode,
      assignmentType,
      competencies,
      maxScore,
      title,
      dueDate,
      instructions,
    } = req.body || {};

    if (
      !Number.isInteger(Number(classId)) ||
      typeof title !== 'string' ||
      title.trim().length < 3 ||
      typeof dueDate !== 'string'
    ) {
      res.status(400).json({ error: 'Classe, titre et date limite requis.' });
      return;
    }
    const safeType = ['exercice', 'evaluation', 'devoir'].includes(assignmentType)
      ? assignmentType
      : 'devoir';

    await createDetailedTeacherAssignment(user.id, user.role, {
      classId: Number(classId),
      chapterSlug: typeof chapterSlug === 'string' && chapterSlug ? chapterSlug : 'cp-fr-p1-sons-voyelles',
      subjectCode: typeof subjectCode === 'string' && subjectCode ? subjectCode : 'francais',
      assignmentType: safeType,
      competencies: Array.isArray(competencies) ? competencies : [],
      maxScore: typeof maxScore === 'number' ? maxScore : 100,
      title,
      dueDate,
      instructions: typeof instructions === 'string' ? instructions : '',
    });

    const analytics = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: Number(classId),
    });
    res.json(analytics);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de créer le devoir.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/pro/teacher/submissions/grade', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants.',
    );
    if (!user) return;
    const { submissionId, classId, scorePercent, weakCompetencies, teacherComment } = req.body || {};
    if (!Number.isInteger(Number(submissionId)) || typeof scorePercent !== 'number') {
      res.status(400).json({ error: 'Copie et note sur 100 requises.' });
      return;
    }
    await gradeTeacherSubmission(user.id, user.role, {
      submissionId: Number(submissionId),
      scorePercent,
      weakCompetencies: Array.isArray(weakCompetencies) ? weakCompetencies : [],
      teacherComment: typeof teacherComment === 'string' ? teacherComment : '',
    });
    const analytics = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: Number.isInteger(Number(classId)) ? Number(classId) : undefined,
    });
    res.json(analytics);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible d’enregistrer le résultat.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/pro/teacher/learning-paths', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['teacher', 'admin'],
      'Accès réservé aux comptes Enseignants.',
    );
    if (!user) return;
    const { classId, enrollmentId, title, objective, subjectCode, competencies, lessons, dueDate } =
      req.body || {};
    if (!Number.isInteger(Number(classId)) || typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Classe et titre du parcours requis.' });
      return;
    }
    await createPersonalizedLearningPath(user.id, user.role, {
      classId: Number(classId),
      enrollmentId: enrollmentId ? Number(enrollmentId) : null,
      title,
      objective: typeof objective === 'string' ? objective : '',
      subjectCode: typeof subjectCode === 'string' ? subjectCode : 'francais',
      competencies: Array.isArray(competencies) ? competencies : [],
      lessons: Array.isArray(lessons) ? lessons : [],
      dueDate: typeof dueDate === 'string' ? dueDate : '',
    });
    const analytics = await getTeacherClassAnalytics({
      teacherUserId: user.id,
      actorRole: user.role,
      selectedClassId: Number(classId),
    });
    res.json(analytics);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de créer le parcours.';
    res.status(400).json({ error: msg });
  }
});

app.get('/api/pro/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'teacher', 'admin'],
      'Messagerie réservée aux parents et enseignants.',
    );
    if (!user) return;
    const threads = await getSecureMessagingThreads(user.id, user.role);
    res.json({ threads });
  } catch (error: unknown) {
    console.error('Secure messaging fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger la messagerie sécurisée.' });
  }
});

app.post('/api/pro/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await requireRole(
      req,
      res,
      ['parent', 'teacher', 'admin'],
      'Messagerie réservée aux parents et enseignants.',
    );
    if (!user) return;
    const { classId, parentUserId, teacherUserId, studentLabel, subject, body } = req.body || {};
    if (
      !Number.isInteger(Number(classId)) ||
      !Number.isInteger(Number(parentUserId)) ||
      !Number.isInteger(Number(teacherUserId)) ||
      typeof subject !== 'string' ||
      typeof body !== 'string' ||
      body.trim().length < 2
    ) {
      res.status(400).json({ error: 'Destinataire, objet et message requis.' });
      return;
    }

    const senderRole: 'parent' | 'teacher' =
      user.role === 'teacher' || (user.role === 'admin' && user.id === Number(teacherUserId))
        ? 'teacher'
        : 'parent';

    await sendSecureParentTeacherMessage({
      senderUserId: user.id,
      senderRole,
      senderName: user.displayName,
      classId: Number(classId),
      parentUserId: Number(parentUserId),
      teacherUserId: Number(teacherUserId),
      studentLabel: typeof studentLabel === 'string' && studentLabel ? studentLabel : 'Élève',
      subject,
      body,
    });

    const threads = await getSecureMessagingThreads(user.id, user.role);
    res.json({ threads });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible d’envoyer ce message.';
    res.status(403).json({ error: msg });
  }
});

// ==================== PHASE 6 : SAVIA CAMPUS (COLLÈGE & LYCÉE) ====================

app.get('/api/campus/state', async (req, res) => {
  try {
    const gradeCode = typeof req.query.gradeCode === 'string' ? req.query.gradeCode : undefined;
    const authInfo = await optionalUid(req);
    if (!authInfo) {
      const publicState = await getCampusUserState(null, gradeCode);
      res.json(publicState);
      return;
    }
    const user = await getOrCreateUserAccount(authInfo.uid, authInfo.email);
    const state = await getCampusUserState(user.id, gradeCode);
    res.json(state);
  } catch (error: unknown) {
    console.error('Campus state error:', error);
    res.status(500).json({ error: 'Impossible de charger SAVIA Campus.' });
  }
});

app.put('/api/campus/preferences', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const b = req.body || {};
    const state = await saveCampusPreferences(user.id, {
      activeGradeCode: typeof b.activeGradeCode === 'string' ? b.activeGradeCode : undefined,
      pinnedSubjects: Array.isArray(b.pinnedSubjects) ? b.pinnedSubjects : undefined,
      selectedSpecialties: Array.isArray(b.selectedSpecialties) ? b.selectedSpecialties : undefined,
      dashboardWidgets: Array.isArray(b.dashboardWidgets) ? b.dashboardWidgets : undefined,
      targetExam: b.targetExam,
      targetScoreOutOf20:
        typeof b.targetScoreOutOf20 === 'number' ? b.targetScoreOutOf20 : undefined,
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ state, bundle });
  } catch (error: unknown) {
    console.error('Campus preferences update error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer vos préférences Campus.' });
  }
});

app.post('/api/campus/exams/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const b = req.body || {};
    if (
      !['DNB', 'EAF', 'BAC'].includes(b.examType) ||
      typeof b.subjectCode !== 'string' ||
      typeof b.subjectTitle !== 'string' ||
      typeof b.scorePercent !== 'number'
    ) {
      res.status(400).json({ error: 'Paramètres de simulation d’examen invalides.' });
      return;
    }
    const result = await recordCampusExamAttempt(user.id, {
      examType: b.examType,
      gradeCode: typeof b.gradeCode === 'string' ? b.gradeCode : '3e',
      subjectCode: b.subjectCode,
      subjectTitle: b.subjectTitle,
      paperSourceType: b.paperSourceType || 'savia_original',
      scorePercent: b.scorePercent,
      durationSeconds: Number(b.durationSeconds) || 60,
      totalQuestions: Number(b.totalQuestions) || 1,
      correctCount: Number(b.correctCount) || 0,
      answersSummary: typeof b.answersSummary === 'object' && b.answersSummary ? b.answersSummary : {},
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('Campus exam attempt error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer votre résultat d’examen.' });
  }
});

app.post('/api/campus/exams/generate-ai', async (req, res) => {
  const clientIp = req.ip || 'anonymous';
  const authInfo = await optionalUid(req);
  const rateKey = authInfo ? `campus-ex:${authInfo.uid}` : `campus-ex:${clientIp}`;

  if (!checkAiRateLimit(rateKey)) {
    res.status(429).json({ error: 'Limite temporaire de génération atteinte. Réessayez dans quelques minutes.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'La génération IA d’examens blancs est indisponible (clé GEMINI_API_KEY non configurée). Les annales de référence et sujets SAVIA restent disponibles.',
    });
    return;
  }

  const { gradeCode, examType, subjectCode, theme } = req.body || {};
  if (typeof gradeCode !== 'string' || typeof subjectCode !== 'string') {
    res.status(400).json({ error: 'Niveau et matière requis.' });
    return;
  }
  const safeExam = ['DNB', 'EAF', 'BAC'].includes(examType) ? examType : 'BAC';
  if (typeof theme === 'string' && containsPromptInjection(theme)) {
    res.status(400).json({ error: 'Thème invalide.' });
    return;
  }

  try {
    const paper = await generateCampusAiExamMock(ai, {
      gradeCode,
      examType: safeExam,
      subjectCode,
      theme: typeof theme === 'string' ? theme.slice(0, 120) : undefined,
    });
    const loggedUserId = authInfo
      ? (await getOrCreateUserAccount(authInfo.uid, authInfo.email)).id
      : null;
    await logAiUsage({
      userId: loggedUserId,
      endpoint: 'campus_exam_ai',
      modelName: 'gemini-4-hydrogen',
      inputLengthChars: 400 + String(theme || '').length,
      outputLengthChars: JSON.stringify(paper).length,
      cycle: 'campus',
    });
    res.json({ paper });
  } catch (error: unknown) {
    console.error('Campus AI exam generation error:', error);
    res.status(502).json({ error: 'Impossible de générer ce sujet blanc IA pour le moment.' });
  }
});

app.put('/api/campus/orientation', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const b = req.body || {};
    const state = await saveCampusOrientationProfile(user.id, {
      gradeCode: typeof b.gradeCode === 'string' ? b.gradeCode : undefined,
      answers: typeof b.answers === 'object' && b.answers ? b.answers : undefined,
      savedCareers: Array.isArray(b.savedCareers) ? b.savedCareers : undefined,
      checklistDoneIds: Array.isArray(b.checklistDoneIds) ? b.checklistDoneIds : undefined,
    });
    res.json(state);
  } catch (error: unknown) {
    console.error('Campus orientation update error:', error);
    res.status(500).json({ error: 'Impossible de sauvegarder votre exploration d’orientation.' });
  }
});

app.post('/api/campus/ai-coach', async (req, res) => {
  const clientIp = req.ip || 'anonymous';
  const authInfo = await optionalUid(req);
  const rateKey = authInfo ? `campus-ai:${authInfo.uid}` : `campus-ai:${clientIp}`;

  if (!checkAiRateLimit(rateKey)) {
    res.status(429).json({
      error: 'Limite de requêtes atteinte. Faites une pause ou consultez vos fiches de révision.',
    });
    return;
  }

  const { gradeCode, subjectName, mode, message, studentDraft } = req.body || {};
  if (typeof message !== 'string' || message.trim().length < 2 || message.length > 2000) {
    res.status(400).json({ error: 'Votre question doit contenir entre 2 et 2000 caractères.' });
    return;
  }

  if (containsPromptInjection(message) || (typeof studentDraft === 'string' && containsPromptInjection(studentDraft))) {
    res.status(400).json({ error: 'Reformulez votre demande pédagogique sur la matière étudiée.' });
    return;
  }

  const safetyIssue = detectMinorSafetyIssue(message);
  if (safetyIssue) {
    res.status(400).json({ error: safetyIssue });
    return;
  }

  const allowedModes = [
    'explication',
    'methodologie',
    'resolution',
    'examens',
    'redaction',
    'synthese',
    'entrainement',
  ] as const;
  const safeMode = allowedModes.includes(mode) ? mode : 'explication';

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'SAVIA IA Campus nécessite la configuration de GEMINI_API_KEY sur le serveur. Vos cours, annales et fiches de méthode restent entièrement accessibles.',
    });
    return;
  }

  try {
    const user = authInfo ? await getOrCreateUserAccount(authInfo.uid, authInfo.email) : null;
    const result = await runCampusAiCoach(ai, {
      userId: user?.id ?? null,
      gradeCode: typeof gradeCode === 'string' ? gradeCode : '4e',
      subjectName: typeof subjectName === 'string' ? subjectName : 'Méthodologie générale',
      mode: safeMode,
      message,
      studentDraft: typeof studentDraft === 'string' ? studentDraft : undefined,
      studentFirstName: user?.displayName?.split(' ')[0],
    });
    await logAiUsage({
      userId: user?.id ?? null,
      endpoint: 'campus_ai',
      modelName: 'gemini-4-hydrogen',
      inputLengthChars: message.length + String(studentDraft || '').length,
      outputLengthChars: JSON.stringify(result).length,
      cycle: 'campus',
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('Campus AI Coach error:', error);
    res.status(502).json({ error: 'SAVIA IA Campus est momentanément ralenti. Réessayez dans un instant.' });
  }
});

// ==================== PHASE 7 : COMMERCIAL, PAIEMENTS MODULAIRES, ADMIN, EXPORT & BLOG ====================

// Public commercial catalog (3 plans configured from Admin)
app.get('/api/commercial/plans', async (_req, res) => {
  try {
    const plans = await listCommercialPlans(false);
    res.json({ plans });
  } catch (error: unknown) {
    console.error('Commercial plans fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger les offres commerciales.' });
  }
});

// Public payment provider readiness statuses (no secret values exposed)
app.get('/api/commercial/providers', (_req, res) => {
  res.json({ providers: listPaymentProviderStatuses() });
});

// Public educational blog posts
app.get('/api/blog', async (req, res) => {
  try {
    const locale = typeof req.query.locale === 'string' ? req.query.locale : undefined;
    const posts = await listBlogPosts(locale);
    res.json({ posts });
  } catch (error: unknown) {
    console.error('Blog fetch error:', error);
    res.status(500).json({ error: 'Impossible de charger le blog.' });
  }
});

// Authenticated user billing overview (subscription, invoices, payments, notifications, AI usage)
app.get('/api/billing/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const billing = await getUserBillingOverview(user.id);
    res.json(billing);
  } catch (error: unknown) {
    console.error('Billing overview error:', error);
    res.status(500).json({ error: 'Impossible de charger votre facturation.' });
  }
});

// Authenticated checkout intent (NEVER stores card data, NEVER simulates successful payment)
app.post('/api/billing/checkout', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const { planCode, billingCycle, currency, providerCode, startTrial } = req.body || {};
    if (
      typeof planCode !== 'string' ||
      !['monthly', 'annual'].includes(billingCycle) ||
      !['TND', 'EUR'].includes(currency)
    ) {
      res.status(400).json({ error: 'Paramètres d’abonnement invalides.' });
      return;
    }
    const safeProvider = [
      'none',
      'stripe',
      'konnect',
      'paymee',
      'flouci',
      'clicktopay',
    ].includes(providerCode)
      ? providerCode
      : 'konnect';

    const result = await createSubscriptionCheckoutIntent(user.id, user.email, {
      planCode,
      billingCycle,
      currency,
      providerCode: safeProvider,
      startTrial: Boolean(startTrial),
    });
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ ...result, bundle });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible d’enregistrer cette demande.';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/billing/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const immediate = Boolean(req.body?.immediate);
    const billing = await cancelUserSubscription(user.id, immediate);
    const bundle = await getFullAccountBundle(req.user!.uid);
    res.json({ billing, bundle });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible d’annuler l’abonnement.';
    res.status(400).json({ error: msg });
  }
});

app.patch('/api/billing/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId)) {
      res.status(400).json({ error: 'Identifiant de notification invalide.' });
      return;
    }
    const billing = await markNotificationRead(user.id, notificationId);
    res.json({ billing });
  } catch {
    res.status(500).json({ error: 'Impossible de mettre à jour la notification.' });
  }
});

// RGPD / Tunisian Law 2004-63 portable data export
app.get('/api/account/export', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
    const exportBundle = await exportUserDataBundle(user.id);
    res.setHeader('Content-Disposition', 'attachment; filename="savia-mes-donnees.json"');
    res.json(exportBundle);
  } catch (error: unknown) {
    console.error('Data export error:', error);
    res.status(500).json({ error: 'Impossible d’exporter vos données.' });
  }
});

// Strict Admin Commercial Back-Office endpoints
app.get('/api/admin/commercial/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(
      req,
      res,
      ['admin'],
      'Accès strictement réservé aux administrateurs SAVIA.',
    );
    if (!adminUser) return;
    const overview = await getAdminCommercialOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Admin commercial overview error:', error);
    res.status(500).json({ error: 'Impossible de charger les indicateurs commerciaux.' });
  }
});

app.put('/api/admin/commercial/plans/:code', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(
      req,
      res,
      ['admin'],
      'Accès strictement réservé aux administrateurs SAVIA.',
    );
    if (!adminUser) return;
    const code = String(req.params.code || '');
    const b = req.body || {};
    await upsertCommercialPlanAdmin(adminUser.id, {
      code,
      nameFr: typeof b.nameFr === 'string' ? b.nameFr : undefined,
      taglineFr: typeof b.taglineFr === 'string' ? b.taglineFr : undefined,
      descriptionFr: typeof b.descriptionFr === 'string' ? b.descriptionFr : undefined,
      priceMonthlyTnd: Number(b.priceMonthlyTnd ?? 0),
      priceAnnualTnd: Number(b.priceAnnualTnd ?? 0),
      priceMonthlyEur: Number(b.priceMonthlyEur ?? 0),
      priceAnnualEur: Number(b.priceAnnualEur ?? 0),
      trialDays: Number(b.trialDays ?? 0),
      maxChildren: Number(b.maxChildren ?? 1),
      aiDailyQuota: Number(b.aiDailyQuota ?? 5),
      aiMonthlyTokenBudget: Number(b.aiMonthlyTokenBudget ?? 20000),
      featuresJson: Array.isArray(b.featuresJson) ? b.featuresJson : undefined,
      accessRulesJson: b.accessRulesJson,
      active: typeof b.active === 'boolean' ? b.active : undefined,
    });
    const overview = await getAdminCommercialOverview();
    res.json(overview);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de mettre à jour cette offre.';
    res.status(400).json({ error: msg });
  }
});

app.get('/api/admin/users', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(
      req,
      res,
      ['admin'],
      'Accès strictement réservé aux administrateurs SAVIA.',
    );
    if (!adminUser) return;
    const rows = await listUsersAdmin();
    res.json({ users: rows });
  } catch (error: unknown) {
    console.error('Admin users list error:', error);
    res.status(500).json({ error: 'Impossible de charger la liste des utilisateurs.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(
      req,
      res,
      ['admin'],
      'Accès strictement réservé aux administrateurs SAVIA.',
    );
    if (!adminUser) return;
    const targetUserId = Number(req.params.id);
    const { role } = req.body || {};
    if (
      !Number.isInteger(targetUserId) ||
      !['student', 'parent', 'teacher', 'content_manager', 'admin'].includes(role)
    ) {
      res.status(400).json({ error: 'Utilisateur ou rôle invalide.' });
      return;
    }
    const rows = await updateUserRoleAdmin(adminUser.id, targetUserId, role);
    res.json({ users: rows });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Impossible de modifier ce rôle.';
    res.status(400).json({ error: msg });
  }
});

app.get('/api/admin/monitoring', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(
      req,
      res,
      ['admin'],
      'Accès strictement réservé aux administrateurs SAVIA.',
    );
    if (!adminUser) return;
    const snapshot = await getSystemMonitoringSnapshot(Boolean(getGeminiClient()));
    res.json(snapshot);
  } catch (error: unknown) {
    console.error('Monitoring error:', error);
    res.status(500).json({ error: 'Impossible de lire l’état système.' });
  }
});

// SAVIA Command Center: admin-only mission records and bounded Gemini execution.
app.get('/api/admin/command-center', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const events = await listCommandCenterEvents(100);
    res.json({ events, aiConfigured: Boolean(getGeminiClient()) });
  } catch (error: unknown) {
    console.error('Command Center read error:', error);
    res.status(500).json({ error: 'Impossible de charger le Command Center.' });
  }
});

app.post('/api/admin/command-center/missions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const { title, description, agentId, team, priority, gradeCode, subjectCode } = req.body || {};
    if (typeof title !== 'string' || title.trim().length < 4 || title.length > 160 || typeof description !== 'string' || description.length > 2000 || typeof agentId !== 'string' || !COMMAND_CENTER_AGENTS[agentId] || !['BUILD', 'INTELLIGENCE'].includes(team) || (agentId !== 'commander' && COMMAND_CENTER_AGENTS[agentId].team !== team) || (gradeCode !== undefined && (typeof gradeCode !== 'string' || !['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1re', 'Terminale'].includes(gradeCode))) || (subjectCode !== undefined && (typeof subjectCode !== 'string' || !/^[a-z0-9_-]{1,40}$/.test(subjectCode)))) {
      res.status(400).json({ error: 'Données de mission invalides.' }); return;
    }
    if (containsPromptInjection(title + '\\n' + description)) { res.status(400).json({ error: 'La mission contient des instructions non autorisées.' }); return; }
    if (detectMinorSafetyIssue(title + ' ' + description)) { res.status(400).json({ error: 'Ne saisis aucune donnée personnelle, coordonnée ou information privée d’élève dans une mission du Command Center.' }); return; }
    const id = 'mission-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const event = await recordCommandCenterEvent({ actorUserId: adminUser.id, action: 'mission.created', targetId: id, details: { title: title.trim(), description: description.trim(), agentId, team, gradeCode: typeof gradeCode === 'string' ? gradeCode : 'CP', subjectCode: typeof subjectCode === 'string' ? subjectCode : 'all', priority: ['low', 'normal', 'high'].includes(priority) ? priority : 'normal', status: 'draft', executionEnabled: false } });
    res.status(201).json({ mission: event });
  } catch (error: unknown) {
    console.error('Command Center mission error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la mission.' });
  }
});

// Durable background execution: the API only enqueues; the separate worker performs Gemini calls.
app.post('/api/admin/command-center/missions/:id/queue', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;

    const events = await listCommandCenterEvents(200);
    const created = events.find((event) => event.targetId === req.params.id && event.action === 'mission.created');
    if (!created) { res.status(404).json({ error: 'Mission introuvable.' }); return; }

    const details = JSON.parse(created.details) as {
      title?: unknown; description?: unknown; agentId?: unknown; team?: unknown;
      gradeCode?: unknown; subjectCode?: unknown; executionEnabled?: unknown;
    };
    const profile = typeof details.agentId === 'string' ? COMMAND_CENTER_AGENTS[details.agentId] : undefined;
    if (
      details.executionEnabled !== false ||
      !profile ||
      !['BUILD', 'INTELLIGENCE'].includes(String(details.team)) ||
      (profile.id !== 'commander' && profile.team !== details.team) ||
      typeof details.title !== 'string' ||
      typeof details.description !== 'string' ||
      details.description.length > 2000
    ) {
      res.status(400).json({ error: 'Configuration de mission non autorisée.' });
      return;
    }
    if (containsPromptInjection(details.title + '\\n' + details.description)) {
      res.status(400).json({ error: 'La mission contient des instructions non autorisées.' });
      return;
    }
    if (detectMinorSafetyIssue(details.title + ' ' + details.description)) {
      res.status(400).json({ error: 'Ne saisis aucune donnée personnelle ou information privée d’élève dans une mission.' });
      return;
    }

    const existingJob = await getCommandCenterJobByMission(req.params.id);
    if (existingJob) {
      const queuedEventExists = events.some((event) => event.targetId === req.params.id && event.action === 'mission.queued');
      if (!queuedEventExists) {
        await recordCommandCenterEvent({
          actorUserId: adminUser.id,
          action: 'mission.queued',
          targetId: req.params.id,
          details: { jobId: existingJob.id, workerExecution: true, status: existingJob.status, reconciled: true },
        });
      }
      res.status(200).json({ job: existingJob, created: false, workerExecution: true });
      return;
    }

    const alreadyStarted = events.some((event) =>
      event.targetId === req.params.id &&
      ['mission.started', 'mission.completed', 'mission.failed'].includes(event.action),
    );
    if (alreadyStarted) {
      res.status(409).json({ error: 'Cette mission a déjà été exécutée en mode synchrone.' });
      return;
    }

    const gradeCode = typeof details.gradeCode === 'string' ? details.gradeCode : 'CP';
    const subjectCode = typeof details.subjectCode === 'string' ? details.subjectCode : 'all';
    const queued = await enqueueCommandCenterJob({
      missionId: req.params.id,
      idempotencyKey: `command-center:${req.params.id}:v1`,
      requestedByUserId: adminUser.id,
      team: details.team as 'BUILD' | 'INTELLIGENCE',
      agentId: profile.id,
      title: details.title.trim(),
      description: details.description.trim(),
      gradeCode,
      subjectCode,
    });

    if (queued.created) {
      await recordCommandCenterEvent({
        actorUserId: adminUser.id,
        action: 'mission.queued',
        targetId: req.params.id,
        details: { jobId: queued.job.id, workerExecution: true, status: queued.job.status },
      });
    }

    res.status(queued.created ? 202 : 200).json({
      job: queued.job,
      created: queued.created,
      workerExecution: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('queue capacity')) {
      res.status(429).json({ error: 'La file des agents a atteint sa capacité autorisée. Réessaie après la fin de certaines missions.' });
      return;
    }
    console.error('Command Center enqueue error:', error);
    res.status(500).json({ error: 'Impossible de placer la mission dans la file durable.' });
  }
});

app.get('/api/admin/command-center/worker-status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const status = await getCommandCenterWorkerStatus(90);
    res.json(status);
  } catch (error: unknown) {
    console.error('Command Center worker status error:', error);
    res.status(503).json({ online: false, activeCount: 0, workers: [], error: 'État du worker indisponible.' });
  }
});

app.get('/api/admin/command-center/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const job = await getCommandCenterJob(req.params.id);
    if (!job) { res.status(404).json({ error: 'Tâche introuvable.' }); return; }
    res.json({ job });
  } catch (error: unknown) {
    console.error('Command Center job read error:', error);
    res.status(500).json({ error: 'Impossible de lire l’état de la tâche.' });
  }
});

app.post('/api/admin/command-center/jobs/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const job = await getCommandCenterJob(req.params.id);
    if (!job) { res.status(404).json({ error: 'Tâche introuvable.' }); return; }
    const cancelled = await cancelCommandCenterJob(req.params.id);
    if (!cancelled) { res.status(409).json({ error: 'La tâche est déjà terminée ou annulée.' }); return; }
    await recordCommandCenterEvent({
      actorUserId: adminUser.id,
      action: 'mission.cancelled',
      targetId: job.missionId,
      details: { jobId: job.id, agentId: job.agentId, executionMode: 'durable-worker' },
    });
    res.json({ cancelled: true });
  } catch (error: unknown) {
    console.error('Command Center job cancellation error:', error);
    res.status(500).json({ error: 'Impossible d’annuler la tâche.' });
  }
});

// Execute a bounded, text-only L1/L2 agent task. No external tools or student records are available.
app.post('/api/admin/command-center/missions/:id/run', requireAuth, async (req: AuthRequest, res) => {
  const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
  if (!adminUser) return;
  if (!checkAiRateLimit(req.user!.uid)) { res.status(429).json({ error: 'Limite temporaire de missions IA atteinte. Réessaie plus tard.' }); return; }
  const ai = getGeminiClient();
  if (!ai) { res.status(503).json({ error: 'Le moteur IA SAVIA n’est pas configuré sur cet environnement.' }); return; }
  try {
    const events = await listCommandCenterEvents(200);
    const created = events.find((event) => event.targetId === req.params.id && event.action === 'mission.created');
    if (!created) { res.status(404).json({ error: 'Mission introuvable.' }); return; }
    const details = JSON.parse(created.details) as { title?: unknown; description?: unknown; agentId?: unknown; team?: unknown; gradeCode?: unknown; subjectCode?: unknown; executionEnabled?: unknown };
    if (details.executionEnabled !== false) { res.status(400).json({ error: 'Configuration de mission non autorisée.' }); return; }
    const profile = typeof details.agentId === 'string' ? COMMAND_CENTER_AGENTS[details.agentId] : undefined;
    if (!profile || !['BUILD', 'INTELLIGENCE'].includes(String(details.team)) || (profile.id !== 'commander' && profile.team !== details.team)) { res.status(400).json({ error: 'Agent ou équipe non autorisé.' }); return; }
    if (typeof details.title !== 'string' || typeof details.description !== 'string' || details.description.length > 2000) { res.status(400).json({ error: 'Contenu de mission invalide.' }); return; }
    if (containsPromptInjection(details.title + '\\n' + details.description)) { res.status(400).json({ error: 'La mission contient des instructions non autorisées.' }); return; }
    if (detectMinorSafetyIssue(details.title + ' ' + details.description)) { res.status(400).json({ error: 'Ne saisis aucune donnée personnelle, coordonnée ou information privée d’élève dans une mission du Command Center.' }); return; }
    const claim = await claimCommandCenterMission({
      targetId: req.params.id,
      actorUserId: adminUser.id,
      agentId: profile.id,
    });
    if (claim.status === 'not_found') {
      res.status(404).json({ error: 'Mission introuvable.' });
      return;
    }
    if (claim.status === 'already_started') {
      res.status(409).json({ error: 'Cette mission a déjà été lancée ou clôturée.' });
      return;
    }
    try {
      let curriculumContext = '';
      const missionGrade = typeof details.gradeCode === 'string' ? details.gradeCode : 'CP';
      const missionSubject = typeof details.subjectCode === 'string' ? details.subjectCode : 'all';
      if (profile.team === 'INTELLIGENCE') {
        const catalog = await getPublishedCurriculumContext(missionGrade, missionSubject);
        curriculumContext = JSON.stringify(catalog).slice(0, 10000);
      }
      const missionInput = { title: details.title, description: details.description, gradeCode: missionGrade, subjectCode: missionSubject, curriculumContext };
      const result = profile.id === 'commander'
        ? await runCommandCenterTeam(ai, details.team as 'BUILD' | 'INTELLIGENCE', missionInput)
        : await runCommandCenterAgent(ai, profile, missionInput);
      await logAiUsage({ userId: adminUser.id, endpoint: 'command_center', modelName: 'gemini-4-hydrogen', inputLengthChars: result.usage?.inputChars ?? details.title.length + details.description.length, outputLengthChars: result.usage?.outputChars ?? result.summary.length + result.deliverable.length + result.assumptions.join(' ').length + result.risks.join(' ').length + result.nextActions.join(' ').length });
      if (detectMinorSafetyIssue([result.summary, result.deliverable, ...result.assumptions, ...result.risks, ...result.nextActions].join(' '))) throw new Error('Agent output failed the minor-safety data check.');
      const event = await recordCommandCenterEvent({ actorUserId: adminUser.id, action: 'mission.completed', targetId: req.params.id, details: { agentId: profile.id, result, executionMode: 'text-only', toolsEnabled: false } });
      res.json({ result, event, executionMode: 'text-only' });
    } catch (error: unknown) {
      await recordCommandCenterEvent({ actorUserId: adminUser.id, action: 'mission.failed', targetId: req.params.id, details: { agentId: profile.id, error: 'Agent execution failed.' } });
      console.error('Command Center agent execution error:', error);
      res.status(502).json({ error: 'L’agent n’a pas pu terminer la mission. Le journal a été mis à jour.' });
    }
  } catch (error: unknown) {
    console.error('Command Center mission run error:', error);
    res.status(500).json({ error: 'Impossible de lancer la mission.' });
  }
});
app.post('/api/admin/command-center/approvals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const { title, description, actionType, targetRef } = req.body || {};
    const allowed = ['code_merge', 'database_migration', 'content_publish', 'production_deploy', 'security_change'];
    if (typeof title !== 'string' || title.trim().length < 4 || title.length > 160 || typeof description !== 'string' || description.length > 2000 || !allowed.includes(actionType) || typeof targetRef !== 'string' || targetRef.length > 200) {
      res.status(400).json({ error: 'Demande de validation invalide.' }); return;
    }
    const id = 'approval-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const event = await recordCommandCenterEvent({ actorUserId: adminUser.id, action: 'approval.requested', targetId: id, details: { title: title.trim(), description: description.trim(), actionType, targetRef, status: 'pending' } });
    res.status(201).json({ approval: event });
  } catch (error: unknown) {
    console.error('Command Center approval request error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la demande de validation.' });
  }
});

app.post('/api/admin/command-center/approvals/:id/decision', requireAuth, async (req: AuthRequest, res) => {
  try {
    const adminUser = await requireRole(req, res, ['admin'], 'Accès strictement réservé aux administrateurs SAVIA.');
    if (!adminUser) return;
    const { decision, comment } = req.body || {};
    if (!['approved', 'rejected'].includes(decision) || (comment !== undefined && (typeof comment !== 'string' || comment.length > 1000))) {
      res.status(400).json({ error: 'Décision invalide.' });
      return;
    }
    const result = await decideCommandCenterApproval({
      targetId: req.params.id,
      actorUserId: adminUser.id,
      decision,
      comment: typeof comment === 'string' ? comment.trim() : '',
    });
    if (result.status === 'not_found') { res.status(404).json({ error: 'Demande de validation introuvable.' }); return; }
    if (result.status === 'requester_cannot_decide') { res.status(403).json({ error: 'Une autre personne administratrice doit valider cette demande.' }); return; }
    if (result.status === 'already_decided') { res.status(409).json({ error: 'Cette demande a déjà fait l’objet d’une décision.' }); return; }
    res.json({ decision: result.event, executionTriggered: false });
  } catch (error: unknown) {
    console.error('Command Center decision error:', error);
    res.status(500).json({ error: 'Impossible d’enregistrer la décision.' });
  }
});

async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAVIA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
