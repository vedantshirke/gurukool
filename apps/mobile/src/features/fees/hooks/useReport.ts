/** G13: the month's report from shared rules. */
import { monthlyReport, reportRows } from '@gurukool/shared';

import { useBatches, useStudents } from '@/features/shared/hooks/useCore';

import { useMonthDues, useMonthPayments } from './useFees';

export function useReport(period: string) {
  const dues = useMonthDues(period);
  const payments = useMonthPayments(period);
  const students = useStudents();
  const batches = useBatches();
  const isPending = dues.isPending || payments.isPending || students.isPending || batches.isPending;
  const isError = dues.isError || payments.isError || students.isError || batches.isError;
  const report =
    isPending || isError
      ? null
      : monthlyReport({ dues: dues.data ?? [], payments: payments.data ?? [], students: students.data ?? [], batches: batches.data ?? [] });
  const rows = isPending || isError ? [] : reportRows({ dues: dues.data ?? [], payments: payments.data ?? [], students: students.data ?? [], batches: batches.data ?? [] });
  return { isPending, isError, report, rows, hasDues: (dues.data?.length ?? 0) > 0 };
}
