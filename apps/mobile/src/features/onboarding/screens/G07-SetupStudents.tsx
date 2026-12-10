import { router, type Href } from 'expo-router';
import { AddressBook, ClipboardText, UserPlus } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text, TopBar } from '@/components/ui';
import { space } from '@/theme/tokens';

import { OptionCard } from '../components/OptionCard';
import { Stepper } from '../components/Stepper';
import { useBatches, useCompleteOnboarding } from '../hooks/useOnboarding';
import { resetTo, ROUTES } from '../lib/nextStep';

/**
 * G07 — Add your students (step 4 of 4). Any choice — or Skip — finishes onboarding, makes Home the root, then
 * opens the chosen add-student screen on top (those screens are built in spec 003).
 */
export function SetupStudentsScreen() {
  const { t } = useTranslation();
  const batches = useBatches();
  const complete = useCompleteOnboarding();
  const batch = batches.data?.[0];

  const finish = (then?: Href) =>
    complete.mutate(undefined, {
      onSuccess: () => {
        resetTo(ROUTES.home);
        if (then) router.push(then);
      },
    });

  const withBatch = (pathname: '/import-contacts' | '/student/new', extra: Record<string, string> = {}): Href => ({
    pathname,
    params: { ...(batch ? { batchId: batch.id } : {}), ...extra },
  });

  return (
    <Screen
      header={<TopBar />}
      footer={<Button kind="ghost" label={t('onboarding.students.skip')} onPress={() => finish()} disabled={complete.isPending} />}>
      <Stepper step={4} />
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.students.title', { batch: batch?.name ?? '' })}
        </Text>
        <Text color="ink2">{t('onboarding.students.body')}</Text>
      </View>
      <View style={styles.options}>
        <OptionCard
          icon={AddressBook}
          title={t('onboarding.students.contacts')}
          sub={t('onboarding.students.contactsSub')}
          badge={t('onboarding.students.fastest')}
          highlighted
          disabled={complete.isPending}
          onPress={() => finish(withBatch('/import-contacts'))}
        />
        <OptionCard
          icon={ClipboardText}
          title={t('onboarding.students.paste')}
          sub={t('onboarding.students.pasteSub')}
          disabled={complete.isPending}
          onPress={() => finish(withBatch('/import-contacts', { source: 'paste' }))}
        />
        <OptionCard
          icon={UserPlus}
          title={t('onboarding.students.one')}
          sub={t('onboarding.students.oneSub')}
          disabled={complete.isPending}
          onPress={() => finish(withBatch('/student/new'))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  options: { gap: space.md + 2 },
});
