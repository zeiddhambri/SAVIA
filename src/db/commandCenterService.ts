import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, learningDomains, pedagogicalLessons, pedagogicalReferentials } from './schema.ts';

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
    sourceUrl: pedagogicalReferentials.sourceUrl,
    sourceAuthority: pedagogicalReferentials.sourceAuthority,
    sourcePublishedAt: pedagogicalReferentials.sourcePublishedAt,
    effectiveFromSchoolYear: pedagogicalReferentials.effectiveFromSchoolYear,
    effectiveToSchoolYear: pedagogicalReferentials.effectiveToSchoolYear,
    supersedesCode: pedagogicalReferentials.supersedesCode,
    verificationStatus: pedagogicalReferentials.verificationStatus,
    verifiedAt: pedagogicalReferentials.verifiedAt,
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
