import type { Batch } from '@gurukool/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text, TopBar } from '@/components/ui';
import { BatchFields, useBatchForm } from '@/features/shared/components/BatchForm';
import { space } from '@/theme/tokens';

import { Stepper } from '../components/Stepper';
import { useBatches, useCreateFirstBatch } from '../hooks/useOnboarding';
import { ROUTES } from '../lib/nextStep';

/** G06 — Create first batch (step 3 of 4): days, times, fee and due day; never creates a second batch (spec 001). */
export function SetupBatchScreen() {
  const batches = useBatches();
  if (batches.isPending) return <Screen header={<TopBar />}>{null}</Screen>;
  // Back from G07 shows the batch that already exists.
  return <FirstBatchForm existing={batches.data?.[0]} />;
}

function FirstBatchForm({ existing }: { existing?: Batch }) {
  const { t } = useTranslation();
  const create = useCreateFirstBatch();
  const form = useBatchForm(existing);
  const [formError, setFormError] = useState<string>();

  const submit = () => {
    const input = form.validate();
    if (!input) return;
    create.mutate(input, { onSuccess: () => router.push(ROUTES.students), onError: () => setFormError(t('common.errorGeneric')) });
  };

  return (
    <Screen
      header={<TopBar />}
      footer={
        <>
          {formError ? (
            <Text variant="label" color="danger">
              {formError}
            </Text>
          ) : null}
          <Button label={t('onboarding.batch.cta')} onPress={submit} loading={create.isPending} />
        </>
      }>
      <Stepper step={3} />
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.batch.title')}
        </Text>
        <Text color="ink2">{t('onboarding.batch.body')}</Text>
      </View>
      <BatchFields form={form} />
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { gap: space.sm } });
