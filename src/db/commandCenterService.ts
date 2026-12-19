import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq, inArray, lt, lte, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, commandCenterJobs, commandCenterWorkers, learningDomains, pedagogicalLessons, pedagogicalReferentials } from './schema.ts';

export type CommandCenterEvent = {
  id: number;
  actorUserId: number | null;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: Date;
};

export async function listCommandCenterEvents(limit = 100): Promise<CommandCenterEvent[]> {
  return db.select().from(auditLogs)
    .where(eq(auditLogs.targetType, 'command_center'))
    .orderBy(desc(auditLogs.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}

export async function recordCommandCenterEvent(input: {
  actorUserId: number;
  action: string;
  targetId: string;
  details: Record<string, unknown>;
}): Promise<CommandCenterEvent> {
  const [event] = await db.insert(auditLogs).values({
    actorUserId: input.actorUserId,
    action: input.action,
    targetType: 'command_center',
    targetId: input.targetId,
    details: JSON.stringify(input.details),
  }).returning();
  return event as CommandCenterEvent;
}

export type MissionClaimResult =
  | { status: 'not_found' }
  | { status: 'already_started' }
  | { status: 'claimed'; event: CommandCenterEvent };

/**
 * Atomically claims a mission before any external Gemini call.
 * The transaction-scoped advisory lock serializes competing requests for
 * the same mission. The model call must happen only after this transaction
 * commits so no database lock is held during generation.
 */
export async function claimCommandCenterMission(input: {
  targetId: string;
  actorUserId: number;
  agentId: string;
}): Promise<MissionClaimResult> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`savia-command-center-mission:${input.targetId}`}))`);

    const [created] = await tx.select({ id: auditLogs.id }).from(auditLogs).where(and(
      eq(auditLogs.targetType, 'command_center'),
      eq(auditLogs.targetId, input.targetId),
      eq(auditLogs.action, 'mission.created'),
    )).limit(1);
    if (!created) return { status: 'not_found' };

    const [existingStart] = await tx.select({ id: auditLogs.id }).from(auditLogs).where(and(
      eq(auditLogs.targetType, 'command_center'),
      eq(auditLogs.targetId, input.targetId),
      sql`${auditLogs.action} in ('mission.started', 'mission.completed', 'mission.failed')`,
    )).limit(1);
    if (existingStart) return { status: 'already_started' };

    const [event] = await tx.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: 'mission.started',
      targetType: 'command_center',
      targetId: input.targetId,
      details: JSON.stringify({ agentId: input.agentId, executionMode: 'text-only', toolsEnabled: false }),
    }).returning();
    return { status: 'claimed', event: event as CommandCenterEvent };
  });
}

export async function decideCommandCenterApproval(input: {
  targetId: string;
  actorUserId: number;
  decision: 'approved' | 'rejected';
  comment: string;
}): Promise<{ status: 'not_found' | 'already_decided' | 'requester_cannot_decide' | 'decided'; event?: CommandCenterEvent }> {
  return db.transaction(async (tx) => {
    // Serialize decisions for this approval so two administrators cannot decide it concurrently.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.targetId}))`);
    const [request] = await tx.select().from(auditLogs).where(and(
      eq(auditLogs.targetType, 'command_center'),
      eq(auditLogs.targetId, input.targetId),
      eq(auditLogs.action, 'approval.requested'),
    )).limit(1);
    if (!request) return { status: 'not_found' };
    if (request.actorUserId === input.actorUserId) return { status: 'requester_cannot_decide' };
    const [existingDecision] = await tx.select({ id: auditLogs.id }).from(auditLogs).where(and(
      eq(auditLogs.targetType, 'command_center'),
      eq(auditLogs.targetId, input.targetId),
      eq(auditLogs.action, 'approval.decided'),
    )).limit(1);
    if (existingDecision) return { status: 'already_decided' };
    const [event] = await tx.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: 'approval.decided',
      targetType: 'command_center',
      targetId: input.targetId,
      details: JSON.stringify({ decision: input.decision, comment: input.comment, executionTriggered: false }),
    }).returning();
    return { status: 'decided', event: event as CommandCenterEvent };
  });
}

