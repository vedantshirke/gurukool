import type { Tutor } from '@gurukool/shared';
import { router, type Href } from 'expo-router';

import type { Session } from '@/repositories/types';

export const ROUTES = {
  welcome: '/(onboarding)/welcome',
  signIn: '/(onboarding)/sign-in',
  otp: '/(onboarding)/otp',
  class: '/(onboarding)/class',
  upi: '/(onboarding)/upi',
  batch: '/(onboarding)/batch',
  students: '/(onboarding)/students',
  home: '/(tabs)/home',
} as const satisfies Record<string, Href>;

export type OnboardingRoute = (typeof ROUTES)[keyof typeof ROUTES];

/**
 * Where a launch (G00) or a fresh sign-in (G03) should land (spec 001 → Flow). Resume order: no tutor → G04;
 * no UPI ID and no batch yet → G05; no batch → G06; not onboarded → G07; else Home.
 */
export function nextOnboardingStep(s: { session: Session | null; tutor: Tutor | null; batchCount: number }): OnboardingRoute {
  if (!s.session) return ROUTES.welcome;
  if (!s.tutor) return ROUTES.class;
  if (s.tutor.onboardedAt) return ROUTES.home;
  if (!s.tutor.upiVpa && s.batchCount === 0) return ROUTES.upi;
  if (s.batchCount === 0) return ROUTES.batch;
  return ROUTES.students;
}

/** Makes `route` the only screen in the stack, so Back can't return to sign-in or setup (G03, G07). */
export function resetTo(route: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(route);
}
