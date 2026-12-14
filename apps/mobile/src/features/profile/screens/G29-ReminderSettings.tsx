import { DEFAULT_REMINDER_SETTINGS, dueDayLabel, type Locale, type ReminderSettings } from '@gurukool/shared';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Note, Screen, Skeleton, Text, ToggleRow, TopBar } from '@/components/ui';
import { ProRemindersCard } from '@/features/monetization/components/ProCard';
import { usePlan } from '@/features/monetization/hooks/usePlan';
import { TimeField } from '@/features/shared/components/TimeField';
import { useBatches, useReminderSettings } from '@/features/shared/hooks/useCore';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useSetReminderSettings } from '../hooks/useProfile';

/** G29 — Reminder settings: what parents are told, and when. Every switch saves at once. */
export function ReminderSettingsScreen() {
  const { t, i18n } = useTranslation();
  const settings = useReminderSettings();
  const batches = useBatches();
  const save = useSetReminderSettings();
  const plan = usePlan();
  const header = <TopBar title={t('settings.reminders.title')} />;

  if (settings.isPending || batches.isPending) {
    return (
      <Screen header={header}>
        <Skeleton height={400} />
      </Screen>
    );
  }
  const s = settings.data ?? DEFAULT_REMINDER_SETTINGS;
  const set = (patch: Partial<ReminderSettings>) => save.mutate({ ...s, ...patch }, { onError: () => showToast({ message: t('settings.reminders.saveFailed'), tone: 'danger' }) });
  // The due day most batches use (students can differ; G17 sets their own).
  const days = (batches.data ?? []).filter((b) => b.active).map((b) => b.dueDay);
  const commonDay = days.sort((a, b) => days.filter((d) => d === b).length - days.filter((d) => d === a).length)[0] ?? 5;

  return (
    <Screen header={header}>
      <Text color="ink2">{t('settings.reminders.intro')}</Text>
      {plan.isPro ? <Note tone="success">{t('plan.feature.proNote')}</Note> : <ProRemindersCard />}
      <Section title={t('settings.reminders.fees')}>
        <ToggleRow title={t('settings.reminders.dueDay')} sub={t('settings.reminders.dueDaySub', { day: dueDayLabel(commonDay, i18n.language as Locale) })} value={s.feeOnDueDay} onChange={(v) => set({ feeOnDueDay: v })} />
        <ToggleRow title={t('settings.reminders.after5')} sub={t('settings.reminders.after5Sub')} value={s.feeAfter5Days} onChange={(v) => set({ feeAfter5Days: v })} />
        <ToggleRow title={t('settings.reminders.after10')} sub={t('settings.reminders.after10Sub')} value={s.feeAfter10Days} onChange={(v) => set({ feeAfter10Days: v })} />
      </Section>
      <Section title={t('settings.reminders.classes')}>
        <ToggleRow title={t('settings.reminders.beforeClass')} sub={t('settings.reminders.beforeClassSub')} value={s.beforeEachClass} onChange={(v) => set({ beforeEachClass: v })} />
        <ToggleRow title={t('settings.reminders.onChange')} sub={t('settings.reminders.onChangeSub')} value={s.onClassChange} onChange={(v) => set({ onClassChange: v })} />
      </Section>
      <Section title={t('settings.reminders.holidays')}>
        <ToggleRow title={t('settings.reminders.onHoliday')} sub={t('settings.reminders.onHolidaySub')} value={s.onHoliday} onChange={(v) => set({ onHoliday: v })} />
        <ToggleRow title={t('settings.reminders.eve')} sub={t('settings.reminders.eveSub')} value={s.holidayEve} onChange={(v) => set({ holidayEve: v })} />
      </Section>
      <Section title={t('settings.reminders.sendTime')}>
        <View style={styles.time}>
          <TimeField label={t('settings.reminders.sendTimeLabel')} value={s.sendTime} onChange={(v) => set({ sendTime: v })} />
        </View>
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="muted" accessibilityRole="header" style={styles.head}>
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  head: { paddingHorizontal: space.xs },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  time: { padding: space.lg },
});
