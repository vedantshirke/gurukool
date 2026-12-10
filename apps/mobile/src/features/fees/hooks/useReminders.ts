/** G10: the reminder queue and sending one reminder through the tutor's WhatsApp. */
import { reminderQueue, type ReminderKind } from '@gurukool/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';
import { share } from '@/services/share';

import { useOutstanding, useRemindedToday } from './useFees';

export function useReminderQueue() {
  const today = clock.todayIST();
  const tutor = useTutor();
  const students = useStudents();
  const outstanding = useOutstanding();
  const reminded = useRemindedToday(today);
  const isPending = tutor.isPending || students.isPending || outstanding.isPending || reminded.isPending;
  const isError = tutor.isError || students.isError || outstanding.isError || reminded.isError;
  if (isPending || isError || !tutor.data) return { isPending, isError, items: [], tutor: null, today };

  const byId = new Map((students.data ?? []).map((s) => [s.id, s]));
  const queue = reminderQueue(outstanding.data ?? [], today, new Set((reminded.data ?? []).map((r) => r.dueId)));
  const items = queue.flatMap((q) => {
    const student = byId.get(q.due.studentId);
    return student ? [{ ...q, student }] : [];
  });
  return { isPending, isError, items, tutor: tutor.data, today };
}

export type QueueEntry = ReturnType<typeof useReminderQueue>['items'][number];

/** Opens WhatsApp with the message, then logs the reminder (we can't see whether Send was pressed in WhatsApp). */
export function useSendReminder() {
  const { reminders } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ dueId, phone, text, kind }: { dueId: string; phone: string; text: string; kind: ReminderKind }) => {
      await share.openWhatsApp(phone, text);
      return reminders.log({ dueId, kind, channel: 'whatsapp_manual' });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.reminders(clock.todayIST()) }),
  });
}
