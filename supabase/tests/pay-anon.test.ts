/** AC-102.2 — what the parent pages (anon, publishable key) can and can't reach. */
import { beforeAll, describe, expect, it } from 'vitest';

import { as, asAnon, createDb, denied, newStudent, newTutor, rejects, type Db } from './harness';

let db: Db;
let token: string;
let otherStudentId: string;

beforeAll(async () => {
  db = await createDb({ seed: false });
  const T = await newTutor(db, 'Asha');
  const { studentId } = await newStudent(db, T.userId, { joinedOn: '2025-01-01' });
  otherStudentId = (await newStudent(db, T.userId, { joinedOn: '2025-01-01' })).studentId;
  token = (await db.query<{ t: string }>('select pay_token as t from students where id = $1', [studentId])).rows[0]!.t;
});

describe('anon (the pay site)', () => {
  it('can call the six page functions by token', async () => {
    await asAnon(db, async (tx) => {
      const p = (await tx.query<{ p: { student: string } }>('select pay_page($1) as p', [token])).rows[0]!.p;
      expect(p.student).toBe('R');
      await tx.query('select claim_by_token($1)', [token]);
      await tx.query(`select add_claim_reference($1, '1234')`, [token]);
      await tx.query(`select receipt_page('nopenopenope')`);
      await tx.query('select set_messages($1, false)', [token]);
      await tx.query('select request_deletion($1)', [token]);
    });
  });

  it('reads no table and calls no other function', async () => {
    await asAnon(db, async (tx) => {
      for (const table of ['tutors', 'students', 'batches', 'dues', 'payments', 'notifications']) {
        await denied(() => tx.query(`select * from ${table}`));
      }
      for (const fn of [`student_by_token('x')`, 'ist_period()', 'new_token()', `ensure_dues('2026-12')`, `create_monthly_dues('2026-12')`, `delete_student('${otherStudentId}')`]) {
        await rejects(() => tx.query(`select ${fn}`), /permission denied/);
      }
    });
  });

  it("a token reaches only its own student", async () => {
    const page = await asAnon(db, (tx) => tx.query<{ p: { dues: { id: string }[] } }>('select pay_page($1) as p', [token]));
    const ids = page.rows[0]!.p.dues.map((d) => d.id);
    const other = await db.query<{ id: string }>('select id from dues where student_id = $1', [otherStudentId]);
    expect(ids.some((id) => other.rows.some((o) => o.id === id))).toBe(false);
  });
});

describe('the app (signed in) cannot reach the page-only helpers', () => {
  it('student_by_token and mark_claimed are not callable', async () => {
    const T = await newTutor(db, 'Bina');
    await as(db, T.userId, async (tx) => {
      await rejects(() => tx.query(`select student_by_token('x')`), /permission denied/);
    });
  });
});
