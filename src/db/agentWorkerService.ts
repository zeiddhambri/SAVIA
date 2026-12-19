import { and, asc, desc, eq, inArray, lt, lte, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { agentTasks, pedagogicalLessons, pedagogicalReferentials } from './schema.ts';

export type AgentTask = typeof agentTasks.$inferSelect;

export async function enqueueScheduledAgentTasks(now = new Date()): Promise<number> {
  const day = now.toISOString().slice(0, 10);
  const hourSlot = String(Math.floor(now.getUTCHours() / 6)).padStart(2, '0');
  const tasks = [
    {
      dedupeKey: `curriculum-quality:${day}:${hourSlot}`,
      taskType: 'curriculum_quality_scan',
      payloadJson: { scope: 'published_lessons', sampleLimit: 12 },
    },
    {
      dedupeKey: `curriculum-coverage:${day}`,
      taskType: 'curriculum_coverage_snapshot',
      payloadJson: { scope: 'published_lessons' },
    },
    {
      dedupeKey: `official-source-watch:${day}`,
      taskType: 'official_source_watch',
      payloadJson: { scope: 'allowlisted_official_sources' },
    },
    {
      dedupeKey: `assessment-quality:${day}:${hourSlot}`,
      taskType: 'assessment_quality_scan',
      payloadJson: { scope: 'published_lessons', sampleLimit: 12 },
    },
    {
      dedupeKey: `accessibility-quality:${day}:${hourSlot}`,
      taskType: 'accessibility_content_scan',
      payloadJson: { scope: 'published_lessons', sampleLimit: 12 },
    },
    {
      dedupeKey: `fleet-health:${day}:${hourSlot}`,
      taskType: 'agent_fleet_health',
      payloadJson: { scope: 'queue_status' },
    },
  ];
  const retentionCutoff = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  await db.delete(agentTasks).where(and(
    inArray(agentTasks.status, ['completed', 'failed']),
    lt(agentTasks.updatedAt, retentionCutoff),
  ));

  let inserted = 0;
  for (const task of tasks) {
    const rows = await db.insert(agentTasks).values(task).onConflictDoNothing({
      target: agentTasks.dedupeKey,
    }).returning({ id: agentTasks.id });
    inserted += rows.length;
  }
  return inserted;
}

export async function claimNextAgentTask(workerId: string, leaseMs = 20 * 60 * 1000): Promise<AgentTask | null> {
  const now = new Date();
  return db.transaction(async (tx) => {
    await tx.update(agentTasks).set({
      status: 'failed',
      lastError: 'Processing lease expired after the maximum number of attempts.',
      lockedBy: null,
      leaseExpiresAt: null,
      updatedAt: now,
    }).where(and(
      eq(agentTasks.status, 'processing'),
      lte(agentTasks.leaseExpiresAt, now),
      sql`${agentTasks.attempts} >= ${agentTasks.maxAttempts}`,
    ));

    const eligible = or(
      and(eq(agentTasks.status, 'pending'), lte(agentTasks.availableAt, now)),
      and(eq(agentTasks.status, 'processing'), lte(agentTasks.leaseExpiresAt, now)),
    );
    const [candidate] = await tx.select().from(agentTasks)
      .where(and(eligible, sql`${agentTasks.attempts} < ${agentTasks.maxAttempts}`))
      .orderBy(asc(agentTasks.availableAt), asc(agentTasks.id))
      .limit(1)
      .for('update', { skipLocked: true });
    if (!candidate) return null;

    const [claimed] = await tx.update(agentTasks).set({
      status: 'processing',
      attempts: candidate.attempts + 1,
      lockedBy: workerId,
      leaseExpiresAt: new Date(now.getTime() + leaseMs),
      updatedAt: now,
      lastError: null,
    }).where(eq(agentTasks.id, candidate.id)).returning();
    return claimed ?? null;
  });
}

export async function completeAgentTask(taskId: number, workerId: string, result: Record<string, unknown>): Promise<void> {
  const updated = await db.update(agentTasks).set({
    status: 'completed',
    resultJson: result,
    lockedBy: null,
    leaseExpiresAt: null,
    updatedAt: new Date(),
  }).where(and(
    eq(agentTasks.id, taskId),
    eq(agentTasks.status, 'processing'),
    eq(agentTasks.lockedBy, workerId),
  )).returning({ id: agentTasks.id });
  if (updated.length !== 1) {
    throw new Error('Agent task lease was lost before completion could be committed.');
  }
}

export async function failAgentTask(task: AgentTask, workerId: string, error: unknown): Promise<void> {
  const terminal = task.attempts >= task.maxAttempts;
  const delayMs = Math.min(60 * 60 * 1000, 30_000 * (2 ** Math.max(0, task.attempts - 1)));
  const rawMessage = error instanceof Error ? error.message : String(error);
  const apiKey = process.env['GEMINI_API_KEY'];
  const message = (apiKey ? rawMessage.split(apiKey).join('[REDACTED]') : rawMessage).slice(0, 1000);
  await db.update(agentTasks).set({
    status: terminal ? 'failed' : 'pending',
    availableAt: new Date(Date.now() + delayMs),
    lastError: message,
    lockedBy: null,
    leaseExpiresAt: null,
    updatedAt: new Date(),
  }).where(and(
    eq(agentTasks.id, task.id),
    eq(agentTasks.status, 'processing'),
    eq(agentTasks.lockedBy, workerId),
  ));
}

export async function getPublishedCurriculumSample(limit = 30) {
  return db.select({
    referentialCode: pedagogicalLessons.referentialCode,
    referentialTitle: pedagogicalReferentials.title,
    sourceReference: pedagogicalReferentials.sourceReference,
    sourceUrl: pedagogicalReferentials.sourceUrl,
    sourceAuthority: pedagogicalReferentials.sourceAuthority,
    effectiveFromSchoolYear: pedagogicalReferentials.effectiveFromSchoolYear,
    effectiveToSchoolYear: pedagogicalReferentials.effectiveToSchoolYear,
    verificationStatus: pedagogicalReferentials.verificationStatus,
    gradeCode: pedagogicalLessons.gradeCode,
    subjectCode: pedagogicalLessons.subjectCode,
    subjectLabel: pedagogicalLessons.subjectLabel,
    domainTitle: pedagogicalLessons.domainTitle,
    chapterTitle: pedagogicalLessons.chapterTitle,
    lessonTitle: pedagogicalLessons.lessonTitle,
    objective: pedagogicalLessons.objective,
    competencies: pedagogicalLessons.competenciesJson,
    prerequisites: pedagogicalLessons.prerequisitesJson,
    levelExplanation: pedagogicalLessons.levelExplanation,
    illustratedExample: pedagogicalLessons.illustratedExampleJson,
    interactiveActivity: pedagogicalLessons.interactiveActivityJson,
    detailedCorrection: pedagogicalLessons.detailedCorrectionJson,
    finalEvaluation: pedagogicalLessons.finalEvaluationJson,
    masterySummary: pedagogicalLessons.masterySummaryJson,
    tunisiaAdaptationNote: pedagogicalLessons.tunisiaAdaptationNote,
  }).from(pedagogicalLessons)
    .leftJoin(pedagogicalReferentials, eq(pedagogicalLessons.referentialCode, pedagogicalReferentials.code))
    .where(eq(pedagogicalLessons.publicationStatus, 'published'))
    .orderBy(sql`md5(${pedagogicalLessons.id}::text || current_date::text || floor(extract(hour from current_timestamp) / 6)::text)`)
    .limit(Math.min(Math.max(limit, 1), 12));
}

export async function getCurriculumCoverageSnapshot() {
  const rows = await db.select({
    gradeCode: pedagogicalLessons.gradeCode,
    subjectCode: pedagogicalLessons.subjectCode,
    lessonCount: sql<number>`count(*)::int`,
  }).from(pedagogicalLessons)
    .where(eq(pedagogicalLessons.publicationStatus, 'published'))
    .groupBy(pedagogicalLessons.gradeCode, pedagogicalLessons.subjectCode)
    .orderBy(asc(pedagogicalLessons.gradeCode), asc(pedagogicalLessons.subjectCode));
  return {
    generatedAt: new Date().toISOString(),
    publishedLessonCount: rows.reduce((sum, row) => sum + row.lessonCount, 0),
    gradeSubjectCoverage: rows,
  };
}

export async function getAgentTaskQueueSnapshot() {
  const rows = await db.select({
    status: agentTasks.status,
    count: sql<number>`count(*)::int`,
  }).from(agentTasks).where(ne(agentTasks.taskType, 'worker_heartbeat')).groupBy(agentTasks.status);
  return {
    generatedAt: new Date().toISOString(),
    counts: Object.fromEntries(rows.map((row) => [row.status, row.count])),
  };
}

export async function listRecentAgentTasks(limit = 30) {
  return db.select({
    id: agentTasks.id,
    taskType: agentTasks.taskType,
    status: agentTasks.status,
    attempts: agentTasks.attempts,
    maxAttempts: agentTasks.maxAttempts,
    availableAt: agentTasks.availableAt,
    leaseExpiresAt: agentTasks.leaseExpiresAt,
    lastError: agentTasks.lastError,
    resultJson: agentTasks.resultJson,
    createdAt: agentTasks.createdAt,
    updatedAt: agentTasks.updatedAt,
  }).from(agentTasks)
    .where(ne(agentTasks.taskType, 'worker_heartbeat'))
    .orderBy(sql`${agentTasks.createdAt} desc`)
    .limit(Math.min(Math.max(limit, 1), 100));
}

export async function recordWorkerHeartbeat(workerId: string): Promise<void> {
  const now = new Date();
  await db.insert(agentTasks).values({
    dedupeKey: `worker-heartbeat:${workerId}`,
    taskType: 'worker_heartbeat',
    payloadJson: {},
    status: 'completed',
    attempts: 0,
    maxAttempts: 1,
    availableAt: now,
    resultJson: { lastSeenAt: now.toISOString() },
    updatedAt: now,
  }).onConflictDoUpdate({
    target: agentTasks.dedupeKey,
    set: {
      status: 'completed',
      resultJson: { lastSeenAt: now.toISOString() },
      updatedAt: now,
    },
  });
}

export async function getLatestWorkerHeartbeat() {
  const [row] = await db.select({
    lastSeenAt: agentTasks.updatedAt,
  }).from(agentTasks)
    .where(eq(agentTasks.taskType, 'worker_heartbeat'))
    .orderBy(desc(agentTasks.updatedAt))
    .limit(1);
  if (!row) return null;
  const lastSeenAt = row.lastSeenAt.toISOString();
  return {
    lastSeenAt,
    isFresh: Date.now() - row.lastSeenAt.getTime() < 3 * 60 * 1000,
  };
}

export async function getLatestOfficialSourceWatchSnapshot() {
  const [row] = await db.select({
    resultJson: agentTasks.resultJson,
  }).from(agentTasks)
    .where(and(
      eq(agentTasks.taskType, 'official_source_watch'),
      eq(agentTasks.status, 'completed'),
    ))
    .orderBy(desc(agentTasks.updatedAt))
    .limit(1);
  return row?.resultJson ?? null;
}
