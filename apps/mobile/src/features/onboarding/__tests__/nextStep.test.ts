import { Tutor } from '@gurukool/shared';

import { nextOnboardingStep, ROUTES } from '../lib/nextStep';

const session = { phone: '+919890100001' };
const tutor = (p: Partial<Tutor> = {}) =>
  Tutor.parse({ id: 't1', name: 'Asha', className: 'Asha Classes', phone: session.phone, locale: 'en', plan: 'free', ...p });

describe('nextOnboardingStep (AC-001.4, AC-001.9)', () => {
  it.each([
    ['signed out', { session: null, tutor: null, batchCount: 0 }, ROUTES.welcome],
    ['new account', { session, tutor: null, batchCount: 0 }, ROUTES.class],
    ['after G04', { session, tutor: tutor(), batchCount: 0 }, ROUTES.upi],
    ['after G05', { session, tutor: tutor({ upiVpa: 'asha@ybl' }), batchCount: 0 }, ROUTES.batch],
    ['skipped UPI, made a batch', { session, tutor: tutor(), batchCount: 1 }, ROUTES.students],
    ['after G06', { session, tutor: tutor({ upiVpa: 'asha@ybl' }), batchCount: 1 }, ROUTES.students],
    ['onboarded', { session, tutor: tutor({ onboardedAt: '2026-12-04T10:00:00+05:30' }), batchCount: 0 }, ROUTES.home],
  ])('%s', (_name, input, route) => expect(nextOnboardingStep(input)).toBe(route));
});
