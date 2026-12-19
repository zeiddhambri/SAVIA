import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assessments,
  auditLogs,
  engineExercises,
  learningDomains,
  learningProgress,
  pedagogicalLessons,
  pedagogicalReferentials,
  studentProfiles,
} from './schema.ts';
import {
  CP_LEARNING_DOMAINS_SEED,
  CP_PEDAGOGICAL_LESSONS_SEED,
  PEDAGOGICAL_REFERENTIALS_SEED,
} from '../data/cpPedagogicalCatalog.ts';

let _pedagogySeeded = false;
let _seedPromise: Promise<void> | null = null;

export async function ensurePedagogicalEngineSeeded(): Promise<void> {
  if (_pedagogySeeded) return;
  if (_seedPromise) return _seedPromise;

  _seedPromise = (async () => {
    try {
      for (const ref of PEDAGOGICAL_REFERENTIALS_SEED) {
        await db
          .insert(pedagogicalReferentials)
          .values({
            code: ref.code,
            title: ref.title,
            referenceSystem: ref.referenceSystem,
            country: ref.country,
            schoolYear: ref.schoolYear,
            versionLabel: ref.versionLabel,
            sourceTitle: ref.sourceTitle,
            sourceReference: ref.sourceReference,
            sourceUrl: ref.sourceUrl,
            tunisiaAdaptationSummary: ref.tunisiaAdaptationSummary,
            nonOfficialDisclaimer: ref.nonOfficialDisclaimer,
            active: ref.active,
          })
          .onConflictDoNothing();
      }

      for (const dom of CP_LEARNING_DOMAINS_SEED) {
        await db
          .insert(learningDomains)
          .values({
            code: dom.code,
            referentialCode: dom.referentialCode,
            gradeCode: dom.gradeCode,
            subjectCode: dom.subjectCode,
            subjectLabel: dom.subjectLabel,
            periodCode: dom.periodCode,
            title: dom.title,
            description: dom.description,
            orderIndex: dom.orderIndex,
          })
          .onConflictDoNothing();
      }

      for (const les of CP_PEDAGOGICAL_LESSONS_SEED) {
        const existingLesson = await db
          .select({ id: pedagogicalLessons.id })
          .from(pedagogicalLessons)
          .where(eq(pedagogicalLessons.slug, les.slug))
          .limit(1);

        let lessonId: number;
        if (existingLesson.length === 0) {
          const [inserted] = await db
            .insert(pedagogicalLessons)
            .values({
              slug: les.slug,
              referentialCode: les.referentialCode,
              gradeCode: les.gradeCode,
              periodCode: les.periodCode,
              subjectCode: les.subjectCode,
              subjectLabel: les.subjectLabel,
              domainCode: les.domainCode,
              domainTitle: les.domainTitle,
              chapterTitle: les.chapterTitle,
              lessonTitle: les.lessonTitle,
              durationMinutes: les.durationMinutes,
              publicationStatus: les.publicationStatus,
              versionNumber: les.versionNumber,
              isRemediation: Boolean(les.isRemediation),
              remediationForCompetency: les.remediationForCompetency ?? '',
              tunisiaAdaptationNote: les.tunisiaAdaptationNote,
              objective: les.objective,
              competenciesJson: les.competenciesJson,
              prerequisitesJson: les.prerequisitesJson,
              levelExplanation: les.levelExplanation,
              illustratedExampleJson: les.illustratedExampleJson,
              interactiveActivityJson: les.interactiveActivityJson,
              detailedCorrectionJson: les.detailedCorrectionJson,
              finalEvaluationJson: les.finalEvaluationJson,
              masterySummaryJson: les.masterySummaryJson,
            })
            .returning({ id: pedagogicalLessons.id });
          lessonId = inserted.id;
        } else {
          lessonId = existingLesson[0].id;
        }

        const existingEx = await db
          .select({ id: engineExercises.id })
          .from(engineExercises)
          .where(eq(engineExercises.lessonId, lessonId))
          .limit(1);

        if (existingEx.length === 0) {
          for (let i = 0; i < les.exercises.length; i++) {
            const ex = les.exercises[i];
            await db.insert(engineExercises).values({
              lessonId,
              gradeCode: les.gradeCode,
              subjectCode: les.subjectCode,
              domainCode: les.domainCode,
              competencyCode: ex.competencyCode,
              competencyTitle: ex.competencyTitle,
              difficulty: ex.difficulty,
              exerciseType: ex.exerciseType,
              prompt: ex.prompt,
              readingPassage: ex.readingPassage ?? '',
              audioText: ex.audioText ?? '',
              audioLang: ex.audioLang ?? 'fr-FR',
              optionsJson: ex.optionsJson ?? [],
              orderedItemsJson: ex.orderedItemsJson ?? [],
              matchingPairsJson: ex.matchingPairsJson ?? [],
              expectedAnswer: ex.expectedAnswer,
              acceptedVariantsJson: ex.acceptedVariantsJson ?? [],
              hintText: ex.hintText,
              explanationText: ex.explanationText,
              mistakeFeedback: ex.mistakeFeedback ?? '',
              isRemediation: Boolean(ex.isRemediation || les.isRemediation),
              orderIndex: i + 1,
            });
          }
        }
      }

      _pedagogySeeded = true;
    } catch (err) {
      console.error('Error seeding pedagogical engine:', err);
      _seedPromise = null;
    }
  })();

  return _seedPromise;
}

