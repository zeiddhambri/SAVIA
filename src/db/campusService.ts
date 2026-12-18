import { and, desc, eq } from 'drizzle-orm';
import type { GoogleGenAI } from '@google/genai';
import { db } from './index.ts';
import {
  assessments,
  campusExamAttempts,
  campusOrientationProfiles,
  campusPreferences,
  classEnrollments,
  learningProgress,
  studentProfiles,
  studyActivityLogs,
  teacherAssignments,
  users,
} from './schema.ts';
import {
  computeNonDiagnosticOrientation,
  DEFAULT_CAMPUS_WIDGETS,
  getSubjectsForCampusGrade,
  normalizeCampusGrade,
  ORIENTATION_NON_DIAGNOSTIC_NOTICE,
} from '../data/campusCatalog.ts';
import type {
  CampusAiCoachResponse,
  CampusAiMode,
  CampusDashboardWidget,
  CampusExamAttemptView,
  CampusExamPaper,
  CampusExamType,
  CampusGradeCode,
  CampusPaperSourceType,
  CampusUserState,
} from '../types/savia.ts';

function defaultTargetExamForGrade(grade: CampusGradeCode): CampusExamType {
  if (grade === 'Terminale') return 'BAC';
  if (grade === 'Première') return 'EAF';
  return 'DNB';
}

function defaultPinnedForGrade(grade: CampusGradeCode): string[] {
  if (grade === 'Terminale') return ['philosophie', 'spe-maths', 'histoire-geo'];
  if (grade === 'Première') return ['francais', 'spe-maths', 'histoire-geo'];
  if (grade === 'Seconde') return ['francais', 'maths', 'physique-chimie'];
  return ['francais', 'maths', 'histoire-geo'];
}

