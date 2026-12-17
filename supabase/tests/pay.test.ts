/** Spec 102 — tokens, the parent page functions, opt-out, deletion. */
import { beforeAll, describe, expect, it } from 'vitest';

import { as, asAnon, count, createDb, newStudent, newTutor, rejects, type Db, type Tx } from './harness';

let db: Db;
let cur: string;
let prev: string;

type Page = {
  class: string; tutorName: string; town: string | null; upiVpa: string | null; branded: boolean; locale: string; student: string;
  optedOut: boolean; deletionRequested: boolean; latestReceiptToken: string | null;
  dues: { id: string; period: string; amount: number; paid: number; status: string }[];
};

beforeAll(async () => {
  db = await createDb({ seed: false });
  cur = (await db.query<{ p: string }>('select public.ist_period() as p')).rows[0]!.p;
  const [y, m] = cur.split('-').map(Number) as [number, number];
  prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
});

const tokenOf = async (studentId: string) => (await db.query<{ t: string }>('select pay_token as t from students where id = $1', [studentId])).rows[0]!.t;
const page = (tx: Tx | Db, token: string) => tx.query<{ p: Page | null }>('select pay_page($1) as p', [token]).then((r) => r.rows[0]!.p);

/** A tutor with UPI ID and a student who joined well before `prev`. */
async function family(name = 'Asha') {
  const T = await newTutor(db, name);
  await as(db, T.userId, (tx) => tx.query(`update tutors set upi_vpa = 'asha@okicici', town = 'Satara'`), { commit: true });
  const { studentId } = await newStudent(db, T.userId, { joinedOn: '2025-01-01' });
  return { T, studentId, token: await tokenOf(studentId) };
}

describe('AC-102.1 tokens', () => {
  it('every student and payment gets a unique 12-character token; the app cannot set them', async () => {
    const { T, studentId, token } = await family();
    expect(token).toMatch(/^[A-Za-z0-9]{12}$/);
    const tokens = new Set<string>();
    for (let i = 0; i < 200; i++) tokens.add((await db.query<{ t: string }>('select public.new_token() as t')).rows[0]!.t);
    expect([...tokens].every((t) => /^[A-Za-z0-9]{12}$/.test(t))).toBe(true);
    expect(tokens.size).toBe(200);
    await as(db, T.userId, async (tx) => {
      await rejects(() => tx.query(`update students set pay_token = 'AAAAAAAAAAAA' where id = $1`, [studentId]), /permission denied/);
      await rejects(() => tx.query(`update students set parent_opted_out_at = now() where id = $1`, [studentId]), /permission denied/);
      await rejects(() => tx.query(`update students set deletion_requested_at = now() where id = $1`, [studentId]), /permission denied/);
      await tx.query(`select ensure_dues($1)`, [cur]);
      const d = (await tx.query<{ id: string }>('select id from dues')).rows[0]!.id;
      const p = (await tx.query<{ receipt_token: string }>(`select receipt_token from record_payment($1, 1000, 'cash', '2026-12-01')`, [d])).rows[0]!;
      expect(p.receipt_token).toMatch(/^[A-Za-z0-9]{12}$/);
      // Ordinary edits still work.
      await tx.query(`update students set name = 'Riya P' where id = $1`, [studentId]);
    });
  });
});

describe('AC-102.2 pay_page', () => {
  it("shows the class, the tutor, the UPI ID and the student's open dues up to this month (creating this month's)", async () => {
    const { T, token } = await family();
    await as(db, T.userId, (tx) => tx.query('select ensure_dues($1)', [prev]), { commit: true });
    const p = (await page(db, token))!;
    expect(p).toMatchObject({ class: "Asha's Classes", tutorName: 'Asha', town: 'Satara', upiVpa: 'asha@okicici', branded: true, locale: 'en', student: 'R', optedOut: false, latestReceiptToken: null });
    expect(p.dues.map((d) => [d.period, d.amount, d.status])).toEqual([[prev, 120000, 'due'], [cur, 120000, 'due']]);
    expect(JSON.stringify(p)).not.toMatch(/\+91/);
  });

  it('leaves out paid, waived and future dues; the parent\'s language wins', async () => {
    const { T, studentId, token } = await family();
    await as(db, T.userId, async (tx) => {
      await tx.query(`update students set parent_locale = 'mr' where id = $1`, [studentId]);
      for (const per of [prev, cur, '2099-01']) await tx.query('select ensure_dues($1)', [per]);
      const d = (await tx.query<{ id: string }>('select id from dues where period = $1', [prev])).rows[0]!.id;
      await tx.query(`select record_payment($1, 120000, 'upi', '2026-12-01')`, [d]);
    }, { commit: true });
    const p = (await page(db, token))!;
    expect(p.locale).toBe('mr');
    expect(p.dues.map((d) => d.period)).toEqual([cur]);
    expect(p.latestReceiptToken).toMatch(/^[A-Za-z0-9]{12}$/);
  });

  it('an unknown token gives nothing', async () => {
    expect(await page(db, 'nopenopenope')).toBeNull();
  });

  it('a Pro tutor is unbranded', async () => {
    const { T, token } = await family('Pro');
    await db.query(`update tutors set plan = 'pro', plan_renews_at = now() + interval '30 days' where id = $1`, [T.tutorId]);
    expect((await page(db, token))!.branded).toBe(false);
  });
});

