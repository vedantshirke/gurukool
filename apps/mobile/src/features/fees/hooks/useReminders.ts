/** G10: the reminder queue and sending one reminder through the tutor's WhatsApp. */
import { canMessage, reminderQueue, type ReminderKind } from '@gurukool/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useStudents, useReminderSettings, useTutor } from '@/features/shared/hooks/useCore';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';
import { share } from '@/services/share';

import { useOutstanding, useRemindedToday } from './useFees';

export function useReminderQueue() {
  const today = clock.todayIST();
  const tutor = useTutor();
  const settings = useReminderSettings();
  const students = useStudents();
  const outstanding = useOutstanding();
  const reminded = useRemindedToday(today);
  const isPending = tutor.isPending || students.isPending || outstanding.isPending || reminded.isPending;
  const isError = tutor.isError || students.isError || outstanding.isError || reminded.isError;
  if (isPending || isError || !tutor.data) return { isPending, isError, items: [], stopped: [], tutor: null, today };

  const byId = new Map((students.data ?? []).map((s) => [s.id, s]));
  const queue = reminderQueue(outstanding.data ?? [], today, new Set((reminded.data ?? []).map((r) => r.dueId)), settings.data);
  const all = queue.flatMap((q) => {
    const student = byId.get(q.studentId);
    return student ? [{ ...q, student }] : [];
  });
  // Spec 102: a parent who stopped Gurukool messages is never offered a send; G10 names them apart.
  const items = all.filter((e) => canMessage(e.student));
  const stopped = all.filter((e) => !canMessage(e.student));
  return { isPending, isError, items, stopped, tutor: tutor.data, today };
}

export type QueueEntry = ReturnType<typeof useReminderQueue>['items'][number];

/** Opens WhatsApp with the message, then logs one reminder per due in it (we can't see whether Send was pressed). */
export function useSendReminder() {
  const { reminders } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ dueIds, phone, text, kind }: { dueIds: string[]; phone: string; text: string; kind: ReminderKind }) => {
      await share.openWhatsApp(phone, text);
      return Promise.all(dueIds.map((dueId) => reminders.log({ dueId, kind, channel: 'whatsapp_manual' })));
    },
    // Every reminder view: today's list (G10, Home) and per-due counts (G19).
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}