export async function listReferentials(onlyActive = true) {
  await ensurePedagogicalEngineSeeded();
  if (onlyActive) {
    return db
      .select()
      .from(pedagogicalReferentials)
      .where(eq(pedagogicalReferentials.active, true))
      .orderBy(asc(pedagogicalReferentials.id));
  }
  return db.select().from(pedagogicalReferentials).orderBy(asc(pedagogicalReferentials.id));
}

export async function getPublishedCatalogByGrade(params: {
  gradeCode?: string;
  subjectCode?: string;
  periodCode?: string;
}) {
  await ensurePedagogicalEngineSeeded();
  const grade = params.gradeCode || 'CP';

  const referentials = await listReferentials(true);
  const domains = await db
    .select()
    .from(learningDomains)
    .where(eq(learningDomains.gradeCode, grade))
    .orderBy(asc(learningDomains.orderIndex));

  const conditions = [
    eq(pedagogicalLessons.gradeCode, grade),
    eq(pedagogicalLessons.publicationStatus, 'published'),
  ];
  if (params.subjectCode && params.subjectCode !== 'all') {
    conditions.push(eq(pedagogicalLessons.subjectCode, params.subjectCode));
  }
  if (params.periodCode && params.periodCode !== 'all') {
    conditions.push(eq(pedagogicalLessons.periodCode, params.periodCode));
  }

  const lessonsRows = await db
    .select()
    .from(pedagogicalLessons)
    .where(and(...conditions))
    .orderBy(asc(pedagogicalLessons.periodCode), asc(pedagogicalLessons.id));

  const lessonIds = lessonsRows.map((l) => l.id);
  const allExercises =
    lessonIds.length > 0
      ? await db
          .select()
          .from(engineExercises)
          .where(inArray(engineExercises.lessonId, lessonIds))
          .orderBy(asc(engineExercises.orderIndex), asc(engineExercises.id))
      : [];

  const exMap = new Map<number, typeof allExercises>();
  for (const ex of allExercises) {
    const arr = exMap.get(ex.lessonId) || [];
    arr.push(ex);
    exMap.set(ex.lessonId, arr);
  }

  const lessons = lessonsRows.map((l) => ({
    ...l,
    exercises: exMap.get(l.id) || [],
  }));

  return {
    referentials,
    domains,
    lessons,
    exercisesCount: allExercises.length,
  };
}

export async function getLessonWithExercisesBySlug(slug: string, allowUnpublished = false) {
  await ensurePedagogicalEngineSeeded();
  const [lesson] = await db
    .select()
    .from(pedagogicalLessons)
    .where(eq(pedagogicalLessons.slug, slug))
    .limit(1);

  if (!lesson) return null;
  if (!allowUnpublished && lesson.publicationStatus !== 'published') return null;

  const exercises = await db
    .select()
    .from(engineExercises)
    .where(eq(engineExercises.lessonId, lesson.id))
    .orderBy(asc(engineExercises.orderIndex), asc(engineExercises.id));

  return { ...lesson, exercises };
}

