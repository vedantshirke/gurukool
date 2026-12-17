/**
 * Fees on Supabase (spec 101). Reads are plain selects (RLS: the caller's tutor only); every write is a database
 * function that keeps the due, its payments, receipt numbers and notifications consistent in one transaction.
 * Months and dates come from the app's clock, so the debug clock still works.
 */
import { rowToDue, rowToPayment, type DueRow, type PaymentRow } from '@gurukool/shared';
import type { SupabaseClient } from '@supabase/supabase-js';

import { clock } from '@/services/clock';

import type { FeeRepository } from '../types';
import { check, rows } from './result';

const OPEN = ['due', 'partial', 'claimed'];
export const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** The database's fixed error words → the same errors the mock throws. */
export function feeError(e: { message: string } | null, dueId: string): Error | null {
  if (!e) return null;
  const word = /\b(not_found|not_payable|more_than_due|not_claimed|not_claimable|not_waivable|not_allowed|bad_period)\b/.exec(e.message)?.[1];
  switch (word) {
    case 'more_than_due':
      return new Error('More than is due');
    case 'not_claimed':
      return new Error(`Due ${dueId} is not claimed`);
    case 'not_found':
      return new Error(`No due ${dueId}`);
    case 'not_payable':
      return new Error(`Due ${dueId} is already paid or waived`);
    case 'not_waivable':
      return new Error(`Due ${dueId} is paid`);
    default:
      return new Error(word ?? e.message);
  }
}

export function createSupabaseFees(client: SupabaseClient): FeeRepository {
  async function ensure(period: string) {
    check(await client.rpc('ensure_dues', { p_period: period }), 'ensure_dues');
  }
  async function call<T>(fn: string, args: Record<string, unknown>, dueId: string): Promise<T> {
    const { data, error } = await client.rpc(fn, args);
    const err = feeError(error, dueId);
    if (err) throw err;
    return data as T;
  }
  const dueList = (res: { data: unknown[] | null; error: { message: string } | null }, what: string) =>
    rows(res as { data: DueRow[] | null; error: { message: string } | null }, what).map(rowToDue);

  return {
    async dues(period) {
      await ensure(period);
      return dueList(await client.from('dues').select('*').eq('period', period).order('due_date').order('created_at').order('id'), 'dues');
    },
    async outstanding() {
      const current = clock.todayIST().slice(0, 7);
      await ensure(current);
      return dueList(
        await client.from('dues').select('*').lte('period', current).in('status', OPEN).order('due_date').order('id'),
        'outstanding',
      );
    },
    async dueHistory(studentId) {
      if (!isUuid(studentId)) return [];
      return dueList(await client.from('dues').select('*').eq('student_id', studentId).order('period', { ascending: false }), 'due history');
    },
    async confirmClaim(dueId) {
      return rowToPayment(await call<PaymentRow>('confirm_claim', { p_due_id: dueId, p_received_on: clock.todayIST() }, dueId));
    },
    async rejectClaim(dueId) {
      return rowToDue(await call<DueRow>('reject_claim', { p_due_id: dueId }, dueId));
    },
    async recordPayment(dueId, input) {
      return rowToPayment(
        await call<PaymentRow>('record_payment', { p_due_id: dueId, p_amount: input.amount, p_method: input.method, p_received_on: input.receivedOn }, dueId),
      );
    },
    async waive(dueId) {
      return rowToDue(await call<DueRow>('waive_due', { p_due_id: dueId }, dueId));
    },
    async due(id) {
      if (!isUuid(id)) return null;
      const r = check(await client.from('dues').select('*').eq('id', id).maybeSingle<DueRow>(), 'due');
      return r ? rowToDue(r) : null;
    },
    async payment(id) {
      if (!isUuid(id)) return null;
      const r = check(await client.from('payments').select('*').eq('id', id).maybeSingle<PaymentRow>(), 'payment');
      return r ? rowToPayment(r) : null;
    },
    async payments(period) {
      // One query, filtered through the due's month (an inner join), so the request stays small however many
      // students there are. The joined `dues` key is dropped by the contract parse.
      return rows(
        await client.from('payments').select('*, dues!inner(period)').eq('dues.period', period).order('created_at').order('id'),
        'payments',
      ).map((p) => rowToPayment(p as PaymentRow));
    },
    async paymentsForDue(dueId) {
      if (!isUuid(dueId)) return [];
      return rows(await client.from('payments').select('*').eq('due_id', dueId).order('created_at').order('id'), 'payments').map((p) => rowToPayment(p as PaymentRow));
    },
  };
}
