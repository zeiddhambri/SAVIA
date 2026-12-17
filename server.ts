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
import { adminAuth } from './src/lib/firebase-admin.ts';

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
    const { role, gradeCode, displayName, parentalConsentVerified, weeklyGoalMinutes, specialties } =
      req.body || {};
    await updateUserRoleAndGrade(user.id, {
      role,
      gradeCode,
      displayName,
      parentalConsentVerified,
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
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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

// Admin Back-Office
app.get('/api/admin/overview', requireAuth, async (_req: AuthRequest, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Erreur lors du chargement du back-office.' });
  }
});

app.post('/api/admin/chapters', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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
    const user = await getOrCreateUserAccount(req.user!.uid, req.user!.email ?? '');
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

// SAVIA IA — Tuteur Pédagogique Personnel (server-side Gemini Interactions API)
app.post('/api/ai/tutor', async (req, res) => {
  const clientIp = req.ip || 'anonymous';
  const authInfo = await optionalUid(req);
  const rateKey = authInfo ? `uid:${authInfo.uid}` : `ip:${clientIp}`;

  if (!checkAiRateLimit(rateKey)) {
    res.status(429).json({
      error:
        'Limite de requêtes atteinte pour cette session. Fais une courte pause ou révise avec ta fiche de synthèse, puis réessaie dans quelques minutes.',
    });
    return;
  }

  const { message, mode, gradeCode, cycle, subjectName, chapterTitle, chapterSummary, history } =
    req.body || {};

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

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Le service SAVIA IA est momentanément indisponible (clé serveur non configurée). Les cours, fiches, exercices et outils interactifs restent pleinement accessibles.',
    });
    return;
  }

  const safeGrade = typeof gradeCode === 'string' ? gradeCode : '4e';
  const safeCycle = typeof cycle === 'string' ? cycle : 'college';
  const safeSubject = typeof subjectName === 'string' ? subjectName : 'Programme scolaire';
  const safeChapter = typeof chapterTitle === 'string' ? chapterTitle : 'Accompagnement général';
  const safeSummary =
    typeof chapterSummary === 'string' ? chapterSummary.slice(0, 800) : '';

  const ageTone =
    safeCycle === 'primaire'
      ? 'Ton chaleureux, phrases courtes, vocabulaire simple adapté à un élève de primaire (6-11 ans). Utilise des images concrètes.'
      : safeCycle === 'lycee'
        ? 'Ton structuré, rigoureux et bienveillant, adapté à un lycéen (15-18 ans) visant l’excellence méthodologique.'
        : 'Ton dynamique, clair et encourageant, adapté à un collégien (11-15 ans).';

  const systemInstruction = `Tu es SAVIA IA, le tuteur pédagogique bienveillant de la plateforme SAVIA (« Chaque jour, un pas vers la réussite. »).
RÈGLES IMPÉRATIVES :
1. Protection des mineurs : reste strictement dans le cadre scolaire et bienveillant. Refuse poliment tout sujet inapproprié ou hors apprentissage.
2. Pédagogie socratique : NE DONNE PAS la réponse finale d’un exercice directement si l’élève n’a pas encore essayé ; donne un indice clair, pose une question intermédiaire, ou vérifie rigoureusement le raisonnement proposé par l’élève.
3. Bienveillance : ne culpabilise jamais pour une erreur. Valorise l’effort (« Tu progresses ! »).
4. Rigueur mathématique et scientifique : vérifie mentalement chaque calcul étape par étape avant de répondre. Si une donnée manque, signale-le clairement.
5. Adaptation : Niveau ${safeGrade} (${safeCycle}), Matière : ${safeSubject}, Chapitre : ${safeChapter}. ${ageTone}
6. Ne prétends jamais être validé officiellement par le ministère ; reste un outil de soutien conforme aux programmes français enseignés en Tunisie.
7. Réponse claire et structurée en français, 200 mots maximum sauf si un programme de révision détaillé est demandé.
${safeSummary ? `Contexte du chapitre consulté : ${safeSummary}` : ''}`;

  try {
    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-4)
          .map((h: { role?: string; text?: string }) =>
            `${h.role === 'assistant' ? 'Tuteur' : 'Élève'}: ${String(h.text || '').slice(0, 400)}`,
          )
          .join('\n')
      : '';

    const modeHint =
      mode === 'indice'
        ? '[Demande : Donne uniquement un indice progressif sans révéler la réponse.] '
        : mode === 'simplifier'
          ? '[Demande : Explique cette notion avec des mots très simples et un exemple du quotidien.] '
          : mode === 'corriger'
            ? '[Demande : Vérifie la démarche de l’élève, pointe ce qui est juste puis ce qui doit être ajusté.] '
            : mode === 'programme'
              ? '[Demande : Propose un plan de révision réaliste sur 5 jours.] '
              : '';

    const fullInput = `${formattedHistory ? `Historique récent :\n${formattedHistory}\n\n` : ''}${modeHint}Question de l'élève : ${message.trim()}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: fullInput,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply =
      interaction.output_text?.trim() ||
      'Je n’ai pas pu formuler de réponse pour cette question. Peux-tu la préciser ?';

    res.json({ reply });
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
