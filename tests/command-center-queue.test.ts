import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { createPool, db } from '../src/db/index.ts';
import {
  claimNextCommandCenterJob,
  completeCommandCenterJob,
  enqueueCommandCenterJob,
  failCommandCenterJob,
  getCommandCenterJobByMission,
  renewCommandCenterJobLease,
  cancelCommandCenterJob,
  getCommandCenterWorkerStatus,
  heartbeatCommandCenterWorker,
  markCommandCenterWorkerStopped,
} from '../src/db/commandCenterService.ts';
import { commandCenterJobs } from '../src/db/schema.ts';

before(async () => {
  if (process.env.SAVIA_TEST_DATABASE !== '1' || process.env.SQL_DB_NAME !== 'savia_test') {
    throw new Error('Command Center queue tests require SAVIA_TEST_DATABASE=1 and SQL_DB_NAME=savia_test.');
  }

  await db.execute(sql`CREATE TABLE IF NOT EXISTS command_center_workers (
    worker_id TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'active',
    version TEXT NOT NULL DEFAULT 'unknown',
    started_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);

  await db.execute(sql`CREATE TABLE IF NOT EXISTS command_center_jobs (
    id TEXT PRIMARY KEY,
    mission_id TEXT NOT NULL UNIQUE,
    idempotency_key TEXT NOT NULL UNIQUE,
    requested_by_user_id INTEGER NOT NULL,
    team TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    grade_code TEXT NOT NULL DEFAULT 'CP',
    subject_code TEXT NOT NULL DEFAULT 'all',
    status TEXT NOT NULL DEFAULT 'queued',
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    available_at TIMESTAMP NOT NULL DEFAULT NOW(),
    lease_token TEXT,
    leased_by TEXT,
    lease_expires_at TIMESTAMP,
    last_error TEXT,
    result_json JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    cancelled_at TIMESTAMP
  )`);
});

after(async () => {
  await createPool().end();
});

function jobInput() {
  const id = randomUUID();
  return {
    missionId: `mission-${id}`,
    idempotencyKey: `idempotency-${id}`,
    requestedByUserId: 777,
    team: 'BUILD' as const,
    agentId: 'strategist',
    title: 'Test durable worker',
    description: 'Regression test without learner data.',
    gradeCode: 'CE2',
    subjectCode: 'francais',
    maxAttempts: 2,
  };
}

test('enqueue is idempotent and concurrent workers cannot double-claim a job', async () => {
  const input = jobInput();
  const first = await enqueueCommandCenterJob(input);
  const duplicate = await enqueueCommandCenterJob(input);
  assert.equal(first.created, true);
  assert.equal(duplicate.created, false);
  assert.equal(duplicate.job.id, first.job.id);
  const byMission = await getCommandCenterJobByMission(input.missionId);
  assert.equal(byMission?.id, first.job.id);

  const claims = await Promise.all([
    claimNextCommandCenterJob('worker-a', 120),
    claimNextCommandCenterJob('worker-b', 120),
  ]);
  const claimed = claims.filter((job) => job !== null);
  assert.equal(claimed.length, 1);
  assert.equal(claimed[0]?.id, first.job.id);

  const wrongLease = await completeCommandCenterJob(first.job.id, 'not-the-lease', { summary: 'forged' });
  assert.equal(wrongLease, false);
  assert.equal(await renewCommandCenterJobLease(first.job.id, claimed[0]!.leaseToken!, 180), true);
  assert.equal(await renewCommandCenterJobLease(first.job.id, 'stale-token', 180), false);

  const success = await completeCommandCenterJob(first.job.id, claimed[0]!.leaseToken!, {
    summary: 'Completed once',
    deliverable: 'Test output',
  });
  assert.equal(success, true);

  const [stored] = await db.select({ status: commandCenterJobs.status })
    .from(commandCenterJobs)
    .where(eq(commandCenterJobs.id, first.job.id))
    .limit(1);
  assert.equal(stored.status, 'completed');
});

test('worker lease expiry safely reclaims abandoned work with a new fencing token', async () => {
  const input = jobInput();
  const queued = await enqueueCommandCenterJob(input);
  const first = await claimNextCommandCenterJob('worker-crashed', 120);
  assert.equal(first?.id, queued.job.id);

  await db.execute(sql`
    UPDATE command_center_jobs
    SET lease_expires_at = NOW() - INTERVAL '1 second'
    WHERE id = ${queued.job.id}
  `);

  const reclaimed = await claimNextCommandCenterJob('worker-recovery', 120);
  assert.equal(reclaimed?.id, queued.job.id);
  assert.equal(reclaimed?.attempts, 2);
  assert.notEqual(reclaimed?.leaseToken, first?.leaseToken);

  const staleCompletion = await completeCommandCenterJob(queued.job.id, first!.leaseToken!, { summary: 'stale' });
  assert.equal(staleCompletion, false);
  const currentCompletion = await completeCommandCenterJob(queued.job.id, reclaimed!.leaseToken!, { summary: 'recovered' });
  assert.equal(currentCompletion, true);
});

test('retries are bounded and exhausted jobs enter dead-letter state', async () => {
  const input = jobInput();
  const queued = await enqueueCommandCenterJob(input);
  const first = await claimNextCommandCenterJob('worker-retry', 120);
  assert.equal(first?.id, queued.job.id);
  assert.equal(await failCommandCenterJob(queued.job.id, first!.leaseToken!, 'temporary model error', 0), 'requeued');

  const second = await claimNextCommandCenterJob('worker-retry', 120);
  assert.equal(second?.attempts, 2);
  assert.equal(await failCommandCenterJob(queued.job.id, second!.leaseToken!, 'second failure', 0), 'dead_letter');

  const [stored] = await db.select({ status: commandCenterJobs.status })
    .from(commandCenterJobs)
    .where(eq(commandCenterJobs.id, queued.job.id))
    .limit(1);
  assert.equal(stored.status, 'dead_letter');
});

test('queued work can be cancelled before a worker claims it', async () => {
  const queued = await enqueueCommandCenterJob(jobInput());
  assert.equal(await cancelCommandCenterJob(queued.job.id), true);
  assert.equal(await claimNextCommandCenterJob('worker-cancel', 120), null);
});

test('pending queue capacity is bounded globally and per administrator', async () => {
  const adminId = 88001;
  for (let index = 0; index < 10; index += 1) {
    await enqueueCommandCenterJob({ ...jobInput(), requestedByUserId: adminId });
  }
  await assert.rejects(
    enqueueCommandCenterJob({ ...jobInput(), requestedByUserId: adminId }),
    /Per-admin Command Center queue capacity/,
  );

  for (let index = 0; index < 90; index += 1) {
    await enqueueCommandCenterJob({ ...jobInput(), requestedByUserId: 89000 + index });
  }
  await assert.rejects(
    enqueueCommandCenterJob({ ...jobInput(), requestedByUserId: 99999 }),
    /Global Command Center queue capacity/,
  );
});

test('worker heartbeat reports online instances and records clean shutdown', async () => {
  const workerId = `test-worker-${randomUUID()}`;
  await heartbeatCommandCenterWorker(workerId, 'ci-test');
  const online = await getCommandCenterWorkerStatus(90);
  assert.equal(online.online, true);
  assert.ok(online.workers.some((worker) => worker.workerId === workerId && worker.status === 'active'));

  await markCommandCenterWorkerStopped(workerId);
  const stopped = await getCommandCenterWorkerStatus(90);
  assert.equal(stopped.workers.find((worker) => worker.workerId === workerId)?.status, 'offline');
});
