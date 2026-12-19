import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { and, eq, sql } from 'drizzle-orm';
import { claimCommandCenterMission, recordCommandCenterEvent } from '../src/db/commandCenterService.ts';
import { createPool, db } from '../src/db/index.ts';
import { auditLogs } from '../src/db/schema.ts';
import { getSelfProfileMutationError, isAiTutorAccessAllowed } from '../src/lib/profileMutationPolicy.ts';

before(async () => {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);
  await db.execute(sql`TRUNCATE TABLE audit_logs RESTART IDENTITY`);
});

after(async () => {
  await createPool().end();
});

test('parallel requests can claim a mission exactly once', async () => {
  const targetId = 'mission-concurrency-regression';
  await recordCommandCenterEvent({
    actorUserId: 1,
    action: 'mission.created',
    targetId,
    details: { title: 'Concurrency test', description: 'No learner data', executionEnabled: false },
  });

  const attempts = await Promise.all(
    Array.from({ length: 16 }, (_, index) =>
      claimCommandCenterMission({ targetId, actorUserId: index + 1, agentId: 'quality' }),
    ),
  );

  assert.equal(attempts.filter((result) => result.status === 'claimed').length, 1);
  assert.equal(attempts.filter((result) => result.status === 'already_started').length, 15);

  const started = await db.select().from(auditLogs).where(and(
    eq(auditLogs.targetType, 'command_center'),
    eq(auditLogs.targetId, targetId),
    eq(auditLogs.action, 'mission.started'),
  ));
  assert.equal(started.length, 1);
});

test('self-service profile policy rejects role escalation and consent self-attestation', () => {
  assert.match(
    getSelfProfileMutationError('student', { role: 'teacher' }) ?? '',
    /validation administrative/,
  );
  assert.match(
    getSelfProfileMutationError('student', { parentalConsentVerified: true }) ?? '',
    /consentement parental/,
  );
  assert.equal(getSelfProfileMutationError('student', { gradeCode: 'CE2' }), null);
  assert.equal(getSelfProfileMutationError('student', { role: 'student' }), null);
});

test('student AI tutor access requires a family link, parent toggle and explicit consent', () => {
  const allowed = {
    role: 'student',
    familyLinked: true,
    tutorAllowed: true,
    aiTutorConsent: true,
    dataProcessingConsent: true,
  };
  assert.equal(isAiTutorAccessAllowed(allowed), true);
  assert.equal(isAiTutorAccessAllowed({ ...allowed, familyLinked: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...allowed, tutorAllowed: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...allowed, aiTutorConsent: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...allowed, dataProcessingConsent: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...allowed, role: 'parent' }), false);
});
