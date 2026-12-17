import type { SupabaseClient } from '@supabase/supabase-js';

import { clock } from '@/services/clock';

import { createSupabaseFees, feeError, isUuid } from '../fees';

const D = '11111111-1111-4111-8111-111111111111';

/** Records rpc calls and table queries; rpc results are given per function. */
function fakeClient(rpc: Record<string, { data?: unknown; error?: { message: string } }> = {}) {
  const calls: { rpc: string; args: unknown }[] = [];
  const queries: { table: string; calls: [string, unknown[]][] }[] = [];
  const query = (table: string, rows: unknown[] = []) => {
    const q: Record<string, unknown> = {};
    const log = { table, calls: [] as [string, unknown[]][] };
    queries.push(log);
    for (const m of ['select', 'eq', 'lte', 'in', 'order']) {
      q[m] = (...a: unknown[]) => {
        log.calls.push([m, a]);
        return q;
      };
    }
    q.maybeSingle = async () => ({ data: null, error: null });
    q.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(res);
    return q;
  };
  const client = {
    rpc: async (fn: string, args: unknown) => {
      calls.push({ rpc: fn, args });
      const r = rpc[fn] ?? {};
      return { data: r.data ?? null, error: r.error ?? null };
    },
    from: (table: string) => query(table, table === 'payments' ? [{ id: 'p', tutor_id: 't', due_id: D, amount: 1000, method: 'cash', received_on: '2026-11-03', receipt_no: 'GK-2026-1001', utr_last4: null, created_at: '2026-11-03T04:30:00+00:00', dues: { period: '2026-11' } }] : []),
  };
  return { client: client as unknown as SupabaseClient, calls, queries };
}

beforeEach(() => clock.setNow('2026-11-18T04:30:00Z'));
afterEach(() => clock.reset());

describe('Supabase fees adapter (spec 101)', () => {
  it('maps database error words to the mock errors', () => {
    expect(feeError({ message: 'more_than_due' }, D)?.message).toBe('More than is due');
    expect(feeError({ message: 'not_claimed' }, D)?.message).toBe(`Due ${D} is not claimed`);
    expect(feeError({ message: 'not_found' }, D)?.message).toBe(`No due ${D}`);
    expect(feeError({ message: 'something else broke' }, D)?.message).toBe('something else broke');
    expect(feeError(null, D)).toBeNull();
  });

  it("creates the month's dues before listing; outstanding uses the app's current month", async () => {
    const { client, calls } = fakeClient();
    const fees = createSupabaseFees(client);
    await fees.dues('2026-10');
    await fees.outstanding();
    expect(calls).toEqual([
      { rpc: 'ensure_dues', args: { p_period: '2026-10' } },
      { rpc: 'ensure_dues', args: { p_period: '2026-11' } },
    ]);
  });

  it("confirming a claim dates the payment with the app's today", async () => {
    const payment = { id: 'p', tutor_id: 't', due_id: D, amount: 120000, method: 'upi', received_on: '2026-11-18', receipt_no: 'GK-2026-1001', utr_last4: '4821', created_at: '2026-11-18T04:30:00+00:00' };
    const { client, calls } = fakeClient({ confirm_claim: { data: payment } });
    const p = await createSupabaseFees(client).confirmClaim(D);
    expect(p).toMatchObject({ amount: 120000, utrLast4: '4821', receiptNo: 'GK-2026-1001' });
    expect(calls[0]).toEqual({ rpc: 'confirm_claim', args: { p_due_id: D, p_received_on: '2026-11-18' } });
  });

  it('a refused payment throws the mock error', async () => {
    const { client } = fakeClient({ record_payment: { error: { message: 'more_than_due' } } });
    await expect(createSupabaseFees(client).recordPayment(D, { amount: 1, method: 'cash', receivedOn: '2026-11-18' })).rejects.toThrow('More than is due');
  });

  it("a month's payments are one query filtered through the due's month (no id list in the URL)", async () => {
    const { client, queries } = fakeClient();
    const list = await createSupabaseFees(client).payments('2026-11');
    expect(list).toEqual([{ id: 'p', dueId: D, amount: 1000, method: 'cash', receivedOn: '2026-11-03', receiptNo: 'GK-2026-1001' }]);
    expect(queries.map((q) => q.table)).toEqual(['payments']);
    expect(queries[0]!.calls).toContainEqual(['select', ['*, dues!inner(period)']]);
    expect(queries[0]!.calls).toContainEqual(['eq', ['dues.period', '2026-11']]);
    expect(queries[0]!.calls.some(([m]) => m === 'in')).toBe(false);
  });

  it('ids that are not uuids find nothing without a query', async () => {
    const { client } = fakeClient();
    const fees = createSupabaseFees(client);
    expect(isUuid('d_1')).toBe(false);
    expect(await fees.due('nope')).toBeNull();
    expect(await fees.payment('nope')).toBeNull();
    expect(await fees.dueHistory('s1')).toEqual([]);
  });
});