export async function recordPedagogicalAttempt(
  studentUserId: number,
  payload: {
    gradeCode: string;
    subjectCode: string;
    domainCode: string;
    chapterSlug: string;
    competencyCode: string;
    competencyTitle: string;
    isCorrect: boolean;
    mistakeNote?: string;
    xpEarned?: number;
  },
) {
  await ensurePedagogicalEngineSeeded();
  const now = new Date();

  const existing = await db
    .select()
    .from(learningProgress)
    .where(
      and(
        eq(learningProgress.studentUserId, studentUserId),
        eq(learningProgress.competencyCode, payload.competencyCode),
      ),
    )
    .limit(1);

  let row;
  if (existing.length === 0) {
    const wrongAttemptsCount = payload.isCorrect ? 0 : 1;
    const consecutiveSuccesses = payload.isCorrect ? 1 : 0;
    const masteryScore = payload.isCorrect ? 55 : 25;
    const needsRemediation = !payload.isCorrect;
    const nextReviewAt = new Date(
      now.getTime() + (payload.isCorrect ? 3 : 1) * 24 * 60 * 60 * 1000,
    );

    const [inserted] = await db
      .insert(learningProgress)
      .values({
        studentUserId,
        gradeCode: payload.gradeCode,
        subjectCode: payload.subjectCode,
        domainCode: payload.domainCode,
        chapterSlug: payload.chapterSlug,
        competencyCode: payload.competencyCode,
        competencyTitle: payload.competencyTitle,
        status: 'in_progress',
        masteryScore,
        attemptsCount: 1,
        wrongAttemptsCount,
        consecutiveSuccesses,
        needsRemediation,
        lastMistakeNote: payload.isCorrect ? '' : (payload.mistakeNote || '').slice(0, 240),
        nextReviewAt,
        lastPracticedAt: now,
      })
      .returning();
    row = inserted;
  } else {
    const current = existing[0];
    const wrongAttemptsCount = payload.isCorrect
      ? current.wrongAttemptsCount
      : current.wrongAttemptsCount + 1;
    const consecutiveSuccesses = payload.isCorrect ? current.consecutiveSuccesses + 1 : 0;
    const masteryScore = payload.isCorrect
      ? Math.min(100, current.masteryScore + 25)
      : Math.max(15, current.masteryScore - 15);
    const status =
      consecutiveSuccesses >= 2 && masteryScore >= 80 ? 'mastered' : 'in_progress';
    const needsRemediation =
      status === 'mastered'
        ? false
        : !payload.isCorrect || (wrongAttemptsCount >= 2 && masteryScore < 65);
    const daysUntilReview = status === 'mastered' ? 7 : payload.isCorrect ? 3 : 0;
    const nextReviewAt = new Date(now.getTime() + daysUntilReview * 24 * 60 * 60 * 1000);

    const [updated] = await db
      .update(learningProgress)
      .set({
        gradeCode: payload.gradeCode,
        subjectCode: payload.subjectCode,
        domainCode: payload.domainCode,
        chapterSlug: payload.chapterSlug,
        status,
        masteryScore,
        attemptsCount: current.attemptsCount + 1,
        wrongAttemptsCount,
        consecutiveSuccesses,
        needsRemediation,
        lastMistakeNote: payload.isCorrect
          ? current.lastMistakeNote
          : (payload.mistakeNote || current.lastMistakeNote || '').slice(0, 240),
        nextReviewAt,
        lastPracticedAt: now,
      })
      .where(eq(learningProgress.id, current.id))
      .returning();
    row = updated;
  }

  const xp = Math.min(50, Math.max(0, payload.xpEarned ?? (payload.isCorrect ? 15 : 5)));
  const [sp] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentUserId))
    .limit(1);

  if (sp) {
    const nextXp = sp.xpPoints + xp;
    await db
      .update(studentProfiles)
      .set({
        xpPoints: nextXp,
        starsCount: sp.starsCount + (payload.isCorrect ? 1 : 0),
        levelNumber: Math.floor(nextXp / 150) + 1,
        weeklyDoneMinutes: sp.weeklyDoneMinutes + 3,
        updatedAt: now,
      })
      .where(eq(studentProfiles.id, sp.id));
  }

  const tracking = await getStudentTrackingAndRemediation(studentUserId, payload.gradeCode);
  return { progressRow: row, tracking };
}

