import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';

import { StudentForm } from '../components/StudentForm';

function Loading({ title }: { title: string }) {
  return (
    <Screen header={<TopBar title={title} />}>
      <Skeleton height={400} />
    </Screen>
  );
}

/** G17 — Add student (`/student/new?batchId=`). */
export function AddStudentScreen() {
  const { t } = useTranslation();
  const { batchId } = useLocalSearchParams<{ batchId?: string }>();
  const tutor = useTutor();
  const batches = useBatches();
  if (tutor.isPending || batches.isPending || !tutor.data) return <Loading title={t('students.form.newTitle')} />;
  return <StudentForm tutor={tutor.data} batches={batches.data ?? []} batchId={batchId} />;
}

/** G17 — Edit student (`/student/[id]/edit`). */
export function EditStudentScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const tutor = useTutor();
  const batches = useBatches();
  const students = useStudents();
  if (tutor.isPending || batches.isPending || students.isPending || !tutor.data) return <Loading title={t('students.form.editTitle')} />;
  const student = students.data?.find((s) => s.id === id);
  if (!student) {
    return (
      <Screen header={<TopBar title={t('students.form.editTitle')} />}>
        <Text>{t('common.notFound')}</Text>
      </Screen>
    );
  }
  return <StudentForm tutor={tutor.data} batches={batches.data ?? []} student={student} />;
}
