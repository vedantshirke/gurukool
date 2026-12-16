import { beforeAll, describe, expect, it } from 'vitest';

import { as, asAnon, count, createDb, denied, newStudent, newTutor, rejects, type Db } from './harness';

let db: Db;
let A: Awaited<ReturnType<typeof newTutor>>;
let B: Awaited<ReturnType<typeof newTutor>>;
let dueB: string;
let paymentB: string;

beforeAll(async () => {
  db = await createDb({ seed: false });
  A = await newTutor(db, 'Asha');
  B = await newTutor(db, 'Bina');
  await newStudent(db, A.userId);
  await newStudent(db, B.userId);
  await as(db, A.userId, (tx) => tx.query(`select ensure_dues('2026-11')`), { commit: true });
  ({ dueB, paymentB } = await as(db, B.userId, async (tx) => {
    await tx.query(`select ensure_dues('2026-11')`);
    const d = (await tx.query<{ id: string }>('select id from dues')).rows[0]!.id;
    const p = (await tx.query<{ id: string }>(`select id from record_payment($1, 1000, 'cash', '2026-11-03')`, [d])).rows[0]!.id;
    return { dueB: d, paymentB: p };
  }, { commit: true }));
});

describe('AC-101.5 fees RLS', () => {
  it('a tutor reads only their own dues, payments and notifications', async () => {
    await as(db, A.userId, async (tx) => {
      expect(await count(tx, 'select * from dues')).toBe(1);
      expect(await count(tx, 'select * from payments')).toBe(0);
      expect(await count(tx, 'select * from notifications')).toBe(0);
      await denied(() => tx.query('select * from dues where id = $1', [dueB]));
      await denied(() => tx.query('select * from payments where id = $1', [paymentB]));
    });
  });

  it("every function refuses another tutor's due", async () => {
    await as(db, A.userId, async (tx) => {
      await tx.query(`select set_config('app.debug_claims', 'on', true)`);
      for (const sql of [
        `select record_payment($1, 1, 'cash', '2026-11-03')`,
        `select confirm_claim($1, '2026-11-03')`,
        `select reject_claim($1)`,
        `select waive_due($1)`,
        `select claim_due($1)`,
      ]) {
        await rejects(() => tx.query(sql, [dueB]), /not_found/);
      }
    });
    expect((await db.query<{ status: string }>('select status from dues where id = $1', [dueB])).rows[0]!.status).toBe('partial');
  });

  it('no direct writes to the fee tables', async () => {
    await as(db, A.userId, async (tx) => {
      const own = (await tx.query<{ id: string; student_id: string }>('select id, student_id from dues')).rows[0]!;
      await rejects(() => tx.query(`update dues set status = 'paid', amount_paid = amount, paid_at = now() where id = $1`, [own.id]), /permission denied/);
      await rejects(() => tx.query(`insert into dues (tutor_id, student_id, period, amount, due_date) values ($1, $2, '2027-01', 1, '2027-01-05')`, [A.tutorId, own.student_id]), /permission denied/);
      await rejects(() => tx.query('delete from dues'), /permission denied/);
      await rejects(() => tx.query(`insert into payments (tutor_id, due_id, amount, method, received_on, receipt_no) values ($1, $2, 1, 'cash', '2026-11-01', 'X')`, [A.tutorId, own.id]), /permission denied/);
      await rejects(() => tx.query('update notifications set read_at = now()'), /permission denied/);
      await rejects(() => tx.query('select * from receipt_counters'), /permission denied/);
    });
  });

  it('anon gets nothing', async () => {
    await asAnon(db, async (tx) => {
      await denied(() => tx.query('select * from dues'));
      await rejects(() => tx.query(`select ensure_dues('2026-11')`), /permission denied/);
      await rejects(() => tx.query('select claim_due($1)', [dueB]), /permission denied/);
    });
  });
});

describe('AC-101.6 a due can never disagree with its amounts', () => {
  it('the table checks refuse inconsistent rows, even from the owner role', async () => {
    const d = (await db.query<{ id: string }>('select id from dues where tutor_id = $1', [A.tutorId])).rows[0]!.id;
    await rejects(() => db.query(`update dues set amount_paid = amount + 1 where id = $1`, [d]), /check/);
    await rejects(() => db.query(`update dues set status = 'paid' where id = $1`, [d]), /dues_state/);
    await rejects(() => db.query(`update dues set status = 'claimed' where id = $1`, [d]), /dues_state/);
    await rejects(() => db.query(`update dues set status = 'partial' where id = $1`, [d]), /dues_state/);
    await rejects(() => db.query(`update dues set amount_paid = 100 where id = $1`, [d]), /dues_state/);
  });
});
