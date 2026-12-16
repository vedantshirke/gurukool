/**
 * AC-101.1 — the SQL due rule (public.due_for) equals dueFor in @gurukool/shared on a grid of cases: every month
 * length incl. leap Februaries, joining on the 1st / before / on / after the due day / the last day, fees that round
 * up, down and exactly, inactive students and periods before joining.
 */
import { dueFor, type Student } from '@gurukool/shared';
import { beforeAll, describe, expect, it } from 'vitest';

import { createDb, type Db } from './harness';

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: false });
});

type Case = { fee: number; dueDay: number; joinedOn: string; active: boolean; period: string };

function grid(): Case[] {
  const cases: Case[] = [];
  const fees = [0, 1000, 50_000, 99_900, 120_000, 125_000, 133_300, 150_000, 299_900, 1_000_000];
  const months = ['2024-02', '2025-02', '2026-01', '2026-04', '2026-11', '2028-02', '2100-02'];
  for (const month of months) {
    const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
    for (const day of [1, 2, 4, 5, 6, 15, 18, 28, last]) {
      const joinedOn = `${month}-${String(Math.min(day, last)).padStart(2, '0')}`;
      for (const dueDay of [1, 5, 10, 28]) {
        for (const fee of fees) {
          cases.push({ fee, dueDay, joinedOn, active: true, period: month });
        }
        // Later and earlier months, and an inactive student.
        const next = month.endsWith('-12') ? `${Number(month.slice(0, 4)) + 1}-01` : `${month.slice(0, 5)}${String(Number(month.slice(5, 7)) + 1).padStart(2, '0')}`;
        cases.push({ fee: 120_000, dueDay, joinedOn, active: true, period: next });
        cases.push({ fee: 120_000, dueDay, joinedOn, active: true, period: '2023-12' });
        cases.push({ fee: 120_000, dueDay, joinedOn, active: false, period: month });
      }
    }
  }
  return cases;
}

const ts = (c: Case) => {
  const s = { id: 's', batchId: 'b', name: 'x', parentName: 'p', parentPhone: '+919850012345', monthlyFee: c.fee, dueDay: c.dueDay, joinedOn: c.joinedOn, active: c.active } as Student;
  const d = dueFor(s, c.period, () => 'd');
  return d ? { amount: d.amount, due_date: d.dueDate } : null;
};

describe('AC-101.1 due_for (SQL) = dueFor (TypeScript)', () => {
  it('agrees on the whole grid', async () => {
    const cases = grid();
    expect(cases.length).toBeGreaterThan(2000);
    const r = await db.query<{ i: number; amount: string | null; due_date: string | null }>(
      `select c.i, d.amount::text as amount, d.due_date::text as due_date
       from jsonb_to_recordset($1::jsonb) as c(i int, fee bigint, due_day int, joined_on date, active boolean, period text)
       left join lateral public.due_for(c.fee, c.due_day, c.joined_on, c.active, c.period) d on true
       order by c.i`,
      [JSON.stringify(cases.map((c, i) => ({ i, fee: c.fee, due_day: c.dueDay, joined_on: c.joinedOn, active: c.active, period: c.period })))],
    );
    const mismatches = cases
      .map((c, i) => {
        const row = r.rows[i]!;
        const sql = row.amount === null ? null : { amount: Number(row.amount), due_date: row.due_date };
        return { c, sql, ts: ts(c) };
      })
      .filter((x) => JSON.stringify(x.sql) !== JSON.stringify(x.ts));
    expect(mismatches.slice(0, 5)).toEqual([]);
  });

  it('the design example: ₹1,200 from 18 Nov → ₹520 due on the 18th', async () => {
    const r = await db.query<{ amount: string; due_date: string }>(`select amount::text, due_date::text from public.due_for(120000, 5, '2026-11-18', true, '2026-11')`);
    expect(r.rows[0]).toEqual({ amount: '52000', due_date: '2026-11-18' });
  });
});
