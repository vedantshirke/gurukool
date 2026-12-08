import { StyleSheet, View } from 'react-native';

import { colors, type ColorToken } from '@/theme/tokens';

type Props = { value: number; height?: number; track?: ColorToken; fill?: ColorToken; trackOpacity?: number; label?: string };

/** A rounded bar, 0–1. Decorative unless given a label (then read as a progress bar with a percentage). */
export function ProgressBar({ value, height = 8, track = 'paper', fill = 'accent', trackOpacity, label }: Props) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'progressbar' : undefined}
      accessibilityLabel={label}
      accessibilityValue={label ? { min: 0, max: 100, now: Math.round(pct * 100) } : undefined}
      style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[track], opacity: trackOpacity ?? 1, borderRadius: height / 2 }]} />
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height / 2, backgroundColor: colors[fill] }} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { alignSelf: 'stretch', overflow: 'hidden' } });
