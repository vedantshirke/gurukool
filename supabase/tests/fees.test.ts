import { beforeAll, describe, expect, it } from 'vitest';

import { as, asService, count, createDb, newStudent, newTutor, rejects, type Db, type Tx } from './harness';

let db: Db;
let A: Awaited<ReturnType<typeof newTutor>>;

beforeAll(async () => {
  db = await createDb({ seed: false });
  await db.query(`insert into dev_flags (name) values ('debug_claims')`);
  A = await newTutor(db, 'Asha');
});

type DueRow = { id: string; student_id: string; amount: number; amount_paid: number; status: string; due_date: string; claimed_at: string | null; claim_utr_last4: string | null; paid_at: string | null };
type PayRow = { id: string; amount: number; method: string; receipt_no: string; utr_last4: string | null; received_on: string };

const dues = async (tx: Tx, period: string) => {
  await tx.query('select ensure_dues($1)', [period]);
  return (await tx.query<DueRow>('select * from dues where period = $1 order by student_id', [period])).rows;
};
const pay = async (tx: Tx, dueId: string, amount: number, on = '2026-11-10') =>
  (await tx.query<PayRow>('select * from record_payment($1, $2, $3, $4)', [dueId, amount, 'cash', on])).rows[0]!;
/** A parent's claim, as a tutor on a dev project (the debug_claims flag is set in beforeAll). */
const claim = async (tx: Tx, dueId: string, utr = '4821') => {
  return (await tx.query<DueRow>('select * from claim_due($1, $2)', [dueId, utr])).rows[0]!;
};

describe('AC-101.2 ensure_dues', () => {
  it('one due per active, joined student per month; idempotent; none for a student who left', async () => {
    const T = await newTutor(db, 'Ensure');
    const s1 = await newStudent(db, T.userId, { joinedOn: '2026-09-01' });
    await newStudent(db, T.userId, { joinedOn: '2026-11-18' }); // joins after the due day: prorated
    await newStudent(db, T.userId, { joinedOn: '2026-12-02' }); // not joined in November
    await newStudent(db, T.userId, { active: false }); // left
    await as(db, T.userId, async (tx) => {
      const nov = await dues(tx, '2026-11');
      expect(nov).toHaveLength(2);
      expect(nov.map((d) => Number(d.amount)).sort((a, b) => a - b)).toEqual([52000, 120000]);
      expect(nov.find((d) => Number(d.amount) === 52000)?.due_date).toBe('2026-11-18');
      expect(nov.find((d) => d.student_id === s1.studentId)?.due_date).toBe('2026-11-05');
      await tx.query('select ensure_dues($1)', ['2026-11']);
      expect(await count(tx, `select * from dues where period = '2026-11'`)).toBe(2);
      await rejects(() => tx.query(`select ensure_dues('2026-13')`), /bad_period/);
    });
  });

  it('two calls at once still create one due each', async () => {
    const T = await newTutor(db, 'Race');
    await newStudent(db, T.userId);
    await Promise.all([1, 2, 3].map(() => as(db, T.userId, (tx) => tx.query(`select ensure_dues('2026-10')`), { commit: true })));
    expect(await count(db, `select * from dues where tutor_id = $1 and period = '2026-10'`, [T.tutorId])).toBe(1);
  });

  it("only the caller's students; nothing without a tutor row", async () => {
    const B = await newTutor(db, 'Other');
    await newStudent(db, B.userId);
    await as(db, A.userId, (tx) => tx.query(`select ensure_dues('2026-08')`), { commit: true });
    expect(await count(db, `select * from dues where tutor_id = $1 and period = '2026-08'`, [B.tutorId])).toBe(0);
  });

  it('a later fee change leaves existing dues alone', async () => {
    const T = await newTutor(db, 'Fee');
    const { studentId } = await newStudent(db, T.userId, { fee: 100000 });
    await as(db, T.userId, async (tx) => {
      await dues(tx, '2026-11');
      await tx.query('update students set monthly_fee = 150000 where id = $1', [studentId]);
      expect(Number((await dues(tx, '2026-11'))[0]!.amount)).toBe(100000);
      expect(Number((await dues(tx, '2026-12'))[0]!.amount)).toBe(150000);
    });
  });
});

