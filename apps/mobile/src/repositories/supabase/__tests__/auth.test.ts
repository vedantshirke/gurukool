import type { SupabaseClient } from '@supabase/supabase-js';

import { isAuthError } from '../../errors';
import { appPhone, createSupabaseAuth } from '../auth';

type Err = { status?: number; code?: string; message: string };

/** A Supabase client stand-in for the auth calls the adapter makes (AC-100.7). */
function fakeClient(opts: { send?: Err; verify?: (code: string) => Err | null; tutor?: boolean } = {}) {
  let session: { user: { id: string; phone: string } } | null = null;
  const client = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      signInWithOtp: async () => ({ data: {}, error: opts.send ?? null }),
      verifyOtp: async ({ phone, token }: { phone: string; token: string }) => {
        const err = opts.verify ? opts.verify(token) : token === '123456' ? null : { status: 403, code: 'otp_expired', message: 'Token has expired or is invalid' };
        if (err) return { data: { user: null, session: null }, error: err };
        session = { user: { id: 'u1', phone: phone.slice(1) } };
        return { data: { user: session.user, session }, error: null };
      },
      signOut: async () => {
        session = null;
        return { error: null };
      },
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: opts.tutor ? { id: 't1' } : null, error: null }) }) }) }),
  };
  return client as unknown as SupabaseClient;
}

const code = (p: Promise<unknown>) => p.then(() => 'ok', (e: unknown) => (isAuthError(e) ? e.code : 'other'));
const PHONE = '+919000000001';

describe('Supabase auth adapter (spec 100)', () => {
  it('maps the phone Supabase stores (no "+") to the app format', () => {
    expect(appPhone('919822041410')).toBe('+919822041410');
    expect(appPhone(undefined)).toBeNull();
  });

  it('signs in, reports a new account, and signs out (clearing this phone)', async () => {
    const onSignedOut = jest.fn();
    const auth = createSupabaseAuth(fakeClient(), { onSignedOut });
    expect(await auth.requestOtp(PHONE)).toEqual({ resendAfterSec: 30 });
    expect(await auth.verifyOtp(PHONE, '123456')).toEqual({ isNewAccount: true });
    expect(await auth.session()).toEqual({ phone: PHONE });
    await auth.signOut();
    expect(await auth.session()).toBeNull();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });

  it('an existing tutor row means a returning account', async () => {
    const auth = createSupabaseAuth(fakeClient({ tutor: true }), { onSignedOut: () => {} });
    await auth.requestOtp(PHONE);
    expect(await auth.verifyOtp(PHONE, '123456')).toEqual({ isNewAccount: false });
  });

  it('AC-100.7 wrong code, then locked on the fifth; a new request unlocks', async () => {
    const auth = createSupabaseAuth(fakeClient(), { onSignedOut: () => {} });
    expect(await code(auth.verifyOtp(PHONE, '123456'))).toBe('no_request');
    await auth.requestOtp(PHONE);
    for (let i = 0; i < 4; i++) expect(await code(auth.verifyOtp(PHONE, '000000'))).toBe('wrong_code');
    expect(await code(auth.verifyOtp(PHONE, '000000'))).toBe('too_many');
    expect(await code(auth.verifyOtp(PHONE, '123456'))).toBe('too_many');
    await auth.requestOtp(PHONE);
    expect(await code(auth.verifyOtp(PHONE, '123456'))).toBe('ok');
  });

  it('rate limits become too_many; other send failures are rethrown (G02 sendFailed)', async () => {
    const limited = createSupabaseAuth(fakeClient({ send: { status: 429, code: 'over_sms_send_rate_limit', message: 'slow down' } }), { onSignedOut: () => {} });
    expect(await code(limited.requestOtp(PHONE))).toBe('too_many');
    const down = createSupabaseAuth(fakeClient({ send: { status: 500, message: 'unexpected_failure' } }), { onSignedOut: () => {} });
    expect(await code(down.requestOtp(PHONE))).toBe('other');
    const verifyLimited = createSupabaseAuth(fakeClient({ verify: () => ({ status: 429, code: 'over_request_rate_limit', message: 'x' }) }), { onSignedOut: () => {} });
    await verifyLimited.requestOtp(PHONE);
    expect(await code(verifyLimited.verifyOtp(PHONE, '123456'))).toBe('too_many');
  });

  it('rejects a malformed number before calling Supabase', async () => {
    const auth = createSupabaseAuth(fakeClient(), { onSignedOut: () => {} });
    await expect(auth.requestOtp('98220')).rejects.toThrow();
  });
});
