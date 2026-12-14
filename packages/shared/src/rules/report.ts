/** Monthly report (G13). Pure: takes the month's dues and payments plus students/batches to group by batch. */
import type { Batch, Due, Payment, Student } from '../contracts';
import { daysLate } from './dues';

export type MonthlyReport = {
  expected: number;
  collected: number;
  pending: number;
  pendingCount: number;
  paidOnTime: number;
  /** Average days late across dues paid in full after their due date; null when none. */
  avgDelayDays: number | null;
  byBatch: { batchId: string; name: string; expected: number; collected: number }[];
  byMethod: { method: Payment['method']; count: number }[];
};

export function monthlyReport(input: { dues: Due[]; payments: Payment[]; students: Student[]; batches: Batch[] }): MonthlyReport {
  const dues = input.dues.filter((d) => d.status !== 'waived');
  const dueIds = new Set(dues.map((d) => d.id));
  const payments = input.payments.filter((p) => dueIds.has(p.dueId));
  const lastPaid = new Map<string, string>();
  for (const p of payments) if ((lastPaid.get(p.dueId) ?? '') < p.receivedOn) lastPaid.set(p.dueId, p.receivedOn);

  const collectedOf = (d: Due) => Math.min(d.amountPaid, d.amount);
  const expected = dues.reduce((s, d) => s + d.amount, 0);
  const collected = dues.reduce((s, d) => s + collectedOf(d), 0);
  const paidInFull = dues.filter((d) => d.status === 'paid');
  const late = paidInFull.map((d) => daysLate(d, lastPaid.get(d.id) ?? d.dueDate)).filter((n) => n > 0);

  const studentBatch = new Map(input.students.map((s) => [s.id, s.batchId]));
  const byBatch = input.batches
    .map((b) => {
      const ds = dues.filter((d) => studentBatch.get(d.studentId) === b.id);
      return { batchId: b.id, name: b.name, expected: ds.reduce((s, d) => s + d.amount, 0), collected: ds.reduce((s, d) => s + collectedOf(d), 0) };
    })
    .filter((b) => b.expected > 0);

  const methods = new Map<Payment['method'], number>();
  for (const p of payments) methods.set(p.method, (methods.get(p.method) ?? 0) + 1);

  return {
    expected,
    collected,
    pending: expected - collected,
    pendingCount: dues.filter((d) => d.status !== 'paid').length,
    paidOnTime: paidInFull.filter((d) => (lastPaid.get(d.id) ?? d.dueDate) <= d.dueDate).length,
    avgDelayDays: late.length ? Math.round(late.reduce((a, b) => a + b, 0) / late.length) : null,
    byBatch,
    byMethod: [...methods.entries()].map(([method, count]) => ({ method, count })).sort((a, b) => b.count - a.count),
  };
}

/** One row of G13's Excel download: one student's fee for the month (spec 006). Amounts in paise. */
export type ReportRow = {
  student: string;
  parent: string;
  phone: string;
  batch: string;
  period: string;
  fee: number;
  paid: number;
  status: Due['status'];
  paidOn?: string;
  method?: Payment['method'];
};

/** Rows for the month, by batch then student name; waived fees included (status says so). */
export function reportRows(input: { dues: Due[]; payments: Payment[]; students: Student[]; batches: Batch[] }): ReportRow[] {
  const rows: (ReportRow & { order: string })[] = [];
  for (const d of input.dues) {
    const s = input.students.find((x) => x.id === d.studentId);
    if (!s) continue;
    const b = input.batches.find((x) => x.id === s.batchId);
    const last = input.payments.filter((p) => p.dueId === d.id).sort((a, c) => a.receivedOn.localeCompare(c.receivedOn)).at(-1);
    rows.push({
      student: s.name,
      parent: s.parentName,
      phone: s.parentPhone,
      batch: b?.name ?? '',
      period: d.period,
      fee: d.amount,
      paid: Math.min(d.amountPaid, d.amount),
      status: d.status,
      paidOn: last?.receivedOn,
      method: last?.method,
      order: `${b?.name ?? ''}\u0000${s.name}`,
    });
  }
  return rows.sort((a, c) => a.order.localeCompare(c.order)).map(({ order: _order, ...r }) => r);
}

/** CSV that Excel opens correctly in Marathi and Hindi: UTF-8 BOM, CRLF lines, every field quoted. */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