export async function getPublishedCurriculumContext(gradeCode: string, subjectCode = 'all') {
  const referentials = await db.select({
    code: pedagogicalReferentials.code,
    title: pedagogicalReferentials.title,
    sourceReference: pedagogicalReferentials.sourceReference,
    nonOfficialDisclaimer: pedagogicalReferentials.nonOfficialDisclaimer,
  }).from(pedagogicalReferentials)
    .where(eq(pedagogicalReferentials.active, true))
    .limit(3);

  const domains = await db.select({
    subjectCode: learningDomains.subjectCode,
    subjectLabel: learningDomains.subjectLabel,
    title: learningDomains.title,
    description: learningDomains.description,
  }).from(learningDomains)
    .where(eq(learningDomains.gradeCode, gradeCode))
    .orderBy(asc(learningDomains.orderIndex))
    .limit(12);

  const conditions = [
    eq(pedagogicalLessons.gradeCode, gradeCode),
    eq(pedagogicalLessons.publicationStatus, 'published'),
  ];
  if (subjectCode !== 'all') conditions.push(eq(pedagogicalLessons.subjectCode, subjectCode));

  const lessons = await db.select({
    subjectLabel: pedagogicalLessons.subjectLabel,
    domainTitle: pedagogicalLessons.domainTitle,
    chapterTitle: pedagogicalLessons.chapterTitle,
    lessonTitle: pedagogicalLessons.lessonTitle,
    objective: pedagogicalLessons.objective,
    competencies: pedagogicalLessons.competenciesJson,
    prerequisites: pedagogicalLessons.prerequisitesJson,
    levelExplanation: pedagogicalLessons.levelExplanation,
    tunisiaAdaptationNote: pedagogicalLessons.tunisiaAdaptationNote,
  }).from(pedagogicalLessons)
    .where(and(...conditions))
    .orderBy(asc(pedagogicalLessons.periodCode), asc(pedagogicalLessons.id))
    .limit(8);

  return { referentials, domains, publishedLessons: lessons };
}


export type CommandCenterJob = typeof commandCenterJobs.$inferSelect;

export async function enqueueCommandCenterJob(input: {
  missionId: string;
  idempotencyKey: string;
  requestedByUserId: number;
  team: 'BUILD' | 'INTELLIGENCE';
  agentId: string;
  title: string;
  description: string;
  gradeCode: string;
  subjectCode: string;
  maxAttempts?: number;
}): Promise<{ job: CommandCenterJob; created: boolean }> {
  return db.transaction(async (tx) => {
    // Serialize only the short enqueue transaction so concurrent admins cannot
    // exceed global or per-admin pending-job caps.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('savia-command-center-enqueue-capacity'))`);

    const [existing] = await tx
      .select()
      .from(commandCenterJobs)
      .where(or(
        eq(commandCenterJobs.idempotencyKey, input.idempotencyKey),
        eq(commandCenterJobs.missionId, input.missionId),
      ))
      .limit(1);
    if (existing) return { job: existing, created: false };

    const pendingStatuses = ['queued', 'running'];
    const [globalPending] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(commandCenterJobs)
      .where(inArray(commandCenterJobs.status, pendingStatuses));
    if ((globalPending?.count ?? 0) >= 100) {
      throw new Error('Global Command Center queue capacity reached.');
    }

    const [adminPending] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(commandCenterJobs)
      .where(and(
        eq(commandCenterJobs.requestedByUserId, input.requestedByUserId),
        inArray(commandCenterJobs.status, pendingStatuses),
      ));
    if ((adminPending?.count ?? 0) >= 10) {
      throw new Error('Per-admin Command Center queue capacity reached.');
    }

    const [created] = await tx
      .insert(commandCenterJobs)
      .values({
        id: randomUUID(),
        missionId: input.missionId,
        idempotencyKey: input.idempotencyKey,
        requestedByUserId: input.requestedByUserId,
        team: input.team,
        agentId: input.agentId,
        title: input.title.slice(0, 160),
        description: input.description.slice(0, 2000),
        gradeCode: input.gradeCode,
        subjectCode: input.subjectCode,
        maxAttempts: Math.min(Math.max(input.maxAttempts ?? 3, 1), 10),
      })
      .onConflictDoNothing()
      .returning();

    if (created) return { job: created, created: true };

    const [conflict] = await tx
      .select()
      .from(commandCenterJobs)
      .where(or(
        eq(commandCenterJobs.idempotencyKey, input.idempotencyKey),
        eq(commandCenterJobs.missionId, input.missionId),
      ))
      .limit(1);
    if (!conflict) throw new Error('Unable to resolve idempotent Command Center job enqueue.');
    return { job: conflict, created: false };
  });
}