export async function getCampusUserState(
  userId: number | null,
  requestedGrade?: string,
): Promise<CampusUserState> {
  const fallbackGrade = normalizeCampusGrade(requestedGrade || '4e');

  if (!userId) {
    return {
      isAuthenticated: false,
      studentFirstName: 'Élève',
      preferences: {
        activeGradeCode: fallbackGrade,
        pinnedSubjects: defaultPinnedForGrade(fallbackGrade),
        selectedSpecialties: ['spe-maths', 'spe-pc', 'spe-ses'],
        dashboardWidgets: DEFAULT_CAMPUS_WIDGETS,
        targetExam: defaultTargetExamForGrade(fallbackGrade),
        targetScoreOutOf20: 14,
      },
      progress: [],
      assessments: [],
      teacherAssignments: [],
      examAttempts: [],
      orientation: {
        gradeCode: fallbackGrade,
        answers: {},
        topAxes: [],
        recommendedSpecialties: [],
        savedCareers: [],
        checklistDoneIds: [],
        nonDiagnosticNotice: ORIENTATION_NON_DIAGNOSTIC_NOTICE,
      },
      weeklyDoneMinutes: 0,
      weeklyGoalMinutes: 180,
      xpPoints: 0,
    };
  }

  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const [studentRow] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId))
    .limit(1);

  const initialGrade = normalizeCampusGrade(
    requestedGrade || studentRow?.gradeCode || '4e',
  );

  let [pref] = await db
    .select()
    .from(campusPreferences)
    .where(eq(campusPreferences.userId, userId))
    .limit(1);

  if (!pref) {
    const [inserted] = await db
      .insert(campusPreferences)
      .values({
        userId,
        activeGradeCode: initialGrade,
        pinnedSubjectsJson: defaultPinnedForGrade(initialGrade),
        dashboardWidgetsJson: DEFAULT_CAMPUS_WIDGETS,
        targetExam: defaultTargetExamForGrade(initialGrade),
        targetScoreOutOf20: 14,
      })
      .onConflictDoNothing()
      .returning();
    pref = inserted || (
      await db.select().from(campusPreferences).where(eq(campusPreferences.userId, userId)).limit(1)
    )[0];
  }

  const activeGrade = normalizeCampusGrade(requestedGrade || pref?.activeGradeCode || initialGrade);

  const [orientRow] = await db
    .select()
    .from(campusOrientationProfiles)
    .where(eq(campusOrientationProfiles.userId, userId))
    .limit(1);

  const progressRows = await db
    .select()
    .from(learningProgress)
    .where(eq(learningProgress.studentUserId, userId))
    .orderBy(desc(learningProgress.lastPracticedAt))
    .limit(40);

  const assessmentRows = await db
    .select()
    .from(assessments)
    .where(eq(assessments.studentUserId, userId))
    .orderBy(desc(assessments.completedAt))
    .limit(20);

  const examAttemptRows = await db
    .select()
    .from(campusExamAttempts)
    .where(eq(campusExamAttempts.userId, userId))
    .orderBy(desc(campusExamAttempts.completedAt))
    .limit(20);

  // Pull real teacher assignments for classes where this student is enrolled
  const enrollmentRows = await db
    .select({ classId: classEnrollments.classId })
    .from(classEnrollments)
    .where(eq(classEnrollments.studentUserId, userId));

  const assignmentList: CampusUserState['teacherAssignments'] = [];
  for (const enr of enrollmentRows) {
    const rows = await db
      .select()
      .from(teacherAssignments)
      .where(eq(teacherAssignments.classId, enr.classId))
      .orderBy(desc(teacherAssignments.createdAt))
      .limit(10);
    for (const r of rows) {
      assignmentList.push({
        id: r.id,
        title: r.title,
        chapterSlug: r.chapterSlug,
        dueDate: r.dueDate,
        instructions: r.instructions ?? '',
      });
    }
  }

  const selectedSpecialties =
    Array.isArray(studentRow?.specialtiesJson) && studentRow.specialtiesJson.length > 0
      ? studentRow.specialtiesJson
      : ['spe-maths', 'spe-pc', 'spe-ses'];

  return {
    isAuthenticated: true,
    studentFirstName: userRow?.displayName?.split(' ')[0] || 'Élève',
    preferences: {
      activeGradeCode: activeGrade,
      pinnedSubjects:
        Array.isArray(pref?.pinnedSubjectsJson) && pref.pinnedSubjectsJson.length > 0
          ? pref.pinnedSubjectsJson
          : defaultPinnedForGrade(activeGrade),
      selectedSpecialties,
      dashboardWidgets:
        Array.isArray(pref?.dashboardWidgetsJson) && pref.dashboardWidgetsJson.length > 0
          ? pref.dashboardWidgetsJson
          : DEFAULT_CAMPUS_WIDGETS,
      targetExam: (pref?.targetExam as CampusExamType) || defaultTargetExamForGrade(activeGrade),
      targetScoreOutOf20: pref?.targetScoreOutOf20 ?? 14,
    },
    progress: progressRows.map((p) => ({
      id: p.id,
      chapterSlug: p.chapterSlug,
      competencyCode: p.competencyCode,
      competencyTitle: p.competencyTitle,
      status: p.status as 'not_started' | 'in_progress' | 'mastered',
      masteryScore: p.masteryScore,
      attemptsCount: p.attemptsCount,
      consecutiveSuccesses: p.consecutiveSuccesses,
      nextReviewAt: p.nextReviewAt ? p.nextReviewAt.toISOString() : null,
      lastPracticedAt: p.lastPracticedAt.toISOString(),
    })),
    assessments: assessmentRows.map((a) => ({
      id: a.id,
      chapterSlug: a.chapterSlug,
      title: a.title,
      scorePercent: a.scorePercent,
      totalQuestions: a.totalQuestions,
      correctCount: a.correctCount,
      durationSeconds: a.durationSeconds,
      completedAt: a.completedAt.toISOString(),
    })),
    teacherAssignments: assignmentList,
    examAttempts: examAttemptRows.map((e): CampusExamAttemptView => ({
      id: e.id,
      examType: (e.examType as CampusExamType) || 'DNB',
      gradeCode: e.gradeCode,
      subjectCode: e.subjectCode,
      subjectTitle: e.subjectTitle,
      paperSourceType: (e.paperSourceType as CampusPaperSourceType) || 'savia_original',
      scorePercent: e.scorePercent,
      scoreOutOf20: e.scoreOutOf20,
      durationSeconds: e.durationSeconds,
      completedAt: e.completedAt.toISOString(),
    })),
    orientation: {
      gradeCode: activeGrade,
      answers: orientRow?.answersJson || {},
      topAxes: orientRow?.topAxesJson || [],
      recommendedSpecialties: orientRow?.recommendedSpecialtiesJson || [],
      savedCareers: orientRow?.savedCareersJson || [],
      checklistDoneIds: orientRow?.checklistDoneIdsJson || [],
      nonDiagnosticNotice: ORIENTATION_NON_DIAGNOSTIC_NOTICE,
    },
    weeklyDoneMinutes: studentRow?.weeklyDoneMinutes ?? 0,
    weeklyGoalMinutes: studentRow?.weeklyGoalMinutes ?? 180,
    xpPoints: studentRow?.xpPoints ?? 0,
  };
}

