import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { createPool, db } from '../src/db/index.ts';
import { parentChildren } from '../src/db/schema.ts';
import { linkStudentAccountToChildByFamilyCode } from '../src/db/proSpaceService.ts';

before(async () => {
  if (process.env.SAVIA_TEST_DATABASE !== '1' || process.env.SQL_DB_NAME !== 'savia_test') {
    throw new Error('Family-link security tests require SAVIA_TEST_DATABASE=1 and SQL_DB_NAME=savia_test.');
  }

  // Minimal disposable tables for exercising the real transaction and locking
  // behavior without requiring production data or a full application migration.
  await db.execute(sql`CREATE TABLE IF NOT EXISTS parent_children (
    id SERIAL PRIMARY KEY,
    parent_user_id INTEGER NOT NULL,
    linked_student_user_id INTEGER,
    family_link_code TEXT NOT NULL DEFAULT '',
    child_name TEXT NOT NULL,
    grade_code TEXT NOT NULL
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS student_profiles (
    user_id INTEGER PRIMARY KEY,
    parent_user_id INTEGER
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS class_enrollments (
    id SERIAL PRIMARY KEY,
    parent_child_id INTEGER,
    student_user_id INTEGER
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS sensitive_access_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER NOT NULL,
    actor_role TEXT NOT NULL,
    action_type TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    target_label TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS test_parent_children_family_code_uidx
    ON parent_children (family_link_code) WHERE family_link_code <> ''`);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS test_parent_children_student_uidx
    ON parent_children (linked_student_user_id) WHERE linked_student_user_id IS NOT NULL`);
});

after(async () => {
  await createPool().end();
});

async function createChild(parentUserId: number, familyLinkCode: string, linkedStudentUserId: number | null = null) {
  await db.execute(sql`
    INSERT INTO parent_children (parent_user_id, linked_student_user_id, family_link_code, child_name, grade_code)
    VALUES (${parentUserId}, ${linkedStudentUserId}, ${familyLinkCode.toUpperCase()}, 'Élève test', 'CE2')
  `);
  const [child] = await db.select({ id: parentChildren.id })
    .from(parentChildren)
    .where(eq(parentChildren.familyLinkCode, familyLinkCode.toUpperCase()))
    .limit(1);
  return child.id;
}

async function createStudent(userId: number, parentUserId: number | null) {
  await db.execute(sql`
    INSERT INTO student_profiles (user_id, parent_user_id)
    VALUES (${userId}, ${parentUserId})
    ON CONFLICT (user_id) DO UPDATE SET parent_user_id = EXCLUDED.parent_user_id
  `);
}

test('concurrent claims of one family code bind exactly one student account', async () => {
  const code = `FAM-${randomUUID()}`;
  const parentId = 91001;
  const studentA = 92001;
  const studentB = 92002;
  const childId = await createChild(parentId, code);
  await createStudent(studentA, null);
  await createStudent(studentB, null);

  const outcomes = await Promise.allSettled([
    linkStudentAccountToChildByFamilyCode(studentA, code),
    linkStudentAccountToChildByFamilyCode(studentB, code),
  ]);

  assert.equal(outcomes.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(outcomes.filter((result) => result.status === 'rejected').length, 1);

  const [child] = await db.select({ linkedStudentUserId: parentChildren.linkedStudentUserId })
    .from(parentChildren)
    .where(eq(parentChildren.id, childId))
    .limit(1);
  assert.ok([studentA, studentB].includes(child.linkedStudentUserId ?? -1));

  const logs = await db.execute(sql`
    SELECT id FROM sensitive_access_logs
    WHERE resource_type = 'parent_children' AND resource_id = ${String(childId)}
  `);
  assert.equal(logs.rows.length, 1);
});

test('family code cannot be reused and one student cannot be linked to another family record', async () => {
  const studentId = 93001;
  const firstCode = `FAM-${randomUUID()}`;
  const secondCode = `FAM-${randomUUID()}`;
  await createChild(94001, firstCode, studentId);
  await createChild(94001, secondCode);
  await createStudent(studentId, 94001);

  await assert.rejects(
    linkStudentAccountToChildByFamilyCode(studentId, secondCode),
    /déjà rattaché à un autre dossier familial/,
  );
  await assert.rejects(
    linkStudentAccountToChildByFamilyCode(93002, firstCode),
    /déjà rattaché à un autre compte élève/,
  );
});

test('a student profile already assigned to another parent cannot claim a family code', async () => {
  const code = `FAM-${randomUUID()}`;
  await createChild(95001, code);
  await createStudent(96001, 95002);

  await assert.rejects(
    linkStudentAccountToChildByFamilyCode(96001, code),
    /déjà rattaché à une autre famille/,
  );
});
