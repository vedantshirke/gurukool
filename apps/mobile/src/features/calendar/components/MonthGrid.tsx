import { weekdayOf } from '@gurukool/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui';
import { monthGrid } from '@/lib/calendar';
import { formatDay } from '@/lib/dates';
import { colors, radius, space } from '@/theme/tokens';

import type { EventChip } from '../lib/describe';
import { CHIP_TONE } from './EventRow';

const HEAD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/** G23 month grid: Sunday first, today circled, selected day filled, up to three dots (holiday, leave, change). */
export function MonthGrid({ period, today, selected, dots, onSelect }: { period: string; today: string; selected: string | null; dots: (date: string) => EventChip[]; onSelect: (date: string) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.grid}>
      <View style={styles.week}>
        {HEAD.map((d) => (
          <Text key={d} variant="caption" color="muted" style={styles.head}>
            {t(`common.weekdays.${d}`).slice(0, 1)}
          </Text>
        ))}
      </View>
      {monthGrid(period).map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((date, j) =>
            date ? (
              <Day key={date} date={date} today={date === today} selected={date === selected} dots={dots(date)} onPress={() => onSelect(date)} label={`${t(`common.weekdays.${weekdayOf(date)}`)} ${formatDay(date, t)}`} />
            ) : (
              <View key={`x${j}`} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

function Day({ date, today, selected, dots, onPress, label }: { date: string; today: boolean; selected: boolean; dots: EventChip[]; onPress: () => void; label: string }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={dots.length ? t('calendar.dayA11y', { date: label, count: dots.length }) : label}
      onPress={onPress}
      style={styles.cell}>
      <View style={[styles.num, today && styles.today, selected && styles.selected]}>
        <Text variant="body" color={selected ? 'onInk' : 'ink'} style={styles.numText}>
          {String(Number(date.slice(8, 10)))}
        </Text>
      </View>
      <View style={styles.dots}>
        {dots.map((k) => (
          <View key={k} style={[styles.dot, { backgroundColor: colors[CHIP_TONE[k].dot] }]} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.sm, gap: 2 },
  week: { flexDirection: 'row' },
  head: { flex: 1, textAlign: 'center', paddingVertical: space.xs },
  cell: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  num: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  numText: { fontVariant: ['tabular-nums'] },
  today: { borderWidth: 1.5, borderColor: colors.accent },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
