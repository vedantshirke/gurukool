import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

/** Setup progress (G04–G07): four bars, the done ones in ink, and "Step n of 4". */
export function Stepper({ step, total = 4 }: { step: number; total?: number }) {
  const { t } = useTranslation();
  const label = t('onboarding.step', { n: step, total });
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: step }}>
      <View style={styles.bars}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i < step ? colors.ink : colors.line }]} />
        ))}
      </View>
      <Text variant="label" color="muted">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  bars: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
