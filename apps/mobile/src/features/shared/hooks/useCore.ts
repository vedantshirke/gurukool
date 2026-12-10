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

export function useStudents(enabled = true) {
  const { students } = useRepositories();
  return useQuery({ queryKey: qk.students, queryFn: () => students.list(), enabled });
}
