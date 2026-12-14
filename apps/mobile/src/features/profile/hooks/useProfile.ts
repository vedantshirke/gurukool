/** G27–G31: tutor edits, reminder switches, sign out. */
import type { ReminderSettings, Tutor } from '@gurukool/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

/** Saves tutor fields and puts the result in the cache, so messages, receipts and pay links use it at once. */
export function useUpdateTutor() {
  const { tutor } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Omit<Tutor, 'id' | 'plan'>>) => tutor.update(patch),
    onSuccess: (t) => qc.setQueryData(qk.tutor, t),
  });
}

/** Optimistic: the switch moves at once and flips back if saving fails. */
export function useSetReminderSettings() {
  const { settings } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: ReminderSettings) => settings.setReminders(s),
    onMutate: async (s) => {
      await qc.cancelQueries({ queryKey: qk.reminderSettings });
      const before = qc.getQueryData<ReminderSettings>(qk.reminderSettings);
      qc.setQueryData(qk.reminderSettings, s);
      return { before };
    },
    onError: (_e, _s, ctx) => {
      if (ctx?.before) qc.setQueryData(qk.reminderSettings, ctx.before);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['settings'] }).then(() => qc.invalidateQueries({ queryKey: ['reminders'] })),
  });
}

/** Signs out, forgets every cached query, and starts again at G00 (→ G01). */
export function useSignOut() {
  const { auth } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => auth.signOut(),
    onSuccess: () => {
      qc.clear();
      router.replace('/');
    },
  });
}