export async function saveCampusPreferences(
  userId: number,
  patch: {
    activeGradeCode?: string;
    pinnedSubjects?: string[];
    selectedSpecialties?: string[];
    dashboardWidgets?: CampusDashboardWidget[];
    targetExam?: CampusExamType;
    targetScoreOutOf20?: number;
  },
) {
  const existingState = await getCampusUserState(userId);
  const nextGrade = patch.activeGradeCode
    ? normalizeCampusGrade(patch.activeGradeCode)
    : existingState.preferences.activeGradeCode;

  const nextCycle =
    nextGrade === 'Seconde' || nextGrade === 'Première' || nextGrade === 'Terminale'
      ? 'lycee'
      : 'college';

  const nextSpecialties = Array.isArray(patch.selectedSpecialties)
    ? patch.selectedSpecialties.slice(0, 3)
    : existingState.preferences.selectedSpecialties;

  const nextPinned = Array.isArray(patch.pinnedSubjects)
    ? patch.pinnedSubjects.slice(0, 6)
    : patch.activeGradeCode && patch.activeGradeCode !== existingState.preferences.activeGradeCode
      ? defaultPinnedForGrade(nextGrade)
      : existingState.preferences.pinnedSubjects;

  const nextWidgets = Array.isArray(patch.dashboardWidgets)
    ? patch.dashboardWidgets
    : existingState.preferences.dashboardWidgets;

  const nextExam: CampusExamType =
    patch.targetExam && ['DNB', 'EAF', 'BAC'].includes(patch.targetExam)
      ? patch.targetExam
      : patch.activeGradeCode
        ? defaultTargetExamForGrade(nextGrade)
        : existingState.preferences.targetExam;

  const nextTargetScore =
    typeof patch.targetScoreOutOf20 === 'number'
      ? Math.max(10, Math.min(20, Math.round(patch.targetScoreOutOf20)))
      : existingState.preferences.targetScoreOutOf20;

  await db
    .insert(campusPreferences)
    .values({
      userId,
      activeGradeCode: nextGrade,
      pinnedSubjectsJson: nextPinned,
      dashboardWidgetsJson: nextWidgets,
      targetExam: nextExam,
      targetScoreOutOf20: nextTargetScore,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: campusPreferences.userId,
      set: {
        activeGradeCode: nextGrade,
        pinnedSubjectsJson: nextPinned,
        dashboardWidgetsJson: nextWidgets,
        targetExam: nextExam,
        targetScoreOutOf20: nextTargetScore,
        updatedAt: new Date(),
      },
    });

  // Keep shared studentProfiles & users cycle synchronized across Kids/Campus/Parent spaces
  await db
    .update(studentProfiles)
    .set({
      gradeCode: nextGrade,
      cycle: nextCycle,
      specialtiesJson: nextSpecialties,
    })
    .where(eq(studentProfiles.userId, userId));

  await db
    .update(users)
    .set({ preferredCycle: nextCycle, updatedAt: new Date() })
    .where(eq(users.id, userId));

  return getCampusUserState(userId, nextGrade);
}