export async function recordPedagogicalEvaluation(
  studentUserId: number,
  payload: {
    gradeCode: string;
    subjectCode: string;
    domainCode: string;
    lessonSlug: string;
    title: string;
    scorePercent: number;
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
    weakCompetencies?: Array<{ code: string; title: string }>;
  },
) {
  await ensurePedagogicalEngineSeeded();
  const safeScore = Math.min(100, Math.max(0, Math.round(payload.scorePercent)));

  const [assessment] = await db
    .insert(assessments)
    .values({
      studentUserId,
      chapterSlug: payload.lessonSlug,
      title: payload.title.slice(0, 140),
      scorePercent: safeScore,
      totalQuestions: Math.max(1, payload.totalQuestions),
      correctCount: Math.max(0, payload.correctCount),
      durationSeconds: Math.max(0, payload.durationSeconds),
    })
    .returning();

  // If weak competencies reported on final evaluation, flag them for automatic remediation
  if (Array.isArray(payload.weakCompetencies)) {
    for (const wk of payload.weakCompetencies.slice(0, 5)) {
      await recordPedagogicalAttempt(studentUserId, {
        gradeCode: payload.gradeCode,
        subjectCode: payload.subjectCode,
        domainCode: payload.domainCode,
        chapterSlug: payload.lessonSlug,
        competencyCode: wk.code,
        competencyTitle: wk.title,
        isCorrect: false,
        mistakeNote: `À consolider suite à l'évaluation « ${payload.title} » (${safeScore}%)`,
        xpEarned: 5,
      });
    }
  }

  if (safeScore >= 70) {
    const [sp] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, studentUserId))
      .limit(1);
    if (sp) {
      const nextXp = sp.xpPoints + 30;
      await db
        .update(studentProfiles)
        .set({
          xpPoints: nextXp,
          starsCount: sp.starsCount + 3,
          levelNumber: Math.floor(nextXp / 150) + 1,
          updatedAt: new Date(),
        })
        .where(eq(studentProfiles.id, sp.id));
    }
  }

  const tracking = await getStudentTrackingAndRemediation(studentUserId, payload.gradeCode);
  return {
    assessment,
    remediationTriggered: safeScore < 75,
    tracking,
  };
}

export async function getStudentTrackingAndRemediation(
  studentUserId: number,
  gradeCode = 'CP',
) {
  await ensurePedagogicalEngineSeeded();
  const rows = await db
    .select()
    .from(learningProgress)
    .where(eq(learningProgress.studentUserId, studentUserId))
    .orderBy(desc(learningProgress.lastPracticedAt));

  const now = Date.now();
  const mastered = rows.filter((r) => r.status === 'mastered');
  const recurringDifficulties = rows.filter(
    (r) =>
      r.status !== 'mastered' &&
      (r.needsRemediation || r.wrongAttemptsCount >= 2 || (r.attemptsCount >= 1 && r.masteryScore < 55)),
  );
  const inProgress = rows.filter(
    (r) => r.status === 'in_progress' && !recurringDifficulties.some((d) => d.id === r.id),
  );
  const toReview = rows.filter(
    (r) =>
      (r.nextReviewAt && new Date(r.nextReviewAt).getTime() <= now) ||
      (r.status !== 'mastered' && r.masteryScore < 80),
  );

  const weakCodes = new Set(
    [...recurringDifficulties, ...toReview].map((r) => r.competencyCode),
  );
  const weakDomains = new Set(
    [...recurringDifficulties, ...toReview].map((r) => r.domainCode),
  );

  const publishedLessons = await db
    .select()
    .from(pedagogicalLessons)
    .where(
      and(
        eq(pedagogicalLessons.gradeCode, gradeCode),
        eq(pedagogicalLessons.publicationStatus, 'published'),
      ),
    );

  // Match targeted remediation lessons or domain lessons for weak competencies
  const matchedLessons = publishedLessons.filter(
    (les) =>
      (les.isRemediation &&
        (!les.remediationForCompetency || weakCodes.has(les.remediationForCompetency))) ||
      weakDomains.has(les.domainCode) ||
      les.competenciesJson.some((c) => weakCodes.has(c.code)),
  );

  const remediationLessonsRows =
    matchedLessons.length > 0
      ? matchedLessons.slice(0, 4)
      : publishedLessons.filter((l) => l.isRemediation).slice(0, 2);

  const remediationLessonIds = remediationLessonsRows.map((l) => l.id);
  const remediationLessonsExercises =
    remediationLessonIds.length > 0
      ? await db
          .select()
          .from(engineExercises)
          .where(inArray(engineExercises.lessonId, remediationLessonIds))
          .orderBy(asc(engineExercises.orderIndex))
      : [];

  const exByLesson = new Map<number, typeof remediationLessonsExercises>();
  for (const ex of remediationLessonsExercises) {
    const arr = exByLesson.get(ex.lessonId) || [];
    arr.push(ex);
    exByLesson.set(ex.lessonId, arr);
  }

  const remediationLessons = remediationLessonsRows.map((l) => ({
    ...l,
    exercises: exByLesson.get(l.id) || [],
  }));

  let remediationExercises: typeof remediationLessonsExercises = [];
  if (weakCodes.size > 0) {
    remediationExercises = await db
      .select()
      .from(engineExercises)
      .where(inArray(engineExercises.competencyCode, Array.from(weakCodes)))
      .limit(6);
  }

  return {
    mastered,
    inProgress,
    recurringDifficulties,
    toReview,
    remediationLessons,
    remediationExercises,
  };
}

