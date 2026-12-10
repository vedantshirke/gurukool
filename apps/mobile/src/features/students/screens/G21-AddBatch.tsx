import type { Batch } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Note, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { BatchFields, useBatchForm } from '@/features/shared/components/BatchForm';
import { useBatches } from '@/features/shared/hooks/useCore';
import { showToast } from '@/stores/toast';

import { useSaveBatch } from '../hooks/useBatchAdmin';

/** G21 — New batch. */
export function AddBatchScreen() {
  return <BatchEditor />;
}

/** G21 — Edit batch (`/batches/[id]`). Students keep their own fee and due day. */
export function EditBatchScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const batches = useBatches();
  const batch = batches.data?.find((b) => b.id === id);
  if (batches.isPending) {
    return (
      <Screen header={<TopBar title={t('batches.form.editTitle')} />}>
        <Skeleton height={320} />
      </Screen>
    );
  }
  if (!batch) {
    return (
      <Screen header={<TopBar title={t('batches.form.editTitle')} />}>
        <Text>{t('common.notFound')}</Text>
      </Screen>
    );
  }
  return <BatchEditor batch={batch} />;
}

function BatchEditor({ batch }: { batch?: Batch }) {
  const { t } = useTranslation();
  const form = useBatchForm(batch);
  const save = useSaveBatch(batch?.id);
  const [error, setError] = useState<string>();
  const submit = () => {
    const input = form.validate();
    if (!input) return;
    save.mutate(input, {
      onSuccess: () => {
        router.back();
        showToast({ message: t(batch ? 'batches.form.updated' : 'batches.form.saved') });
      },
      onError: () => setError(t('common.errorGeneric')),
    });
  };
  return (
    <Screen
      header={<TopBar title={t(batch ? 'batches.form.editTitle' : 'batches.form.newTitle')} />}
      footer={
        <>
          {error ? (
            <Text variant="label" color="danger">
              {error}
            </Text>
          ) : null}
          <Button label={t(batch ? 'batches.form.saveChanges' : 'batches.form.save')} onPress={submit} loading={save.isPending} />
        </>
      }>
      <BatchFields form={form} withSubject />
      <Note>{t(batch ? 'batches.form.editNote' : 'batches.form.note')}</Note>
    </Screen>
  );
}
