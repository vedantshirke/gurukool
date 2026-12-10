import { formatRupees } from '@gurukool/shared';
import { CaretRight } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressBar, Text } from '@/components/ui';
import { formatSchedule } from '@/lib/schedule';
import { colors, radius, space } from '@/theme/tokens';

import type { BatchOverview } from '../hooks/useBatchAdmin';

/** G20 card: name, schedule, students · fee, % paid this month with a bar. */
export function BatchCard({ item, onPress }: { item: BatchOverview; onPress: () => void }) {
  const { t } = useTranslation();
  const { batch, students, paidShare } = item;
  const schedule = formatSchedule(batch, t);
  const meta = t('batches.list.meta', { count: students, fee: formatRupees(batch.monthlyFee) });
  const pct = paidShare == null ? null : Math.round(paidShare * 100);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[batch.name, schedule, meta, pct == null ? null : t('batches.list.paid', { pct })].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="subtitle">{batch.name}</Text>
          <Text variant="label" color="muted">
            {schedule}
          </Text>
        </View>
        <CaretRight color={colors.muted} size={18} />
      </View>
      <View style={styles.row}>
        <Text variant="label" color="ink2" style={styles.flex}>
          {meta}
        </Text>
        {pct == null ? null : (
          <Text variant="label" color={pct > 70 ? 'success' : 'warning'}>
            {t('batches.list.paid', { pct })}
          </Text>
        )}
      </View>
      {paidShare == null ? null : <ProgressBar value={paidShare} height={6} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
