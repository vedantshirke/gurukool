/** Home (G08): how this month stands and which list each due belongs in. */
import type { Due } from '../contracts';
import { isOverdue } from './dues';

export type HomeBuckets = { needsOk: Due[]; overdue: Due[]; upcoming: Due[]; paid: Due[] };

/** Still to collect on a due (part payments count). */
export const stillDue = (d: Pick<Due, 'amount' | 'amountPaid'>) => Math.max(0, d.amount - d.amountPaid);

/**
 * Splits dues for Home. `dues` = this month's dues plus outstanding ones from earlier months (any duplicates by id
 * are ignored). Claimed (any month) → needsOk, oldest claim first. Late due/partial (any month) → overdue, most late
 * first. This month's not-yet-late due/partial → upcoming. This month's paid → paid, latest first. Waived: nowhere.
 */
export function homeBuckets(dues: Due[], today: string): HomeBuckets {
  const period = today.slice(0, 7);
  const byId = new Map(dues.map((d) => [d.id, d]));
  const all = [...byId.values()];
  const open = (d: Due) => d.status === 'due' || d.status === 'partial';
  return {
    needsOk: all.filter((d) => d.status === 'claimed').sort((a, b) => (a.claimedAt ?? '').localeCompare(b.claimedAt ?? '')),
    overdue: all.filter((d) => isOverdue(d, today)).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id)),
    upcoming: all.filter((d) => open(d) && d.period === period && !isOverdue(d, today)).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id)),
    paid: all.filter((d) => d.status === 'paid' && d.period === period).sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? '')),
  };
}

/**
 * The collected card: expected excludes waived dues; collected sums what was actually received this month on this
 * month's dues (part payments included); unpaidCount = dues not yet paid in full (claimed ones still count).
 */
export function feeSummary(monthDues: Due[]) {
  const counted = monthDues.filter((d) => d.status !== 'waived');
  const expected = counted.reduce((s, d) => s + d.amount, 0);
  const collected = counted.reduce((s, d) => s + Math.min(d.amountPaid, d.amount), 0);
  const unpaidCount = counted.filter((d) => d.status !== 'paid').length;
  return { expected, collected, unpaidCount, progress: expected ? collected / expected : 0 };
}
