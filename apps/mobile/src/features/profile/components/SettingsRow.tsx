import { CaretRight } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, space, type ColorToken } from '@/theme/tokens';

/** G27 row: icon, title, value line, chevron. */
export function SettingsRow({ icon, title, value, valueColor = 'muted', onPress, first }: { icon: ReactNode; title: string; value?: string; valueColor?: ColorToken; onPress: () => void; first?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${title}, ${value}` : title} onPress={onPress} style={[styles.row, !first && styles.border]}>
      <View style={styles.icon}>{icon}</View>
      <View style={styles.text}>
        <Text variant="bodyStrong">{title}</Text>
        {value ? (
          <Text variant="caption" color={valueColor} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
      </View>
      <CaretRight color={colors.muted} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.sm },
  border: { borderTopWidth: 1, borderTopColor: colors.line },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
