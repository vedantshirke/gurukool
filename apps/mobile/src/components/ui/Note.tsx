import { CheckCircle, Info, LockSimple } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import { Text } from './Text';

type Tone = 'info' | 'success' | 'warning' | 'accent' | 'secure';

const TONE: Record<Tone, { bg: ColorToken | null; fg: ColorToken }> = {
  info: { bg: 'infoSoft', fg: 'info' },
  success: { bg: 'successSoft', fg: 'success' },
  warning: { bg: 'warningSoft', fg: 'warning' },
  accent: { bg: 'accentSoft', fg: 'accentText' },
  /** No box: a green lock line (G05 "No KYC, no fees"). */
  secure: { bg: null, fg: 'success' },
};

/** Figma "Note": tinted box with an icon and a short sentence. */
export function Note({ children, tone = 'info' }: { children: string; tone?: Tone }) {
  const c = TONE[tone];
  const Icon = tone === 'success' ? CheckCircle : tone === 'secure' ? LockSimple : Info;
  return (
    <View style={[styles.note, c.bg ? { backgroundColor: colors[c.bg], padding: space.md } : null]}>
      <Icon color={colors[c.fg]} size={18} weight={tone === 'secure' ? 'bold' : 'regular'} />
      <Text variant={tone === 'secure' ? 'label' : 'body'} color={c.fg} style={styles.text}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm + 2, borderRadius: radius.md },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
});
