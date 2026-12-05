import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import { Text } from './Text';

export type ChipStatus = 'paid' | 'due' | 'overdue' | 'claimed' | 'partial' | 'waived' | 'leave' | 'holiday' | 'pro';

const TONE: Record<ChipStatus, { bg: ColorToken; fg: ColorToken }> = {
  paid: { bg: 'successSoft', fg: 'success' },
  due: { bg: 'warningSoft', fg: 'warning' },
  overdue: { bg: 'dangerSoft', fg: 'danger' },
  claimed: { bg: 'infoSoft', fg: 'info' },
  partial: { bg: 'warningSoft', fg: 'warning' },
  waived: { bg: 'paper', fg: 'ink2' },
  leave: { bg: 'accentSoft', fg: 'accentText' },
  holiday: { bg: 'paper', fg: 'ink2' },
  pro: { bg: 'accentSoft', fg: 'accentText' },
};

type Props = { status: ChipStatus; /** Overrides the default label, e.g. "Active" on G37. */ label?: string };

/** Figma "Status chip": pill, caption-medium text, colour by status. */
export function StatusChip({ status, label }: Props) {
  const { t } = useTranslation();
  const tone = TONE[status];
  return (
    <View style={[styles.chip, { backgroundColor: colors[tone.bg] }]}>
      <Text variant="label" color={tone.fg} style={styles.text}>
        {label ?? t(`status.${status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: space.md - 2, paddingVertical: 3 },
  text: { fontSize: 12, lineHeight: 16 },
});
