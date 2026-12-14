import { formatRupees, FREE_STUDENT_LIMIT, PRICES } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Sheet, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** G34 — You've reached 15 students (sheet): shown instead of adding; nothing is lost and the form stays. */
export function PlanLimitScreen() {
  const { t } = useTranslation();
  const { name, count, left } = useLocalSearchParams<{ name?: string; count?: string; left?: string }>();
  const next = t('plan.limit.ordinal', { n: FREE_STUDENT_LIMIT + 1 });
  const body =
    count && Number(count) > 1
      ? t('plan.limit.bodyBulk', { left: Number(left ?? 0), count: Number(count) })
      : name
        ? t('plan.limit.bodyName', { limit: FREE_STUDENT_LIMIT, name: name.split(' ')[0], next })
        : t('plan.limit.body', { limit: FREE_STUDENT_LIMIT, next });
  return (
    <Sheet title={t('plan.limit.title', { limit: FREE_STUDENT_LIMIT })}>
      <Text color="ink2">{body}</Text>
      <View style={styles.chips}>
        {[t('plan.benefit.students'), t('plan.benefit.auto')].map((c) => (
          <View key={c} style={styles.chip}>
            <Text variant="label" color="accentText">
              {c}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="caption" color="muted">
        {t('plan.limit.from', { price: formatRupees(PRICES.proMonthly) })}
      </Text>
      <Button label={t('plan.limit.see')} onPress={() => router.replace({ pathname: '/paywall', params: { reason: 'limit', ...(name ? { name } : {}) } })} />
      <Button kind="secondary" label={t('plan.limit.notNow')} onPress={() => router.back()} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs },
});
