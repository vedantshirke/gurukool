import { messageTime, type Locale } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { PaperPlaneTilt, Receipt, SealCheck, Users } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text } from '@/components/ui';
import { useReminderSettings, useTutor } from '@/features/shared/hooks/useCore';
import { colors, radius, space } from '@/theme/tokens';

import { Benefit } from '../components/Benefit';

/** G36 — You're on Pro: what changed just now, with the real reminder schedule. */
export function ProWelcomeScreen() {
  const { t, i18n } = useTranslation();
  const { name } = useLocalSearchParams<{ name?: string }>();
  const tutor = useTutor().data;
  const s = useReminderSettings().data;
  const which = s
    ? [s.feeOnDueDay && t('plan.welcome.dueDay'), s.feeAfter5Days && t('plan.welcome.after5'), s.feeAfter10Days && t('plan.welcome.after10')].filter(Boolean).join(', ')
    : '';
  const schedule = which ? t('plan.welcome.autoSub', { which, time: messageTime(s!.sendTime, i18n.language as Locale) }) : t('plan.welcome.none');
  const icon = (I: typeof Users) => <I color={colors.accentText} size={22} />;
  const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen footer={<Button label={t('plan.welcome.done')} onPress={done} />}>
      <View style={styles.hero}>
        <View style={styles.badge}>
          <SealCheck color={colors.onInk} size={36} weight="fill" />
        </View>
        <Text variant="display" accessibilityRole="header" style={styles.center}>
          {t('plan.welcome.title')}
        </Text>
        <Text color="ink2" style={styles.center}>
          {t('plan.welcome.thanks', { name: tutor?.name.split(' ')[0] ?? '' })}
        </Text>
      </View>
      <View style={styles.card}>
        <Benefit icon={icon(PaperPlaneTilt)} title={t('plan.welcome.auto')} sub={schedule} />
        <Benefit icon={icon(Users)} title={t('plan.welcome.students')} sub={name ? t('plan.welcome.studentsName', { name: name.split(' ')[0] }) : t('plan.welcome.studentsSub')} />
        <Benefit icon={icon(Receipt)} title={t('plan.welcome.receipts', { class: tutor?.className ?? '' })} sub={t('plan.welcome.receiptsSub')} />
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.replace('/settings/reminders')} style={styles.textBtn}>
        <Text variant="bodyStrong" color="accentText">
          {t('plan.welcome.review')}
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, paddingTop: space.xl },
  badge: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.xs },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
