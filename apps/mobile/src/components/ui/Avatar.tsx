import { StyleSheet, View } from 'react-native';

import { colors, radius, type ColorToken } from '@/theme/tokens';

import { Text } from './Text';

type Props = { name: string; size?: number; tone?: 'accent' | 'neutral' };

const TONES: Record<NonNullable<Props['tone']>, { bg: ColorToken; fg: ColorToken }> = {
  accent: { bg: 'accentSoft', fg: 'accentText' },
  neutral: { bg: 'paper', fg: 'ink2' },
};

/** First letters of the first two words ("Aarav Deshmukh" → "AD"). Works for Devanagari names too. */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? '')
    .join('')
    .toUpperCase();
}

/** Figma "Avatar": circle with initials. Decorative — the row it sits in carries the name for screen readers. */
export function Avatar({ name, size = 40, tone = 'accent' }: Props) {
  const c = TONES[tone];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.circle, { width: size, height: size, backgroundColor: colors[c.bg] }]}>
      <Text variant="bodyStrong" color={c.fg} style={{ fontSize: Math.round(size * 0.34), lineHeight: Math.round(size * 0.46) }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