describe('AC-101.3 record_payment', () => {
  it('partial then paid, receipt numbers per tutor and year, a notification each', async () => {
    const T = await newTutor(db, 'Pay');
    await newStudent(db, T.userId);
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d, e] = await dues(tx, '2026-11');
      const p1 = await pay(tx, d!.id, 50000);
      expect(p1.receipt_no).toBe('GK-2026-1001');
      let now = (await tx.query<DueRow>('select * from dues where id = $1', [d!.id])).rows[0]!;
      expect(now).toMatchObject({ status: 'partial', amount_paid: 50000, paid_at: null });
      const p2 = await pay(tx, d!.id, 70000);
      expect(p2.receipt_no).toBe('GK-2026-1002');
      now = (await tx.query<DueRow>('select * from dues where id = $1', [d!.id])).rows[0]!;
      expect(now.status).toBe('paid');
      expect(now.paid_at).not.toBeNull();
      expect((await pay(tx, e!.id, 1000, '2027-01-02')).receipt_no).toBe('GK-2027-1001');
      expect(await count(tx, `select * from notifications where kind = 'payment'`)).toBe(3);
    });
  });

  it('refuses more than is left, nothing, and paying a paid or waived due', async () => {
    const T = await newTutor(db, 'Refuse');
    await newStudent(db, T.userId);
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d, e] = await dues(tx, '2026-11');
      await rejects(() => pay(tx, d!.id, 120001), /more_than_due/);
      await rejects(() => pay(tx, d!.id, 0), /more_than_due/);
      await pay(tx, d!.id, 120000);
      await rejects(() => pay(tx, d!.id, 1), /not_payable/);
      await tx.query('select waive_due($1)', [e!.id]);
      await rejects(() => pay(tx, e!.id, 1), /not_payable/);
      await rejects(() => tx.query('select waive_due($1)', [d!.id]), /not_waivable/);
      // Refused payments used no receipt number.
      expect((await pay(tx, (await dues(tx, '2026-12'))[0]!.id, 1000)).receipt_no).toBe('GK-2026-1002');
    });
  });

  it('concurrent payments get distinct receipt numbers', async () => {
    const T = await newTutor(db, 'Concurrent');
    for (let i = 0; i < 4; i++) await newStudent(db, T.userId);
    const ids = await as(db, T.userId, async (tx) => (await dues(tx, '2026-11')).map((d) => d.id), { commit: true });
    await Promise.all(ids.map((id) => as(db, T.userId, (tx) => pay(tx, id, 1000), { commit: true })));
    const r = await db.query<{ receipt_no: string }>('select receipt_no from payments where tutor_id = $1 order by receipt_no', [T.tutorId]);
    expect(r.rows.map((x) => x.receipt_no)).toEqual(['GK-2026-1001', 'GK-2026-1002', 'GK-2026-1003', 'GK-2026-1004']);
  });
});

