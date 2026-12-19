import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { sql } from 'drizzle-orm';
import {
  claimNextAgentTask,
  completeAgentTask,
  enqueueScheduledAgentTasks,
  getAgentTaskQueueSnapshot,
  getLatestWorkerHeartbeat,
  recordWorkerHeartbeat,
} from '../src/db/agentWorkerService.ts';
import { createPool, db } from '../src/db/index.ts';
import { agentTasks } from '../src/db/schema.ts';

before(async () => {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS pedagogical_lessons (id SERIAL PRIMARY KEY)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS pedagogical_referentials (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT '',
    source_reference TEXT NOT NULL DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS parent_children (
    id SERIAL PRIMARY KEY,
    tutor_allowed BOOLEAN NOT NULL DEFAULT TRUE,
    family_link_code TEXT NOT NULL DEFAULT '',
    linked_student_user_id INTEGER
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS parental_consents (
    id SERIAL PRIMARY KEY,
    parent_user_id INTEGER,
    child_id INTEGER,
    consent_scope TEXT NOT NULL,
    granted BOOLEAN NOT NULL DEFAULT TRUE
  )`);

  for (const migrationPath of [
    '../infra/gcp/migrations/001_agent_tasks.sql',
    '../infra/gcp/migrations/002_agent_worker_least_privilege.sql',
    '../infra/gcp/migrations/003_curriculum_provenance.sql',
    '../infra/gcp/migrations/004_fail_closed_consent_provenance.sql',
    '../infra/gcp/migrations/005_unique_family_link_constraints.sql',
  ]) {
    const migration = readFileSync(new URL(migrationPath, import.meta.url), 'utf8');
    await db.execute(sql.raw(migration));
  }
  await db.delete(agentTasks);
});

after(async () => {
  await db.delete(agentTasks);
  await createPool().end();
});

test('scheduled background tasks are idempotent for the same UTC day and six-hour slot', async () => {
  const now = new Date('2026-12-19T12:15:00.000Z');
  assert.equal(await enqueueScheduledAgentTasks(now), 6);
  assert.equal(await enqueueScheduledAgentTasks(now), 0);
  const nextSlot = new Date('2026-12-19T18:15:00.000Z');
  assert.equal(await enqueueScheduledAgentTasks(nextSlot), 4);
  assert.equal(await enqueueScheduledAgentTasks(nextSlot), 0);

  const rows = await db.select().from(agentTasks);
  assert.equal(rows.length, 10);
  assert.ok(rows.some((row) => row.taskType === 'curriculum_quality_scan'));
  assert.ok(rows.some((row) => row.taskType === 'curriculum_coverage_snapshot'));
  assert.ok(rows.some((row) => row.taskType === 'official_source_watch'));
  assert.ok(rows.some((row) => row.taskType === 'assessment_quality_scan'));
  assert.ok(rows.some((row) => row.taskType === 'accessibility_content_scan'));
  assert.ok(rows.some((row) => row.taskType === 'agent_fleet_health'));
});

test('concurrent worker ticks claim a pending task exactly once', async () => {
  await db.delete(agentTasks);
  await db.insert(agentTasks).values({
    dedupeKey: 'claim-race',
    taskType: 'agent_fleet_health',
    status: 'pending',
    availableAt: new Date(Date.now() - 1_000),
    payloadJson: {},
  });

  const claims = await Promise.all(
    Array.from({ length: 16 }, (_, index) => claimNextAgentTask(`worker-${index}`)),
  );
  const claimed = claims.filter((task) => task !== null);
  assert.equal(claimed.length, 1);
  assert.equal(claimed[0]?.attempts, 1);
});

test('expired leases can be reclaimed by a different worker identity', async () => {
  await db.delete(agentTasks);
  await db.insert(agentTasks).values({
    dedupeKey: 'expired-lease',
    taskType: 'agent_fleet_health',
    status: 'processing',
    attempts: 1,
    maxAttempts: 3,
    lockedBy: 'old-worker-instance',
    leaseExpiresAt: new Date(Date.now() - 60_000),
    payloadJson: {},
  });

  const reclaimed = await claimNextAgentTask('new-worker-instance');
  assert.equal(reclaimed?.attempts, 2);
  assert.equal(reclaimed?.lockedBy, 'new-worker-instance');
  assert.equal(reclaimed?.status, 'processing');
});

test('expired leases at the retry limit become terminal failures', async () => {
  await db.delete(agentTasks);
  await db.insert(agentTasks).values({
    dedupeKey: 'exhausted-lease',
    taskType: 'agent_fleet_health',
    status: 'processing',
    attempts: 3,
    maxAttempts: 3,
    lockedBy: 'dead-worker-instance',
    leaseExpiresAt: new Date(Date.now() - 60_000),
    payloadJson: {},
  });

  assert.equal(await claimNextAgentTask('replacement-worker'), null);
  const [row] = await db.select().from(agentTasks);
  assert.equal(row.status, 'failed');
  assert.equal(row.lockedBy, null);
});

test('worker heartbeats are upserted and excluded from business task counts', async () => {
  await db.delete(agentTasks);
  await recordWorkerHeartbeat('worker-instance-test');
  await recordWorkerHeartbeat('worker-instance-test');

  const rows = await db.select().from(agentTasks);
  assert.equal(rows.length, 1);
  const heartbeat = await getLatestWorkerHeartbeat();
  assert.equal(heartbeat?.isFresh, true);

  const queue = await getAgentTaskQueueSnapshot();
  assert.equal(queue.counts['completed'], undefined);
});

test('a worker that lost its lease cannot commit a stale task result', async () => {
  await db.delete(agentTasks);
  await db.insert(agentTasks).values({
    dedupeKey: 'stale-completion',
    taskType: 'agent_fleet_health',
    status: 'pending',
    availableAt: new Date(Date.now() - 1_000),
    payloadJson: {},
  });

  const [inserted] = await db.select().from(agentTasks);
  assert.equal(inserted.status, 'pending');
  assert.ok(inserted.availableAt.getTime() <= Date.now());
  const first = await claimNextAgentTask('first-worker');
  assert.ok(first);
  await db.update(agentTasks).set({
    leaseExpiresAt: new Date(Date.now() - 60_000),
  });
  const second = await claimNextAgentTask('second-worker');
  assert.ok(second);

  await assert.rejects(
    completeAgentTask(first.id, 'first-worker', { stale: true }),
    /lease was lost/,
  );
  await completeAgentTask(second.id, 'second-worker', { current: true });

  const [row] = await db.select().from(agentTasks);
  assert.equal(row.status, 'completed');
  assert.deepEqual(row.resultJson, { current: true });
});

test('family codes and linked student accounts are unique at database level', async () => {
  await db.delete(agentTasks);
  await db.execute(sql`INSERT INTO parent_children (family_link_code, linked_student_user_id) VALUES ('FAM-ONE', 101)`);
  await assert.rejects(
    db.execute(sql`INSERT INTO parent_children (family_link_code, linked_student_user_id) VALUES ('FAM-TWO', 101)`),
  );
  await assert.rejects(
    db.execute(sql`INSERT INTO parent_children (family_link_code, linked_student_user_id) VALUES ('FAM-ONE', 102)`),
  );
});
