/** Student list (G16), detail (G19) view models and student writes (G17, G18, G19). */
import { periodOf, type Batch, type Due, type Student, type Tutor } from '@gurukool/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ChipStatus } from '@/components/ui';
import { chipFor, useMonthDues } from '@/features/fees/hooks/useFees';
import { useBatches, useStudents } from '@/features/shared/hooks/useCore';
import { FEE_KEYS, qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';
import { share } from '@/services/share';

import { welcomeMessage } from '../lib/message';
import { matchesQuery } from '../lib/search';

export type StudentRow = { student: Student; batch?: Batch; due?: Due; chip?: ChipStatus; amount?: number };

/** G16: active students by batch (in batch order), with this month's due; left students apart. */
export function useStudentList(query: string, batchId: string | null) {
  const today = clock.todayIST();
  const students = useStudents();
  const batches = useBatches();
  const dues = useMonthDues(today.slice(0, 7));
  const isPending = students.isPending || batches.isPending || dues.isPending;
  const isError = students.isError || batches.isError || dues.isError;

  const all = students.data ?? [];
  const bs = batches.data ?? [];
  const dueBy = new Map((dues.data ?? []).map((d) => [d.studentId, d]));
  const toRow = (s: Student): StudentRow => {
    const due = dueBy.get(s.id);
    return {
      student: s,
      batch: bs.find((b) => b.id === s.batchId),
      due,
      chip: due ? chipFor(due, today) : undefined,
      amount: due ? (due.status === 'paid' ? due.amount : due.amount - due.amountPaid) : undefined,
    };
  };
  const visible = all.filter((s) => matchesQuery(s, query) && (!batchId || s.batchId === batchId));
  const byName = (a: Student, b: Student) => a.name.localeCompare(b.name);
  const sections = bs
    .map((batch) => ({ batch, rows: visible.filter((s) => s.active && s.batchId === batch.id).sort(byName).map(toRow) }))
    .filter((sec) => sec.rows.length > 0);
  const orphans = visible.filter((s) => s.active && !bs.some((b) => b.id === s.batchId)).sort(byName).map(toRow);
  const left = visible.filter((s) => !s.active).sort(byName).map(toRow);

  return {
    isPending,
    isError,
    batches: bs,
    activeCount: all.filter((s) => s.active).length,
    hasAnyone: all.length > 0,
    sections,
    orphans,
    left,
    refetch: () => Promise.all([students.refetch(), batches.refetch(), dues.refetch()]),
    isRefetching: students.isRefetching || dues.isRefetching,
  };
}

/** Any change to students can change dues (new student, fee, left), so fee lists refresh too. */
function useInvalidateStudents() {
  const qc = useQueryClient();
  return () => Promise.all([qk.students, qk.batches, ...FEE_KEYS].map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] })));
}

/** The parent-page fields are set by the backend only (spec 102). */
export type NewStudent = Omit<Student, 'id' | 'active' | 'payToken' | 'parentOptedOutAt' | 'deletionRequestedAt'>;

export function useCreateStudent() {
  const { students } = useRepositories();
  const invalidate = useInvalidateStudents();
  return useMutation({ mutationFn: (input: NewStudent) => students.create(input), onSuccess: invalidate });
}

/**
 * G17's welcome message: reads the student's first due (creating that month's dues if needed), opens WhatsApp, and
 * when the message carries the first fee's pay link, logs it as that fee's due-day reminder.
 */
export function useSendWelcome() {
  const { fees, reminders } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ student, tutor }: { student: Student; tutor: Tutor }) => {
      const firstDue = (await fees.dues(periodOf(student.joinedOn))).find((d) => d.studentId === student.id);
      const { text, remindsDueId } = welcomeMessage(student, tutor, firstDue, clock.todayIST());
      await share.openWhatsApp(student.parentPhone, text);
      if (remindsDueId) await reminders.log({ dueId: remindsDueId, kind: 'feeDue', channel: 'whatsapp_manual' });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
}

/** Creates several students in order (G18). Resolves with all of them; stops at the first failure. */
export function useCreateStudents() {
  const { students } = useRepositories();
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: async (inputs: NewStudent[]) => {
      const out: Student[] = [];
      for (const input of inputs) out.push(await students.create(input));
      return out;
    },
    onSuccess: invalidate,
  });
}

/** Spec 102: delete a student with their fees, payments and notifications (the parent asked, on the pay page). */
export function useDeleteStudent(id: string) {
  const { students } = useRepositories();
  const qc = useQueryClient();
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: () => students.delete(id),
    onSuccess: () => Promise.all([invalidate(), qc.invalidateQueries({ queryKey: [...qk.notifications] })]),
  });
}

export function useUpdateStudent(id: string) {
  const { students } = useRepositories();
  const invalidate = useInvalidateStudents();
  return useMutation({ mutationFn: (patch: Partial<NewStudent> & { active?: boolean }) => students.update(id, patch), onSuccess: invalidate });
}