// ==================== ADMIN PEDAGOGICAL STUDIO ====================

export async function getPedagogyAdminOverview() {
  await ensurePedagogicalEngineSeeded();
  const referentials = await listReferentials(false);
  const domains = await db
    .select()
    .from(learningDomains)
    .orderBy(asc(learningDomains.gradeCode), asc(learningDomains.orderIndex));
  const lessons = await db
    .select()
    .from(pedagogicalLessons)
    .orderBy(desc(pedagogicalLessons.updatedAt), asc(pedagogicalLessons.id));
  const exercises = await db
    .select()
    .from(engineExercises)
    .orderBy(asc(engineExercises.lessonId), asc(engineExercises.orderIndex));

  const exMap = new Map<number, typeof exercises>();
  for (const ex of exercises) {
    const arr = exMap.get(ex.lessonId) || [];
    arr.push(ex);
    exMap.set(ex.lessonId, arr);
  }

  return {
    referentials,
    domains,
    lessons: lessons.map((l) => ({ ...l, exercises: exMap.get(l.id) || [] })),
    exercises,
  };
}

export async function upsertReferentialAdmin(
  actorUserId: number,
  payload: {
    id?: number;
    code: string;
    title: string;
    referenceSystem: string;
    country: string;
    schoolYear: string;
    versionLabel: string;
    sourceTitle: string;
    sourceReference: string;
    sourceUrl?: string;
    sourceAuthority?: string;
    sourcePublishedAt?: Date | null;
    effectiveFromSchoolYear?: string;
    effectiveToSchoolYear?: string;
    supersedesCode?: string;
    verificationStatus?: 'unverified' | 'source_verified' | 'pedagogically_reviewed';
    verifiedByUserId?: number | null;
    verifiedAt?: Date | null;
    tunisiaAdaptationSummary: string;
    nonOfficialDisclaimer: string;
    active?: boolean;
  },
) {
  await ensurePedagogicalEngineSeeded();
  const now = new Date();
  let saved;
  if (payload.id) {
    const [updated] = await db
      .update(pedagogicalReferentials)
      .set({
        title: payload.title.trim().slice(0, 240),
        referenceSystem: payload.referenceSystem.trim().slice(0, 160),
        country: payload.country.trim().slice(0, 80),
        schoolYear: payload.schoolYear.trim().slice(0, 40),
        versionLabel: payload.versionLabel.trim().slice(0, 80),
        sourceTitle: payload.sourceTitle.trim().slice(0, 240),
        sourceReference: payload.sourceReference.trim().slice(0, 300),
        sourceUrl: (payload.sourceUrl || '').trim().slice(0, 300),
        ...(payload.sourceAuthority !== undefined ? { sourceAuthority: payload.sourceAuthority.trim().slice(0, 180) } : {}),
        ...(payload.sourcePublishedAt !== undefined ? { sourcePublishedAt: payload.sourcePublishedAt } : {}),
        ...(payload.effectiveFromSchoolYear !== undefined ? { effectiveFromSchoolYear: payload.effectiveFromSchoolYear.trim().slice(0, 20) } : {}),
        ...(payload.effectiveToSchoolYear !== undefined ? { effectiveToSchoolYear: payload.effectiveToSchoolYear.trim().slice(0, 20) } : {}),
        ...(payload.supersedesCode !== undefined ? { supersedesCode: payload.supersedesCode.trim().slice(0, 40) } : {}),
        ...(payload.verificationStatus !== undefined ? { verificationStatus: payload.verificationStatus } : {}),
        ...(payload.verifiedByUserId !== undefined ? { verifiedByUserId: payload.verifiedByUserId } : {}),
        ...(payload.verifiedAt !== undefined ? { verifiedAt: payload.verifiedAt } : {}),
        tunisiaAdaptationSummary: payload.tunisiaAdaptationSummary.trim().slice(0, 1500),
        nonOfficialDisclaimer: payload.nonOfficialDisclaimer.trim().slice(0, 1000),
        active: payload.active ?? true,
        updatedAt: now,
      })
      .where(eq(pedagogicalReferentials.id, payload.id))
      .returning();
    saved = updated;
  } else {
    const [inserted] = await db
      .insert(pedagogicalReferentials)
      .values({
        code: payload.code.trim().toUpperCase().slice(0, 40),
        title: payload.title.trim().slice(0, 240),
        referenceSystem: payload.referenceSystem.trim().slice(0, 160),
        country: payload.country.trim().slice(0, 80),
        schoolYear: payload.schoolYear.trim().slice(0, 40),
        versionLabel: payload.versionLabel.trim().slice(0, 80),
        sourceTitle: payload.sourceTitle.trim().slice(0, 240),
        sourceReference: payload.sourceReference.trim().slice(0, 300),
        sourceUrl: (payload.sourceUrl || '').trim().slice(0, 300),
        sourceAuthority: (payload.sourceAuthority || 'Ministère de l’Éducation nationale').trim().slice(0, 180),
        sourcePublishedAt: payload.sourcePublishedAt ?? null,
        effectiveFromSchoolYear: (payload.effectiveFromSchoolYear || payload.schoolYear).trim().slice(0, 20),
        effectiveToSchoolYear: (payload.effectiveToSchoolYear || '').trim().slice(0, 20),
        supersedesCode: (payload.supersedesCode || '').trim().slice(0, 40),
        verificationStatus: payload.verificationStatus ?? 'unverified',
        verifiedByUserId: payload.verifiedByUserId ?? null,
        verifiedAt: payload.verifiedAt ?? null,
        tunisiaAdaptationSummary: payload.tunisiaAdaptationSummary.trim().slice(0, 1500),
        nonOfficialDisclaimer: payload.nonOfficialDisclaimer.trim().slice(0, 1000),
        active: payload.active ?? true,
        updatedAt: now,
      })
      .returning();
    saved = inserted;
  }

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'REFERENTIAL_SAVED',
    targetType: 'pedagogical_referentials',
    targetId: String(saved?.id ?? payload.code),
    details: `Référentiel « ${payload.code} » (${payload.versionLabel}) enregistré`,
  });

  return saved;
}

