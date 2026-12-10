import { StyleSheet, View, type DimensionValue } from 'react-native';

import { colors, radius } from '@/theme/tokens';

/** Grey placeholder block for loading states. Hidden from screen readers. */
export function Skeleton({ height, width = '100%', r = radius.lg }: { height: number; width?: DimensionValue; r?: number }) {
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.block, { height, width, borderRadius: r }]} />;
}

const styles = StyleSheet.create({ block: { backgroundColor: colors.paper } });