/**
 * Claims one queued or lease-expired job. SKIP LOCKED permits multiple worker
 * replicas without double-claiming; the lease token fences stale workers.
 */
export async function claimNextCommandCenterJob(
  workerId: string,
  leaseSeconds = 90,
): Promise<CommandCenterJob | null> {
  const now = new Date();
  return db.transaction(async (tx) => {
    await tx
      .update(commandCenterJobs)
      .set({
        status: 'dead_letter',
        lastError: 'Worker lease expired after the final permitted attempt.',
        leaseToken: null,
        leasedBy: null,
        leaseExpiresAt: null,
        updatedAt: now,
      })
      .where(and(
        eq(commandCenterJobs.status, 'running'),
        lt(commandCenterJobs.leaseExpiresAt, now),
        sql`${commandCenterJobs.attempts} >= ${commandCenterJobs.maxAttempts}`,
      ));

    const [candidate] = await tx
      .select()
      .from(commandCenterJobs)
      .where(and(
        lte(commandCenterJobs.availableAt, now),
        lt(commandCenterJobs.attempts, commandCenterJobs.maxAttempts),
        or(
          eq(commandCenterJobs.status, 'queued'),
          and(
            eq(commandCenterJobs.status, 'running'),
            lt(commandCenterJobs.leaseExpiresAt, now),
          ),
        ),
      ))
      .orderBy(asc(commandCenterJobs.availableAt), asc(commandCenterJobs.createdAt))
      .limit(1)
      .for('update', { skipLocked: true });

    if (!candidate) return null;

    const leaseToken = randomUUID();
    const [claimed] = await tx
      .update(commandCenterJobs)
      .set({
        status: 'running',
        attempts: candidate.attempts + 1,
        leaseToken,
        leasedBy: workerId.slice(0, 120),
        leaseExpiresAt: new Date(now.getTime() + Math.max(30, leaseSeconds) * 1000),
        startedAt: candidate.startedAt ?? now,
        updatedAt: now,
        lastError: null,
      })
      .where(eq(commandCenterJobs.id, candidate.id))
      .returning();

    return claimed ?? null;
  });
}

export async function renewCommandCenterJobLease(
  jobId: string,
  leaseToken: string,
  leaseSeconds = 900,
): Promise<boolean> {
  const now = new Date();
  const [renewed] = await db
    .update(commandCenterJobs)
    .set({
      leaseExpiresAt: new Date(now.getTime() + Math.max(30, leaseSeconds) * 1000),
      updatedAt: now,
    })
    .where(and(
      eq(commandCenterJobs.id, jobId),
      eq(commandCenterJobs.status, 'running'),
      eq(commandCenterJobs.leaseToken, leaseToken),
    ))
    .returning({ id: commandCenterJobs.id });
  return Boolean(renewed);
}

export async function completeCommandCenterJob(
  jobId: string,
  leaseToken: string,
  result: Record<string, unknown>,
): Promise<boolean> {
  const [completed] = await db
    .update(commandCenterJobs)
    .set({
      status: 'completed',
      resultJson: result,
      completedAt: new Date(),
      updatedAt: new Date(),
      leaseToken: null,
      leasedBy: null,
      leaseExpiresAt: null,
      lastError: null,
    })
    .where(and(
      eq(commandCenterJobs.id, jobId),
      eq(commandCenterJobs.status, 'running'),
      eq(commandCenterJobs.leaseToken, leaseToken),
    ))
    .returning({ id: commandCenterJobs.id });
  return Boolean(completed);
}

