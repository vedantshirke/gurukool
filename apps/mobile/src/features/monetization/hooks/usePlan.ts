/**
 * The one place that decides "is this tutor Pro" and "can they add a student" (CLAUDE.md rule 8). Built from the
 * tutor (effective plan: a cancelled Pro lasts until its end date) and the student list.
 */
import { canAddStudents, effectivePlan, FREE_STUDENT_LIMIT, hasFeature, slotsLeft, type ProFeature } from '@gurukool/shared';
import { router } from 'expo-router';

import { useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { clock } from '@/services/clock';

export function usePlan() {
  const tutor = useTutor();
  const students = useStudents();
  const t = tutor.data;
  const plan = t ? effectivePlan(t, clock.now().toISOString()) : 'free';
  const activeStudents = (students.data ?? []).filter((s) => s.active).length;
  return {
    isPending: tutor.isPending || students.isPending,
    plan,
    isPro: plan === 'pro',
    limit: FREE_STUDENT_LIMIT,
    activeStudents,
    slotsLeft: slotsLeft(plan, activeStudents),
    canAddStudent: canAddStudents(plan, activeStudents, 1),
    canAdd: (n: number) => canAddStudents(plan, activeStudents, n),
    has: (feature: ProFeature) => hasFeature(plan, feature),
    /** Pro details for G27 / G37 (undefined on free). */
    period: plan === 'pro' ? t?.planPeriod : undefined,
    renewsAt: plan === 'pro' ? t?.planRenewsAt : undefined,
    cancelled: plan === 'pro' && !!t?.planCancelled,
    switchTo: plan === 'pro' ? t?.planSwitchTo : undefined,
    /** Free tutors with more active students than the plan allows (Pro ended): nothing is removed. */
    overLimit: plan === 'free' && activeStudents > FREE_STUDENT_LIMIT,
  };
}

/**
 * Wraps "add students": runs `proceed` when they fit, else opens G34 (the student-limit sheet) and doesn't.
 * `who` names the student ("Ishaan would be your 16th") or gives how many are being added at once.
 */
export function useAddGuard() {
  const plan = usePlan();
  return (who: { name?: string; count?: number }, proceed: () => void) => {
    const count = who.count ?? 1;
    if (plan.canAdd(count)) return proceed();
    router.push({
      pathname: '/plan-limit',
      params: { ...(who.name ? { name: who.name } : {}), ...(count > 1 ? { count: String(count) } : {}), left: String(plan.slotsLeft) },
    });
  };
}