export async function recordCampusExamAttempt(
  userId: number,
  payload: {
    examType: CampusExamType;
    gradeCode: string;
    subjectCode: string;
    subjectTitle: string;
    paperSourceType: CampusPaperSourceType;
    scorePercent: number;
    durationSeconds: number;
    totalQuestions: number;
    correctCount: number;
    answersSummary?: Record<string, unknown>;
  },
) {
  const safeGrade = normalizeCampusGrade(payload.gradeCode);
  const safePercent = Math.max(0, Math.min(100, Math.round(payload.scorePercent)));
  const scoreOutOf20 = Math.max(0, Math.min(20, Math.round((safePercent / 100) * 20)));
  const safeSource: CampusPaperSourceType = ['official_reference', 'savia_original', 'ai_generated'].includes(
    payload.paperSourceType,
  )
    ? payload.paperSourceType
    : 'savia_original';

  const [attempt] = await db
    .insert(campusExamAttempts)
    .values({
      userId,
      examType: payload.examType,
      gradeCode: safeGrade,
      subjectCode: payload.subjectCode,
      subjectTitle: payload.subjectTitle.slice(0, 140),
      paperSourceType: safeSource,
      scorePercent: safePercent,
      scoreOutOf20,
      durationSeconds: Math.max(1, Math.round(payload.durationSeconds || 60)),
      answersSummaryJson: payload.answersSummary || {},
    })
    .returning();

  await db.insert(assessments).values({
    studentUserId: userId,
    chapterSlug: `exam-${payload.examType.toLowerCase()}-${payload.subjectCode}`,
    title: `[${payload.examType}] ${payload.subjectTitle}`,
    scorePercent: safePercent,
    totalQuestions: Math.max(1, payload.totalQuestions || 1),
    correctCount: Math.max(0, payload.correctCount || 0),
    durationSeconds: Math.max(1, Math.round(payload.durationSeconds || 60)),
  });

  await db.insert(studyActivityLogs).values({
    studentUserId: userId,
    gradeCode: safeGrade,
    subjectCode: payload.subjectCode,
    activityType: 'evaluation',
    title: `Simulation ${payload.examType} · ${payload.subjectTitle}`,
    competencyCode: `${payload.examType}-${payload.subjectCode.toUpperCase()}`,
    competencyTitle: `Préparation ${payload.examType}`,
    durationMinutes: Math.max(5, Math.round((payload.durationSeconds || 300) / 60)),
    scorePercent: safePercent,
    activityDate: new Date().toISOString().slice(0, 10),
  });

  const state = await getCampusUserState(userId, safeGrade);
  return { attempt, state };
}

export async function saveCampusOrientationProfile(
  userId: number,
  payload: {
    gradeCode?: string;
    answers?: Record<string, string>;
    savedCareers?: string[];
    checklistDoneIds?: string[];
  },
) {
  const [existing] = await db
    .select()
    .from(campusOrientationProfiles)
    .where(eq(campusOrientationProfiles.userId, userId))
    .limit(1);

  const nextGrade = normalizeCampusGrade(payload.gradeCode || existing?.gradeCode || '4e');
  const nextAnswers = payload.answers ?? existing?.answersJson ?? {};
  const computed = computeNonDiagnosticOrientation(nextAnswers);
  const nextCareers = Array.isArray(payload.savedCareers)
    ? payload.savedCareers.slice(0, 15)
    : existing?.savedCareersJson ?? [];
  const nextChecklist = Array.isArray(payload.checklistDoneIds)
    ? payload.checklistDoneIds.slice(0, 30)
    : existing?.checklistDoneIdsJson ?? [];

  await db
    .insert(campusOrientationProfiles)
    .values({
      userId,
      gradeCode: nextGrade,
      answersJson: nextAnswers,
      topAxesJson: Object.keys(nextAnswers).length > 0 ? computed.topAxes : [],
      recommendedSpecialtiesJson:
        Object.keys(nextAnswers).length > 0 ? computed.recommendedSpecialties : [],
      savedCareersJson: nextCareers,
      checklistDoneIdsJson: nextChecklist,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: campusOrientationProfiles.userId,
      set: {
        gradeCode: nextGrade,
        answersJson: nextAnswers,
        topAxesJson: Object.keys(nextAnswers).length > 0 ? computed.topAxes : [],
        recommendedSpecialtiesJson:
          Object.keys(nextAnswers).length > 0 ? computed.recommendedSpecialties : [],
        savedCareersJson: nextCareers,
        checklistDoneIdsJson: nextChecklist,
        updatedAt: new Date(),
      },
    });

  return getCampusUserState(userId, nextGrade);
}

// ==================== ACADEMIC INTEGRITY & SAVIA IA CAMPUS ====================

const GHOSTWRITING_PATTERNS = [
  /fais[-\s]+moi\s+(mon|le|ce)\s+(devoir|dm|commentaire|dissertation|exposé|texte|paragraphe)/i,
  /rédige[-\s]+(à ma place|entièrement|tout le|la dissertation|le commentaire|mon devoir|ma rédaction)/i,
  /écris[-\s]+(à ma place|mon devoir|ma dissertation|mon commentaire|ma rédaction|mon essai)/i,
  /donne[-\s]+moi\s+(la réponse toute faite|le devoir rédigé|la copie complète)/i,
  /write\s+(my|the)\s+(essay|homework|assignment)/i,
  /do\s+my\s+homework/i,
];

export function detectHomeworkGhostwritingRequest(message: string): boolean {
  return GHOSTWRITING_PATTERNS.some((re) => re.test(message));
}

