import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** A benefit row on G33 / G36: icon, title, one line under it. */
export function Benefit({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${title}. ${sub}`}>
      <View style={styles.icon}>{icon}</View>
      <View style={styles.text}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color="muted">
          {sub}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 },
  icon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
