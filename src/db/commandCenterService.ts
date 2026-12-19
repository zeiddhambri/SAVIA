import { desc, eq } from 'drizzle-orm';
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