export async function runCampusAiCoach(
  ai: GoogleGenAI,
  params: {
    userId?: number | null;
    gradeCode: string;
    subjectName: string;
    mode: CampusAiMode;
    message: string;
    studentDraft?: string;
    studentFirstName?: string;
  },
): Promise<CampusAiCoachResponse> {
  const safeGrade = normalizeCampusGrade(params.gradeCode);
  const ghostwritingAttempt = detectHomeworkGhostwritingRequest(params.message);

  if (ghostwritingAttempt) {
    return {
      mode: 'methodologie',
      academicIntegrityRefusal: true,
      headline: 'Accompagnement méthodologique actif (pas de rédaction à ta place)',
      structuredAnswer:
        `En tant que coach méthodologique SAVIA Campus (${safeGrade}), je ne rédige jamais un devoir, un commentaire ou une dissertation à ta place : c’est ta réflexion qui te fait réussir aux examens. En revanche, je peux bâtir avec toi une problématique, un plan détaillé ou relire ton propre brouillon.`,
      methodSteps: [
        '1. Reformule le sujet avec tes propres mots et définis chaque terme clé.',
        '2. Formule la question centrale (problématique) à laquelle tu veux répondre.',
        '3. Liste 2 ou 3 arguments personnels accompagnés chacun d’un exemple précis du cours.',
      ],
      guidingQuestions: [
        'Quelle idée centrale penses-tu défendre dans ce devoir ?',
        'As-tu déjà un début de plan ou un premier brouillon à me soumettre pour critique constructive ?',
      ],
      nextStudyAction:
        'Colle ton début de plan ou ta problématique dans le champ « Mon brouillon » pour recevoir un retour ciblé.',
      synthesisCard: null,
    };
  }

  const modeDirectives: Record<CampusAiMode, string> = {
    explication: 'Explique les concepts avec rigueur scientifique/académique de niveau Collège/Lycée, sans infantilisation.',
    methodologie: 'Donne une méthode structurée étape par étape (problématisation, plan, critères de réussite) sans rédiger le devoir.',
    resolution: 'Guide la résolution du problème par étapes logiques et vérifications, en posant des questions intermédiaires.',
    examens: 'Prépare aux attentes exactes du DNB, de l’EAF ou du Baccalauréat (barème, gestion du temps, pièges fréquents).',
    redaction: 'Critique constructivement le brouillon de l’élève (clarté, syntaxe, argumentation, transitions) sans réécrire la copie complète.',
    synthese: 'Produis une fiche de synthèse rigoureuse (points essentiels + pièges à éviter) exploitable en révision.',
    entrainement: 'Propose une mini-séance d’entraînement ciblée avec critères d’auto-évaluation.',
  };

  const systemInstruction = `Tu es SAVIA IA Campus, coach pédagogique de niveau Collège et Lycée (${safeGrade}) en ${params.subjectName}.
RÈGLES STRICTES :
1. Ton mature, clair, bienveillant et exigeant — JAMAIS enfantin, zéro emoji excessif, zéro jargon inutile.
2. INTÉGRITÉ ACADÉMIQUE ABSOLUE : tu ne dois JAMAIS rédiger un devoir, une dissertation, un commentaire ou un paragraphe prêt-à-copier à la place de l’élève. Tu guides par la méthode, le plan, les questions et la critique du brouillon.
3. Mode actif : ${params.mode} -> ${modeDirectives[params.mode]}
4. Réponds en français strictement au format JSON conforme au schéma.`;

  const userPrompt = [
    `Élève : ${params.studentFirstName || 'Élève'} (${safeGrade})`,
    `Matière : ${params.subjectName}`,
    `Mode demandé : ${params.mode}`,
    `Demande de l'élève : ${params.message}`,
    params.studentDraft?.trim()
      ? `Brouillon / tentative fournie par l'élève :\n${params.studentDraft.slice(0, 2500)}`
      : 'Aucun brouillon fourni.',
  ].join('\n\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: userPrompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          structuredAnswer: { type: 'string' },
          methodSteps: { type: 'array', items: { type: 'string' } },
          guidingQuestions: { type: 'array', items: { type: 'string' } },
          nextStudyAction: { type: 'string' },
          synthesisCard: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              bulletPoints: { type: 'array', items: { type: 'string' } },
              pitfallsToAvoid: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'bulletPoints', 'pitfallsToAvoid'],
          },
        },
        required: ['headline', 'structuredAnswer', 'methodSteps', 'guidingQuestions', 'nextStudyAction'],
      },
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Partial<CampusAiCoachResponse>;

  if (params.userId) {
    await db.insert(studyActivityLogs).values({
      studentUserId: params.userId,
      gradeCode: safeGrade,
      subjectCode: params.subjectName.toLowerCase().slice(0, 24),
      activityType: 'tutor',
      title: `SAVIA IA Campus (${params.mode}) · ${params.subjectName}`,
      competencyCode: `CAMPUS-AI-${params.mode.toUpperCase()}`,
      competencyTitle: parsed.headline?.slice(0, 80) || params.subjectName,
      durationMinutes: 8,
      scorePercent: null,
      activityDate: new Date().toISOString().slice(0, 10),
    });
  }

  return {
    mode: params.mode,
    academicIntegrityRefusal: false,
    headline: parsed.headline || `Coach ${params.subjectName} (${safeGrade})`,
    structuredAnswer: parsed.structuredAnswer || 'Analysons la question étape par étape.',
    methodSteps: Array.isArray(parsed.methodSteps) ? parsed.methodSteps.slice(0, 5) : [],
    guidingQuestions: Array.isArray(parsed.guidingQuestions) ? parsed.guidingQuestions.slice(0, 3) : [],
    nextStudyAction: parsed.nextStudyAction || 'Note les étapes clés puis teste-les sur un exercice.',
    synthesisCard: parsed.synthesisCard || null,
  };
}

