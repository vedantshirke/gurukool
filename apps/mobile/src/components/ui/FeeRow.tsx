import { formatRupees } from '@gurukool/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, space } from '@/theme/tokens';

import { Avatar } from './Avatar';
import { StatusChip, type ChipStatus } from './StatusChip';
import { Text } from './Text';

type Props = {
  name: string;
  meta: string;
  /** Integer paise; formatted here, at the edge (CLAUDE.md rule 6). */
  amount: number;
  status: ChipStatus;
  onPress?: () => void;
};

/** Figma "Fee row": avatar, student name + class/batch, amount and status on the right. */
export function FeeRow({ name, meta, amount, status, onPress }: Props) {
  const { t } = useTranslation();
  const rupees = formatRupees(amount);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${meta}, ${rupees}, ${t(`status.${status}`)}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Avatar name={name} />
      <View style={styles.main}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" color="muted" numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <View style={styles.end}>
        <Text variant="bodyStrong" style={styles.amount}>
          {rupees}
        </Text>
        <StatusChip status={status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingVertical: space.md,
    paddingLeft: space.md,
    paddingRight: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
  },
  pressed: { opacity: 0.85 },
  main: { flex: 1, gap: 2 },
  end: { alignItems: 'flex-end', gap: space.xs },
  amount: { fontVariant: ['tabular-nums'] },
});
