import { eventFrom, weekdayOf, type CalendarEvent } from '@gurukool/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui';
import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import type { EventChip, EventView } from '../lib/describe';

export const CHIP_TONE: Record<EventChip, { bg: ColorToken; fg: ColorToken; dot: ColorToken }> = {
  holiday: { bg: 'accentSoft', fg: 'accentText', dot: 'accent' },
  leave: { bg: 'infoSoft', fg: 'info', dot: 'info' },
  change: { bg: 'paper', fg: 'ink', dot: 'ink' },
};
const CHIP_KEY: Record<EventChip, string> = { holiday: 'calendar.chipHoliday', leave: 'calendar.chipLeave', change: 'calendar.chipChange' };

/** G23 list row: date block, title, meta, chip. Tap to show Remove. */
export function EventRow({ event, view, expanded, onToggle, onRemove }: { event: CalendarEvent; view: EventView; expanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const { t } = useTranslation();
  const from = eventFrom(event);
  const tone = CHIP_TONE[view.chip];
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={[view.title, ...view.meta, t(CHIP_KEY[view.chip])].join(', ')}
        onPress={onToggle}
        style={styles.row}>
        <View style={styles.date}>
          <Text variant="title" style={styles.num}>
            {String(Number(from.slice(8, 10)))}
          </Text>
          <Text variant="caption" color="muted">
            {t(`common.weekdays.${weekdayOf(from)}`)}
          </Text>
        </View>
        <View style={styles.main}>
          <Text variant="bodyStrong">{view.title}</Text>
          {view.meta.map((m) => (
            <Text key={m} variant="caption" color="muted">
              {m}
            </Text>
          ))}
        </View>
        <View style={[styles.chip, { backgroundColor: colors[tone.bg] }]}>
          <Text variant="label" color={tone.fg}>
            {t(CHIP_KEY[view.chip])}
          </Text>
        </View>
      </Pressable>
      {expanded ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${t('calendar.remove')}: ${view.title}`} onPress={onRemove} style={styles.remove}>
          <Text variant="bodyStrong" color="danger">
            {t('calendar.remove')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: 1, borderTopColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.md },
  date: { width: 40, alignItems: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  main: { flex: 1, gap: 2 },
  chip: { borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: space.xs },
  remove: { minHeight: 48, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: space.lg, paddingBottom: space.sm },
});