describe("AC-102.5 I've paid", () => {
  it('claims every open, unclaimed due at once; a second tap changes nothing; the reference is saved once', async () => {
    const { T, token } = await family();
    await as(db, T.userId, (tx) => tx.query('select ensure_dues($1)', [prev]), { commit: true });
    const after = (await db.query<{ p: Page }>('select claim_by_token($1) as p', [token])).rows[0]!.p;
    expect(after.dues.map((d) => d.status)).toEqual(['claimed', 'claimed']);
    await db.query('select claim_by_token($1)', [token]);
    expect(await count(db, `select * from notifications where tutor_id = $1 and kind = 'claim'`, [T.tutorId])).toBe(2);
    await db.query(`select add_claim_reference($1, '4821')`, [token]);
    await db.query(`select add_claim_reference($1, '9999')`, [token]);
    const refs = await db.query<{ r: string }>('select claim_utr_last4 as r from dues where tutor_id = $1', [T.tutorId]);
    expect(refs.rows.map((r) => r.r)).toEqual(['4821', '4821']);
    await rejects(() => db.query(`select add_claim_reference($1, '12ab')`, [token]), /bad_reference/);
    await rejects(() => db.query(`select claim_by_token('nopenopenope')`), /not_found/);
  });

  it('a part-paid due is claimed too; the tutor confirms what is left', async () => {
    const { T, token } = await family();
    const d = await as(db, T.userId, async (tx) => {
      await tx.query('select ensure_dues($1)', [cur]);
      const id = (await tx.query<{ id: string }>('select id from dues')).rows[0]!.id;
      await tx.query(`select record_payment($1, 20000, 'cash', '2026-12-01')`, [id]);
      return id;
    }, { commit: true });
    await db.query('select claim_by_token($1)', [token]);
    const p = (await as(db, T.userId, (tx) => tx.query<{ amount: number }>(`select amount from confirm_claim($1, '2026-12-17')`, [d]))).rows[0]!;
    expect(p.amount).toBe(100000);
  });
});

describe('AC-102.6 receipt_page', () => {
  it('shows the receipt for its token, nothing otherwise', async () => {
    const { T, token } = await family();
    const rt = await as(db, T.userId, async (tx) => {
      await tx.query('select ensure_dues($1)', [cur]);
      const id = (await tx.query<{ id: string }>('select id from dues')).rows[0]!.id;
      return (await tx.query<{ receipt_token: string }>(`select receipt_token from record_payment($1, 120000, 'upi', '2026-12-03')`, [id])).rows[0]!.receipt_token;
    }, { commit: true });
    const r = (await db.query<{ r: Record<string, unknown> }>('select receipt_page($1) as r', [rt])).rows[0]!.r;
    expect(r).toMatchObject({ class: "Asha's Classes", town: 'Satara', branded: true, receiptNo: 'GK-2026-1001', student: 'R', batch: 'M', period: cur, receivedOn: '2026-12-03', method: 'upi', utrLast4: null, amount: 120000, payToken: token });
    expect((await db.query<{ r: unknown }>(`select receipt_page('nopenopenope') as r`)).rows[0]!.r).toBeNull();
  });
});

describe('AC-102.7 stop messages', () => {
  it('sets and clears the opt-out, telling the tutor only when it changes', async () => {
    const { T, studentId, token } = await family();
    await db.query('select set_messages($1, false)', [token]);
    await db.query('select set_messages($1, false)', [token]);
    expect((await page(db, token))!.optedOut).toBe(true);
    await db.query('select set_messages($1, true)', [token]);
    expect((await page(db, token))!.optedOut).toBe(false);
    const kinds = await db.query<{ kind: string; student_id: string }>('select kind, student_id from notifications where tutor_id = $1 order by created_at, kind', [T.tutorId]);
    expect(kinds.rows.map((k) => k.kind).sort()).toEqual(['opt_in', 'opt_out']);
    expect(kinds.rows.every((k) => k.student_id === studentId)).toBe(true);
  });
});

describe('AC-102.8 deletion', () => {
  it('a request notifies the tutor once; delete_student removes the student, dues, payments and notifications', async () => {
    const { T, studentId, token } = await family();
    const other = await newStudent(db, T.userId, { joinedOn: '2025-01-01' });
    await as(db, T.userId, async (tx) => {
      await tx.query('select ensure_dues($1)', [cur]);
      for (const r of (await tx.query<{ id: string }>('select id from dues')).rows) await tx.query(`select record_payment($1, 1000, 'cash', '2026-12-01')`, [r.id]);
    }, { commit: true });
    await db.query('select claim_by_token($1)', [token]);
    await db.query('select request_deletion($1)', [token]);
    await db.query('select request_deletion($1)', [token]);
    expect(await count(db, `select * from notifications where kind = 'deletion_request' and student_id = $1`, [studentId])).toBe(1);
    expect((await page(db, token))!.deletionRequested).toBe(true);

    const B = await family('Other');
    await as(db, B.T.userId, async (tx) => {
      await rejects(() => tx.query('select delete_student($1)', [studentId]), /not_found/);
    });
    await as(db, T.userId, (tx) => tx.query('select delete_student($1)', [studentId]), { commit: true });
    expect(await count(db, 'select * from students where id = $1', [studentId])).toBe(0);
    expect(await count(db, 'select * from dues where student_id = $1', [studentId])).toBe(0);
    expect(await count(db, `select * from notifications where student_id = $1`, [studentId])).toBe(0);
    expect(await page(db, token)).toBeNull();
    // The other student is untouched.
    expect(await count(db, 'select * from dues where student_id = $1', [other.studentId])).toBe(1);
    expect(await count(db, 'select * from payments p join dues d on d.id = p.due_id where d.student_id = $1', [other.studentId])).toBe(1);
    await asAnon(db, async (tx) => {
      await rejects(() => tx.query('select delete_student($1)', [other.studentId]), /permission denied/);
    });
  });
});