export async function failCommandCenterJob(
  jobId: string,
  leaseToken: string,
  errorMessage: string,
  retryDelaySeconds: number,
): Promise<'requeued' | 'dead_letter' | 'lease_lost'> {
  return db.transaction(async (tx) => {
    const [job] = await tx
      .select()
      .from(commandCenterJobs)
      .where(and(
        eq(commandCenterJobs.id, jobId),
        eq(commandCenterJobs.status, 'running'),
        eq(commandCenterJobs.leaseToken, leaseToken),
      ))
      .limit(1);

    if (!job) return 'lease_lost';

    const dead = job.attempts >= job.maxAttempts;
    const now = new Date();
    await tx
      .update(commandCenterJobs)
      .set({
        status: dead ? 'dead_letter' : 'queued',
        availableAt: new Date(now.getTime() + Math.max(0, retryDelaySeconds) * 1000),
        lastError: errorMessage.replace(/[\r\n\t]+/g, ' ').slice(0, 1000),
        leaseToken: null,
        leasedBy: null,
        leaseExpiresAt: null,
        updatedAt: now,
      })
      .where(and(
        eq(commandCenterJobs.id, jobId),
        eq(commandCenterJobs.status, 'running'),
        eq(commandCenterJobs.leaseToken, leaseToken),
      ));

    return dead ? 'dead_letter' : 'requeued';
  });
}

export async function cancelCommandCenterJob(jobId: string): Promise<boolean> {
  const [cancelled] = await db
    .update(commandCenterJobs)
    .set({
      status: 'cancelled',
      cancelledAt: new Date(),
      updatedAt: new Date(),
      leaseToken: null,
      leasedBy: null,
      leaseExpiresAt: null,
    })
    .where(and(
      eq(commandCenterJobs.id, jobId),
      inArray(commandCenterJobs.status, ['queued', 'running']),
    ))
    .returning({ id: commandCenterJobs.id });
  return Boolean(cancelled);
}

export async function getCommandCenterJobByMission(missionId: string): Promise<CommandCenterJob | null> {
  const [job] = await db
    .select()
    .from(commandCenterJobs)
    .where(eq(commandCenterJobs.missionId, missionId))
    .limit(1);
  return job ?? null;
}

export async function getCommandCenterJob(jobId: string): Promise<CommandCenterJob | null> {
  const [job] = await db
    .select()
    .from(commandCenterJobs)
    .where(eq(commandCenterJobs.id, jobId))
    .limit(1);
  return job ?? null;
}


export async function heartbeatCommandCenterWorker(workerId: string, version = 'unknown') {
  const now = new Date();
  await db
    .insert(commandCenterWorkers)
    .values({
      workerId: workerId.slice(0, 120),
      status: 'active',
      version: version.slice(0, 40),
      lastSeenAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: commandCenterWorkers.workerId,
      set: {
        status: 'active',
        version: version.slice(0, 40),
        lastSeenAt: now,
        updatedAt: now,
      },
    });
}

export async function markCommandCenterWorkerStopped(workerId: string) {
  const now = new Date();
  await db
    .update(commandCenterWorkers)
    .set({ status: 'stopped', lastSeenAt: now, updatedAt: now })
    .where(eq(commandCenterWorkers.workerId, workerId));
}

export async function getCommandCenterWorkerStatus(staleAfterSeconds = 90) {
  const workers = await db
    .select()
    .from(commandCenterWorkers)
    .orderBy(desc(commandCenterWorkers.lastSeenAt))
    .limit(20);
  const cutoff = new Date(Date.now() - Math.max(30, staleAfterSeconds) * 1000);
  const activeWorkers = workers.filter((worker) => worker.status === 'active' && worker.lastSeenAt >= cutoff);
  return {
    online: activeWorkers.length > 0,
    activeCount: activeWorkers.length,
    workers: workers.map((worker) => ({
      workerId: worker.workerId,
      status: worker.status === 'active' && worker.lastSeenAt >= cutoff ? 'active' : 'offline',
      version: worker.version,
      lastSeenAt: worker.lastSeenAt,
    })),
  };
}
