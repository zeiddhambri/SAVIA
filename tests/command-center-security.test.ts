import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { and, eq, sql } from 'drizzle-orm';
import { claimCommandCenterMission, recordCommandCenterEvent } from '../src/db/commandCenterService.ts';
import { createPool, db } from '../src/db/index.ts';
import { auditLogs } from '../src/db/schema.ts';
import { getSelfProfileMutationError, isAiTutorAccessAllowed, isExplicitParentalConsent } from '../src/lib/profileMutationPolicy.ts';
import { CONSENT_DEFINITIONS } from '../src/db/proSpaceService.ts';

before(async () => {
  // This suite creates and writes audit rows. Refuse to run unless the caller
  // explicitly identifies the disposable CI database; never touch app data.
  if (process.env.SAVIA_TEST_DATABASE !== '1' || process.env.SQL_DB_NAME !== 'savia_test') {
    throw new Error('Security tests require SAVIA_TEST_DATABASE=1 and SQL_DB_NAME=savia_test.');
  }

  await db.execute(sql`CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);
});

after(async () => {
  await createPool().end();
});

test('parallel requests can claim a mission exactly once', async () => {
  const targetId = `mission-concurrency-regression-${randomUUID()}`;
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

test('all child-data and AI permissions default to denied until a parent opts in', () => {
  assert.equal(CONSENT_DEFINITIONS.length, 4);
  for (const consent of CONSENT_DEFINITIONS) {
    assert.equal(consent.defaultGranted, false, `Unexpected default grant for ${consent.scope}`);
  }
});

test('AI tutor authorization fails closed unless every required condition is true', () => {
  const authorized = {
    role: 'student',
    familyLinked: true,
    tutorAllowed: true,
    aiTutorConsent: true,
    dataProcessingConsent: true,
  };
  assert.equal(isAiTutorAccessAllowed(authorized), true);
  assert.equal(isAiTutorAccessAllowed({ ...authorized, role: 'parent' }), false);
  assert.equal(isAiTutorAccessAllowed({ ...authorized, familyLinked: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...authorized, tutorAllowed: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...authorized, aiTutorConsent: false }), false);
  assert.equal(isAiTutorAccessAllowed({ ...authorized, dataProcessingConsent: false }), false);
});

test('legacy and system-default consent records never count as explicit parental consent', () => {
  assert.equal(isExplicitParentalConsent({ granted: true, consentSource: 'legacy_unknown' }), false);
  assert.equal(isExplicitParentalConsent({ granted: true, consentSource: 'system_default' }), false);
  assert.equal(isExplicitParentalConsent({ granted: false, consentSource: 'parent_action' }), false);
  assert.equal(isExplicitParentalConsent({ granted: true, consentSource: 'parent_action' }), true);
});
