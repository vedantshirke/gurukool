import { readFileSync } from 'node:fs';

import { designedSeed, rowToBatch, rowToStudent, rowToTutor, type BatchRow, type StudentRow, type TutorRow } from '@gurukool/shared';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildSeedSql, SEED_IDS, SEED_SQL_PATH, SEED_USER_ID } from '../scripts/seed-data';
import { as, createDb, type Db } from './harness';

let db: Db;
/** Rows as PostgREST would return them (row_to_json formats dates and timestamps the same way). */
const rows = async <T>(sql: string) => (await db.query<{ r: T }>(`select row_to_json(t) as r from (${sql}) t`)).rows.map((x) => x.r);
const byMockId = (id: string) => SEED_IDS[id]!;

beforeAll(async () => {
  db = await createDb();
});

describe('AC-100.1 seed', () => {
  it('seed.sql is the generator output (run `npm run db:seed:gen` after changing the designed seed)', () => {
    expect(readFileSync(SEED_SQL_PATH, 'utf8')).toBe(buildSeedSql());
  });

  it('every seeded row maps to a valid contract equal to the mock seed (ids aside)', async () => {
    const seed = designedSeed();
    const [tutor] = await rows<TutorRow>('select * from tutors');
    expect(rowToTutor(tutor!)).toEqual({ ...seed.tutor, id: byMockId(seed.tutor.id), onboardedAt: '2026-06-01T04:30:00+00:00' });

    const batches = (await rows<BatchRow>('select * from batches order by id')).map(rowToBatch);
    expect(batches).toEqual(seed.batches.map((b) => ({ ...b, id: byMockId(b.id) })));

    const students = (await rows<StudentRow>('select * from students order by id')).map(rowToStudent);
    expect(students).toEqual(seed.students.map((s) => ({ ...s, id: byMockId(s.id), batchId: byMockId(s.batchId) })));
  });

  it("Sunita's test number owns the designed account", async () => {
    const r = await db.query<{ phone: string }>('select phone from auth.users where id = $1', [SEED_USER_ID]);
    expect(r.rows[0]!.phone).toBe(designedSeed().tutor.phone.slice(1));
    await as(db, SEED_USER_ID, async (tx) => {
      const n = await tx.query<{ n: number }>('select count(*)::int as n from students');
      expect(n.rows[0]!.n).toBe(7);
    });
  });
});
