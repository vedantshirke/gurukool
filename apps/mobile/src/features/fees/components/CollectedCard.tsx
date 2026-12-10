import { formatRupees } from '@gurukool/shared';
import { ArrowRight } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressBar, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type Props = { collected: number; expected: number; unpaidCount: number; onReport: () => void };

/** G08 ink card: collected this month, of expected, how many parents are left, progress, link to the report. */
export function CollectedCard({ collected, expected, unpaidCount, onReport }: Props) {
  const { t } = useTranslation();
  const total = formatRupees(expected);
  const sub = unpaidCount === 0 ? t('fees.home.allPaid', { total }) : t('fees.home.ofTotal', { total, count: unpaidCount });
  return (
    <View style={styles.card}>
      <Text variant="overline" color="onInk" style={styles.dim}>
        {t('fees.home.collected')}
      </Text>
      <Text variant="amount" color="onInk" style={styles.amount}>
        {formatRupees(collected)}
      </Text>
      <Text variant="body" color="onInk" style={styles.dim}>
        {sub}
      </Text>
      <View style={styles.bar}>
        <ProgressBar value={expected ? collected / expected : 0} track="onInk" trackOpacity={0.15} label={`${t('fees.home.collected')}: ${formatRupees(collected)} / ${total}`} />
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel={t('fees.home.report')} onPress={onReport} style={styles.link}>
        <Text variant="label" color="onInk">
          {t('fees.home.report')}
        </Text>
        <ArrowRight color={colors.onInk} size={14} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.ink, borderRadius: radius.xl, padding: space.xl, gap: space.sm },
  dim: { opacity: 0.82 },
  amount: { fontSize: 32, lineHeight: 40, fontVariant: ['tabular-nums'] },
  bar: { paddingVertical: space.xs },
  // 48 dp to tap; the negative margin keeps the card's spacing as designed.
  link: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', minHeight: 48, marginVertical: -space.sm },
});
