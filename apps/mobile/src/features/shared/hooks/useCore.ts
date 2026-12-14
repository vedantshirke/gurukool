/** Account-wide reads used by several features. */
import { useQuery } from '@tanstack/react-query';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

export function useTutor(enabled = true) {
  const { tutor } = useRepositories();
  return useQuery({ queryKey: qk.tutor, queryFn: () => tutor.me(), enabled });
}

export function useBatches(enabled = true) {
  const { batches } = useRepositories();
  return useQuery({ queryKey: qk.batches, queryFn: () => batches.list(), enabled });
}

/** G29's switches; the reminder queues read the final-reminder switch for 10+ day wording. */
export function useReminderSettings() {
  const { settings } = useRepositories();
  return useQuery({ queryKey: qk.reminderSettings, queryFn: () => settings.reminders() });
}

export function useStudents(enabled = true) {
  const { students } = useRepositories();
  return useQuery({ queryKey: qk.students, queryFn: () => students.list(), enabled });
}