export async function createDomainAdmin(
  actorUserId: number,
  payload: {
    code?: string;
    referentialCode: string;
    gradeCode: string;
    subjectCode: string;
    subjectLabel: string;
    periodCode: string;
    title: string;
    description: string;
  },
) {
  await ensurePedagogicalEngineSeeded();
  const slugCode =
    payload.code?.trim() ||
    `${payload.gradeCode.toLowerCase()}-${payload.subjectCode}-${Date.now().toString().slice(-4)}`;

  const [created] = await db
    .insert(learningDomains)
    .values({
      code: slugCode,
      referentialCode: payload.referentialCode || 'AEFE-TN-2026',
      gradeCode: payload.gradeCode,
      subjectCode: payload.subjectCode,
      subjectLabel: payload.subjectLabel,
      periodCode: payload.periodCode || 'P1',
      title: payload.title.trim().slice(0, 160),
      description: payload.description.trim().slice(0, 500),
      orderIndex: 99,
    })
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'DOMAIN_CREATED',
    targetType: 'learning_domains',
    targetId: String(created.id),
    details: `Domaine « ${created.title} » (${created.gradeCode} · ${created.subjectLabel}) créé`,
  });

  return created;
}

export async function createOrUpdateLessonAdmin(
  actorUserId: number,
  payload: {
    id?: number;
    slug?: string;
    referentialCode?: string;
    gradeCode: string;
    periodCode: string;
    subjectCode: string;
    subjectLabel: string;
    domainCode: string;
    domainTitle: string;
    chapterTitle: string;
    lessonTitle: string;
    durationMinutes?: number;
    publicationStatus: 'draft' | 'review' | 'published';
    isRemediation?: boolean;
    remediationForCompetency?: string;
    tunisiaAdaptationNote?: string;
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
  },
) {
  await ensurePedagogicalEngineSeeded();
  const now = new Date();

  if (payload.id) {
    const [existing] = await db
      .select()
      .from(pedagogicalLessons)
      .where(eq(pedagogicalLessons.id, payload.id))
      .limit(1);
    if (!existing) throw new Error('Leçon introuvable.');

    const [updated] = await db
      .update(pedagogicalLessons)
      .set({
        referentialCode: payload.referentialCode || existing.referentialCode,
        gradeCode: payload.gradeCode,
        periodCode: payload.periodCode,
        subjectCode: payload.subjectCode,
        subjectLabel: payload.subjectLabel,
        domainCode: payload.domainCode,
        domainTitle: payload.domainTitle,
        chapterTitle: payload.chapterTitle.trim().slice(0, 180),
        lessonTitle: payload.lessonTitle.trim().slice(0, 180),
        durationMinutes: Math.min(90, Math.max(5, payload.durationMinutes || 18)),
        publicationStatus: payload.publicationStatus,
        versionNumber: existing.versionNumber + 1,
        isRemediation: Boolean(payload.isRemediation),
        remediationForCompetency: payload.remediationForCompetency ?? '',
        tunisiaAdaptationNote: payload.tunisiaAdaptationNote ?? '',
        objective: payload.objective.trim(),
        competenciesJson: payload.competenciesJson,
        prerequisitesJson: payload.prerequisitesJson,
        levelExplanation: payload.levelExplanation.trim(),
        illustratedExampleJson: payload.illustratedExampleJson,
        interactiveActivityJson: payload.interactiveActivityJson,
        detailedCorrectionJson: payload.detailedCorrectionJson,
        finalEvaluationJson: payload.finalEvaluationJson,
        masterySummaryJson: payload.masterySummaryJson,
        updatedByUserId: actorUserId,
        updatedAt: now,
      })
      .where(eq(pedagogicalLessons.id, payload.id))
      .returning();

    await db.insert(auditLogs).values({
      actorUserId,
      action: 'LESSON_UPDATED',
      targetType: 'pedagogical_lessons',
      targetId: String(updated.id),
      details: `Leçon « ${updated.lessonTitle} » (${updated.gradeCode}) v${updated.versionNumber} → statut ${updated.publicationStatus}`,
    });

    return updated;
  }

  const slug =
    payload.slug?.trim() ||
    `${payload.gradeCode.toLowerCase()}-${payload.subjectCode}-${Date.now().toString().slice(-6)}`;

  const [created] = await db
    .insert(pedagogicalLessons)
    .values({
      slug,
      referentialCode: payload.referentialCode || 'AEFE-TN-2026',
      gradeCode: payload.gradeCode,
      periodCode: payload.periodCode || 'P1',
      subjectCode: payload.subjectCode,
      subjectLabel: payload.subjectLabel,
      domainCode: payload.domainCode,
      domainTitle: payload.domainTitle,
      chapterTitle: payload.chapterTitle.trim().slice(0, 180),
      lessonTitle: payload.lessonTitle.trim().slice(0, 180),
      durationMinutes: Math.min(90, Math.max(5, payload.durationMinutes || 18)),
      publicationStatus: payload.publicationStatus || 'draft',
      versionNumber: 1,
      isRemediation: Boolean(payload.isRemediation),
      remediationForCompetency: payload.remediationForCompetency ?? '',
      tunisiaAdaptationNote: payload.tunisiaAdaptationNote ?? '',
      objective: payload.objective.trim(),
      competenciesJson: payload.competenciesJson,
      prerequisitesJson: payload.prerequisitesJson,
      levelExplanation: payload.levelExplanation.trim(),
      illustratedExampleJson: payload.illustratedExampleJson,
      interactiveActivityJson: payload.interactiveActivityJson,
      detailedCorrectionJson: payload.detailedCorrectionJson,
      finalEvaluationJson: payload.finalEvaluationJson,
      masterySummaryJson: payload.masterySummaryJson,
      updatedByUserId: actorUserId,
      updatedAt: now,
    })
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'LESSON_CREATED',
    targetType: 'pedagogical_lessons',
    targetId: String(created.id),
    details: `Leçon « ${created.lessonTitle} » (${created.gradeCode}) créée avec statut ${created.publicationStatus}`,
  });

  return created;
}