describe('AC-101.4 claims', () => {
  it('claim → confirm pays the rest by UPI with the last 4 digits', async () => {
    const T = await newTutor(db, 'Claim');
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d] = await dues(tx, '2026-11');
      await pay(tx, d!.id, 20000);
      const c = await claim(tx, d!.id);
      expect(c).toMatchObject({ status: 'claimed', claim_utr_last4: '4821' });
      expect(c.claimed_at).not.toBeNull();
      expect(await count(tx, `select * from notifications where kind = 'claim' and due_id = $1`, [d!.id])).toBe(1);
      const p = (await tx.query<PayRow>(`select * from confirm_claim($1, '2026-11-20')`, [d!.id])).rows[0]!;
      expect(p).toMatchObject({ amount: 100000, method: 'upi', utr_last4: '4821', received_on: '2026-11-20' });
      expect((await tx.query<DueRow>('select * from dues where id = $1', [d!.id])).rows[0]!.status).toBe('paid');
      await rejects(() => tx.query(`select confirm_claim($1, '2026-11-20')`, [d!.id]), /not_claimed/);
      await rejects(() => claim(tx, d!.id), /not_claimable/);
    });
  });

  it('a second "I\'ve paid" changes nothing: one notification, the first claim time', async () => {
    const T = await newTutor(db, 'Twice');
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d] = await dues(tx, '2026-11');
      const first = await claim(tx, d!.id, '1111');
      const again = await claim(tx, d!.id, '2222');
      expect(again).toMatchObject({ status: 'claimed', claimed_at: first.claimed_at, claim_utr_last4: '1111' });
      expect(await count(tx, `select * from notifications where kind = 'claim' and due_id = $1`, [d!.id])).toBe(1);
    });
  });

  it('reject → due (or partial), claim cleared; only a claimed due can be rejected', async () => {
    const T = await newTutor(db, 'Reject');
    await newStudent(db, T.userId);
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d, e] = await dues(tx, '2026-11');
      await rejects(() => tx.query('select reject_claim($1)', [d!.id]), /not_claimed/);
      await claim(tx, d!.id);
      const r = (await tx.query<DueRow>('select * from reject_claim($1)', [d!.id])).rows[0]!;
      expect(r).toMatchObject({ status: 'due', claimed_at: null, claim_utr_last4: null });
      await pay(tx, e!.id, 10000);
      await claim(tx, e!.id);
      expect((await tx.query<DueRow>('select * from reject_claim($1)', [e!.id])).rows[0]!.status).toBe('partial');
    });
  });

  it('claim_due: service role yes; a tutor only with the debug_claims dev flag; anon never', async () => {
    const T = await newTutor(db, 'Who');
    await newStudent(db, T.userId);
    const id = await as(db, T.userId, async (tx) => (await dues(tx, '2026-11'))[0]!.id, { commit: true });
    await db.query(`delete from dev_flags`);
    await as(db, T.userId, async (tx) => {
      await rejects(() => tx.query('select claim_due($1)', [id]), /not_allowed/);
      await rejects(() => tx.query(`insert into dev_flags (name) values ('debug_claims')`), /permission denied/);
    });
    await db.query(`insert into dev_flags (name) values ('debug_claims')`);
    const r = await asService(db, (tx) => tx.query<DueRow>(`select * from claim_due($1, '1234')`, [id]), { commit: false });
    expect(r.rows[0]!.status).toBe('claimed');
    await rejects(() => asService(db, (tx) => tx.query(`select claim_due(gen_random_uuid())`), { commit: false }), /not_found/);
  });

  it('notifications: newest first, marked read once', async () => {
    const T = await newTutor(db, 'Notes');
    await newStudent(db, T.userId);
    await as(db, T.userId, async (tx) => {
      const [d] = await dues(tx, '2026-11');
      await claim(tx, d!.id);
      await tx.query(`select confirm_claim($1, '2026-11-20')`, [d!.id]);
      expect(await count(tx, 'select * from notifications where read_at is null')).toBe(2);
      await tx.query('select mark_notifications_read()');
      expect(await count(tx, 'select * from notifications where read_at is null')).toBe(0);
    });
  });
});

describe('AC-101.7 create_monthly_dues', () => {
  it("creates every tutor's dues for the month (service role only)", async () => {
    const T1 = await newTutor(db, 'Cron1');
    const T2 = await newTutor(db, 'Cron2');
    await newStudent(db, T1.userId);
    await newStudent(db, T2.userId);
    await asService(db, (tx) => tx.query(`select create_monthly_dues('2027-03')`));
    expect(await count(db, `select * from dues where period = '2027-03' and tutor_id in ($1, $2)`, [T1.tutorId, T2.tutorId])).toBe(2);
    await as(db, T1.userId, async (tx) => {
      await rejects(() => tx.query(`select create_monthly_dues('2027-04')`), /permission denied/);
    });
  });
});
