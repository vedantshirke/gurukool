/**
 * The repository contract suite against a live Supabase stack (spec 100, AC-100.6, 100.8, 100.9, 100.11).
 * Runs in CI after `supabase start` (seeded: Sunita's test number owns the designed account). Skipped without
 * SUPABASE_TEST_URL / SUPABASE_TEST_PUBLISHABLE_KEY. Test numbers and code: supabase/config.toml.
 *
 * Spec 101: SUPABASE_TEST_SERVICE_KEY (the local stack's service key, CI only — never in the app) claims dues the way
 * the parent page will, and clears Sunita's fees before each contract test so each starts from fresh dues.
 */
import { createClient } from '@supabase/supabase-js';

import { createMockStore, freshState } from '../../mock';
import { runRepositoryContract } from '../../testing/contract';
import { createSupabaseRepositories } from '../index';

const url = process.env.SUPABASE_TEST_URL;
const key = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_TEST_SERVICE_KEY;
const SUNITA = '+919822041410';
const CODE = '123456';

/** The local stack allows one code request per number per second (config.toml `max_frequency`); space them out. */
const lastRequest = new Map<string, number>();
async function throttled(phone: string) {
  const wait = (lastRequest.get(phone) ?? 0) + 1_100 - performance.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest.set(phone, performance.now());
}

function withThrottle<T extends { auth: { requestOtp(phone: string): Promise<{ resendAfterSec: number }> } }>(repos: T): T {
  const request = repos.auth.requestOtp;
  repos.auth.requestOtp = async (phone) => {
    await throttled(phone);
    return request(phone);
  };
  return repos;
}

const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

const service = () => createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } });

/** A parent's "I've paid", as the pay page's Edge Function will do it (service role). */
async function parentClaims(dueId: string) {
  const { error } = await service().rpc('claim_due', { p_due_id: dueId, p_utr_last4: '4821' });
  if (error) throw new Error(`claim_due: ${error.message}`);
}

/** Clears a tutor's fees (notifications, payments, dues, receipt numbers) so a test starts from fresh dues. */
async function clearFees(phone: string) {
  const db = service();
  const { data: tutor } = await db.from('tutors').select('id').eq('phone', phone).maybeSingle<{ id: string }>();
  if (!tutor) return;
  for (const table of ['notifications', 'payments', 'dues', 'receipt_counters']) {
    const { error } = await db.from(table).delete().eq('tutor_id', tutor.id);
    if (error) throw new Error(`clear ${table}: ${error.message}`);
  }
}

async function signedIn(phone: string) {
  const store = createMockStore(freshState());
  const repos = withThrottle(createSupabaseRepositories(newClient(), store));
  await repos.ready();
  await repos.auth.requestOtp(phone);
  await repos.auth.verifyOtp(phone, CODE);
  return { repos, store };
}

if (!url || !key || !serviceKey) {
  describe.skip('Supabase live tests (set SUPABASE_TEST_URL, SUPABASE_TEST_PUBLISHABLE_KEY and SUPABASE_TEST_SERVICE_KEY)', () => {
    it('skipped', () => {});
  });
} else {
  jest.setTimeout(30_000);

  describe('Supabase live — stack reachable', () => {
    it('a test number can request a code (raw supabase-js call)', async () => {
      await throttled(SUNITA);
      const res = await newClient().auth.signInWithOtp({ phone: SUNITA });
      expect({ error: res.error && { name: res.error.name, status: res.error.status, code: res.error.code, message: res.error.message } }).toEqual({ error: null });
    });
  });

  runRepositoryContract('supabase (hybrid, live)', async () => {
    await clearFees(SUNITA);
    const { repos, store } = await signedIn(SUNITA);
    return {
      repos,
      knownPhone: SUNITA,
      otpCode: CODE,
      markClaimed: parentClaims,
      nextPurchase: (outcome) => {
        store.state.billing.next = outcome;
      },
    };
  });

  describe('Supabase live — the designed account and a new one (AC-100.6, 100.8, 100.9)', () => {
    it("Sunita's test number lands on her designed account", async () => {
      const { repos } = await signedIn(SUNITA);
      expect((await repos.tutor.me())?.className).toBeTruthy();
      expect((await repos.batches.list()).length).toBeGreaterThanOrEqual(3);
      expect((await repos.students.list()).length).toBeGreaterThanOrEqual(7);
    });

    it('a new number onboards on the server; a new phone signing in gets it all back', async () => {
      const phone = '+919000000001';
      const first = await signedIn(phone);
      let me = await first.repos.tutor.me();
      if (!me) {
        me = await first.repos.tutor.create({ name: 'Asha Patil', className: 'Asha Classes', locale: 'mr', upiVpa: 'asha@okicici' });
        const b = await first.repos.batches.create({ name: 'Std 8 Maths', days: ['mon', 'wed'], startsAt: '18:00', endsAt: '19:00', monthlyFee: 1000_00, dueDay: 5 });
        await first.repos.students.create({ batchId: b.id, name: 'Om Patil', parentName: 'Mr. Patil', parentPhone: '+919850011111', monthlyFee: 1000_00, dueDay: 5, joinedOn: '2026-12-01' });
        await first.repos.tutor.update({ onboardedAt: '2026-12-15T10:00:00+05:30' });
      }
      await first.repos.tutor.update({ receiptAddress: 'Station Road, Satara', templates: { mr: { feeDue: '{student} {link}' } } });
      await first.repos.settings.setReminders({ ...(await first.repos.settings.reminders()), feeAfter10Days: true, sendTime: '09:00' });
      await first.repos.auth.signOut();
      expect(await first.repos.auth.session()).toBeNull();

      const again = await signedIn(phone); // another phone: new client, empty local store
      expect(await again.repos.tutor.me()).toMatchObject({ phone, className: 'Asha Classes', receiptAddress: 'Station Road, Satara' });
      expect(await again.repos.settings.reminders()).toMatchObject({ feeAfter10Days: true, sendTime: '09:00' });
      const students = await again.repos.students.list();
      expect(students.map((s) => s.name)).toContain('Om Patil');
      // Hybrid: mock fees see the server's students.
      const dues = await again.repos.fees.dues('2026-12');
      expect(dues.some((d) => students.some((s) => s.id === d.studentId))).toBe(true);
    });

    it("the server refuses another tutor's data even with its ids", async () => {
      const sunita = await signedIn(SUNITA);
      const sunitaStudent = (await sunita.repos.students.list())[0]!;
      const other = await signedIn('+919000000001');
      expect(await other.repos.students.get(sunitaStudent.id)).toBeNull();
      await expect(other.repos.students.update(sunitaStudent.id, { name: 'Hacked' })).rejects.toThrow();
    });
  });
}
