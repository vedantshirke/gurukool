import { formatRupees, PRICES } from '@gurukool/shared';
import { router } from 'expo-router';
import { Crown } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** G35 — "Automatic reminders are part of Pro" (free tutors on G29). "Keep sending them myself" hides it for this visit. */
export function ProRemindersCard() {
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Crown color={colors.accentText} size={22} weight="fill" />
        <Text variant="title" style={styles.flex}>
          {t('plan.feature.title')}
        </Text>
      </View>
      <Text color="ink2">{t('plan.feature.body')}</Text>
      <Button label={t('plan.feature.try', { price: formatRupees(PRICES.proMonthly) })} onPress={() => router.push({ pathname: '/paywall', params: { reason: 'reminders' } })} />
      <Pressable accessibilityRole="button" onPress={() => setHidden(true)} style={styles.textBtn}>
        <Text variant="bodyStrong" color="accentText">
          {t('plan.feature.keep')}
        </Text>
      </Pressable>
    </View>
  );
}

/** The small "PRO" chip next to a Pro-only action for free tutors. */
export function ProChip() {
  const { t } = useTranslation();
  return (
    <View style={styles.chip}>
      <Text variant="label" color="onInk">
        {t('plan.chip')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: colors.accentSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  chip: { backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
});
