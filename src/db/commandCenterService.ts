import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs } from './schema.ts';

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
