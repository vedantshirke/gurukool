import type { Attendance } from '@gurukool/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import { Avatar } from './Avatar';
import { StatusChip } from './StatusChip';
import { Text } from './Text';

export type Mark = Attendance['mark'];

type Props = { name: string; meta: string; mark: Mark; onChange?: (mark: Mark) => void };

/**
 * Figma "Attendance row": P / A toggles. A student on leave shows the "On leave" chip instead of toggles —
 * leave days are never counted as absent (product rule).
 */
export function AttendanceRow({ name, meta, mark, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Avatar name={name} />
      <View style={styles.main}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" color="muted" numberOfLines={1}>
          {meta}
        </Text>
      </View>
      {mark === 'leave' ? (
        <StatusChip status="leave" />
      ) : (
        <View style={styles.toggles}>
          <Toggle
            label={t('attendance.presentShort')}
            a11y={t('attendance.markPresent', { name })}
            on={mark === 'present'}
            tone="success"
            onPress={() => onChange?.('present')}
          />
          <Toggle
            label={t('attendance.absentShort')}
            a11y={t('attendance.markAbsent', { name })}
            on={mark === 'absent'}
            tone="danger"
            onPress={() => onChange?.('absent')}
          />
        </View>
      )}
    </View>
  );
}

function Toggle({ label, a11y, on, tone, onPress }: { label: string; a11y: string; on: boolean; tone: ColorToken; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={a11y}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[styles.toggle, on ? { backgroundColor: colors[tone] } : styles.toggleOff]}>
      <Text variant="bodyStrong" color={on ? 'onInk' : 'muted'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 60,
    paddingVertical: space.sm,
    paddingLeft: space.md,
    paddingRight: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
  },
  main: { flex: 1, gap: 2 },
  toggles: { flexDirection: 'row', gap: space.sm },
  toggle: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  toggleOff: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
});