export async function generateCampusAiExamMock(
  ai: GoogleGenAI,
  params: {
    gradeCode: string;
    examType: CampusExamType;
    subjectCode: string;
    theme?: string;
  },
): Promise<CampusExamPaper> {
  const safeGrade = normalizeCampusGrade(params.gradeCode);
  const subjectsInfo = getSubjectsForCampusGrade(safeGrade, [params.subjectCode]);
  const allSubs = [...subjectsInfo.commonSubjects, ...subjectsInfo.allAvailableSpecialties];
  const sub = allSubs.find((s) => s.code === params.subjectCode) || allSubs[0];

  const prompt = `Génère un sujet d'examen blanc ORIGINAL de niveau ${safeGrade} pour l'examen ${params.examType} en "${sub.name}"${params.theme ? ` sur le thème "${params.theme}"` : ''}.
Ce sujet doit comporter 4 questions QCM rigoureuses de niveau examen (4 choix chacune, 1 seule bonne réponse, correction détaillée et conseil méthodologique).
Précise clairement dans le titre qu'il s'agit d'un entraînement généré par IA.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    system_instruction:
      'Tu es concepteur de sujets d’entraînement pour le Brevet (DNB), l’EAF et le Baccalauréat. Crée uniquement des questions exactes, pédagogiques et clairement identifiées comme entraînement IA non officiel.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          durationMinutes: { type: 'integer' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prompt: { type: 'string' },
                points: { type: 'integer' },
                options: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                detailedCorrection: { type: 'string' },
                methodologyTip: { type: 'string' },
              },
              required: [
                'prompt',
                'points',
                'options',
                'correctIndex',
                'detailedCorrection',
                'methodologyTip',
              ],
            },
          },
        },
        required: ['title', 'durationMinutes', 'questions'],
      },
    },
  });

  const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
    title?: string;
    durationMinutes?: number;
    questions?: Array<{
      prompt: string;
      points: number;
      options: string[];
      correctIndex: number;
      detailedCorrection: string;
      methodologyTip: string;
    }>;
  };

  return {
    id: `ai-mock-${Date.now()}`,
    examType: params.examType,
    gradeCode: safeGrade,
    subjectCode: sub.code,
    subjectLabel: sub.name,
    title: parsed.title || `Sujet blanc généré par IA — ${sub.name} (${params.examType})`,
    sourceType: 'ai_generated',
    sourceLabel: 'Généré par IA (non officiel)',
    sourceDisclaimer:
      'Ce sujet a été généré automatiquement par SAVIA IA pour votre entraînement. Il ne s’agit pas d’une annale officielle du Ministère.',
    sessionYear: 'IA 2026',
    durationMinutes: Math.max(15, Math.min(90, Number(parsed.durationMinutes) || 25)),
    questions: (parsed.questions || []).slice(0, 5).map((q, idx) => ({
      id: `ai-q-${idx + 1}`,
      prompt: q.prompt,
      points: Math.max(1, Number(q.points) || 5),
      options: Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 4) : ['A', 'B', 'C', 'D'],
      correctIndex: Math.max(0, Math.min((q.options?.length || 4) - 1, Number(q.correctIndex) || 0)),
      detailedCorrection: q.detailedCorrection,
      methodologyTip: q.methodologyTip,
    })),
  };
}
