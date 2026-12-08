import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, space, type ColorToken } from '@/theme/tokens';

/** G13 stat tile: overline label, big value, small note. */
export function StatCard({ label, value, sub, valueColor = 'ink', subColor = 'muted' }: { label: string; value: string; sub: string; valueColor?: ColorToken; subColor?: ColorToken }) {
  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}: ${value}. ${sub}`}>
      <Text variant="overline" color="muted">
        {label}
      </Text>
      <Text variant="amount" color={valueColor} style={styles.value}>
        {value}
      </Text>
      <Text variant="caption" color={subColor}>
        {sub}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: 2 },
  value: { fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
});