export async function updateLessonStatusAdmin(
  actorUserId: number,
  lessonId: number,
  publicationStatus: 'draft' | 'review' | 'published',
) {
  await ensurePedagogicalEngineSeeded();
  const [updated] = await db
    .update(pedagogicalLessons)
    .set({ publicationStatus, updatedByUserId: actorUserId, updatedAt: new Date() })
    .where(eq(pedagogicalLessons.id, lessonId))
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'LESSON_STATUS',
    targetType: 'pedagogical_lessons',
    targetId: String(lessonId),
    details: `Statut leçon modifié vers : ${publicationStatus}`,
  });

  return updated;
}

export async function createOrUpdateExerciseAdmin(
  actorUserId: number,
  payload: {
    id?: number;
    lessonId: number;
    gradeCode: string;
    subjectCode: string;
    domainCode: string;
    competencyCode: string;
    competencyTitle: string;
    difficulty: 'decouverte' | 'entrainement' | 'approfondissement' | 'evaluation';
    exerciseType: string;
    prompt: string;
    readingPassage?: string;
    audioText?: string;
    audioLang?: string;
    optionsJson?: string[];
    orderedItemsJson?: string[];
    matchingPairsJson?: Array<{ left: string; right: string }>;
    expectedAnswer: string;
    acceptedVariantsJson?: string[];
    hintText: string;
    explanationText: string;
    mistakeFeedback?: string;
    isRemediation?: boolean;
  },
) {
  await ensurePedagogicalEngineSeeded();
  if (payload.id) {
    const [updated] = await db
      .update(engineExercises)
      .set({
        competencyCode: payload.competencyCode,
        competencyTitle: payload.competencyTitle,
        difficulty: payload.difficulty,
        exerciseType: payload.exerciseType,
        prompt: payload.prompt.trim(),
        readingPassage: payload.readingPassage ?? '',
        audioText: payload.audioText ?? '',
        audioLang: payload.audioLang || 'fr-FR',
        optionsJson: payload.optionsJson ?? [],
        orderedItemsJson: payload.orderedItemsJson ?? [],
        matchingPairsJson: payload.matchingPairsJson ?? [],
        expectedAnswer: payload.expectedAnswer.trim(),
        acceptedVariantsJson: payload.acceptedVariantsJson ?? [],
        hintText: payload.hintText.trim(),
        explanationText: payload.explanationText.trim(),
        mistakeFeedback: payload.mistakeFeedback ?? '',
        isRemediation: Boolean(payload.isRemediation),
      })
      .where(eq(engineExercises.id, payload.id))
      .returning();

    await db.insert(auditLogs).values({
      actorUserId,
      action: 'EXERCISE_UPDATED',
      targetType: 'engine_exercises',
      targetId: String(payload.id),
      details: `Exercice ${payload.exerciseType} mis à jour`,
    });

    return updated;
  }

  const [created] = await db
    .insert(engineExercises)
    .values({
      lessonId: payload.lessonId,
      gradeCode: payload.gradeCode,
      subjectCode: payload.subjectCode,
      domainCode: payload.domainCode,
      competencyCode: payload.competencyCode,
      competencyTitle: payload.competencyTitle,
      difficulty: payload.difficulty,
      exerciseType: payload.exerciseType,
      prompt: payload.prompt.trim(),
      readingPassage: payload.readingPassage ?? '',
      audioText: payload.audioText ?? '',
      audioLang: payload.audioLang || 'fr-FR',
      optionsJson: payload.optionsJson ?? [],
      orderedItemsJson: payload.orderedItemsJson ?? [],
      matchingPairsJson: payload.matchingPairsJson ?? [],
      expectedAnswer: payload.expectedAnswer.trim(),
      acceptedVariantsJson: payload.acceptedVariantsJson ?? [],
      hintText: payload.hintText.trim(),
      explanationText: payload.explanationText.trim(),
      mistakeFeedback: payload.mistakeFeedback ?? '',
      isRemediation: Boolean(payload.isRemediation),
      orderIndex: 10,
    })
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'EXERCISE_CREATED',
    targetType: 'engine_exercises',
    targetId: String(created.id),
    details: `Exercice ${created.exerciseType} ajouté à la leçon #${payload.lessonId}`,
  });

  return created;
}

export async function deleteExerciseAdmin(actorUserId: number, exerciseId: number) {
  await db.delete(engineExercises).where(eq(engineExercises.id, exerciseId));
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'EXERCISE_DELETED',
    targetType: 'engine_exercises',
    targetId: String(exerciseId),
    details: `Exercice #${exerciseId} supprimé`,
  });
  return { deleted: true };
}
