/**
 * Phone sign-in on Supabase Auth (spec 100). Until real SMS (T-16), only the test numbers in supabase/config.toml and
 * the hosted project's dashboard can sign in; they take a fixed code and nothing is sent.
 * Supabase stores phones without "+"; the app uses "+91XXXXXXXXXX" everywhere.
 */
import { Phone } from '@gurukool/shared';
import type { AuthError as SupabaseAuthError, SupabaseClient } from '@supabase/supabase-js';

import { AuthError } from '../errors';
import type { AuthRepository } from '../types';
import { check } from './result';

/** Same as the mock: the G03 resend timer and five tries per code. */
export const OTP_RESEND_AFTER_SEC = 30;
export const OTP_MAX_ATTEMPTS = 5;

const RATE_LIMITED = new Set(['over_sms_send_rate_limit', 'over_request_rate_limit']);
const WRONG_CODE = new Set(['otp_expired', 'invalid_credentials', 'otp_disabled']);

const isRateLimit = (e: SupabaseAuthError) => e.status === 429 || RATE_LIMITED.has(e.code ?? '');

export const appPhone = (authPhone: string | undefined | null) => (authPhone ? `+${authPhone.replace(/^\+/, '')}` : null);

export function createSupabaseAuth(client: SupabaseClient, deps: { onSignedOut: () => void }): AuthRepository {
  /** The code requested in this app session (Supabase doesn't say how many tries are left). */
  let pending: { phone: string; attempts: number } | null = null;

  return {
    async session() {
      const { session } = check(await client.auth.getSession(), 'getSession');
      const phone = appPhone(session?.user.phone);
      return phone ? { phone } : null;
    },

    async requestOtp(phone) {
      Phone.parse(phone);
      const { error } = await client.auth.signInWithOtp({ phone, options: { channel: 'sms' } });
      if (error) {
        if (isRateLimit(error)) throw new AuthError('too_many');
        throw error;
      }
      pending = { phone, attempts: 0 };
      return { resendAfterSec: OTP_RESEND_AFTER_SEC };
    },

    async verifyOtp(phone, code) {
      if (!pending || pending.phone !== phone) throw new AuthError('no_request');
      if (pending.attempts >= OTP_MAX_ATTEMPTS) throw new AuthError('too_many');
      const { data, error } = await client.auth.verifyOtp({ phone, token: code, type: 'sms' });
      if (error) {
        if (isRateLimit(error)) throw new AuthError('too_many');
        if (WRONG_CODE.has(error.code ?? '') || (error.status !== undefined && error.status >= 400 && error.status < 500)) {
          pending.attempts += 1;
          throw new AuthError(pending.attempts >= OTP_MAX_ATTEMPTS ? 'too_many' : 'wrong_code');
        }
        throw error;
      }
      pending = null;
      const userId = data.user?.id;
      if (!userId) throw new Error('verifyOtp returned no user');
      const existing = check(await client.from('tutors').select('id').eq('user_id', userId).maybeSingle(), 'tutor lookup');
      return { isNewAccount: !existing };
    },

    async signOut() {
      pending = null;
      // `local` clears this phone's session even when the server can't be reached.
      await client.auth.signOut({ scope: 'local' });
      deps.onSignedOut();
    },
  };
}
