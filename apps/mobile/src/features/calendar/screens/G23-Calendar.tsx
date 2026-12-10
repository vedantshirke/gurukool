import { eventsOn, upcomingEvents, weekdayOf, type CalendarEvent } from '@gurukool/shared';
import { router } from 'expo-router';
import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Fab, Screen, Skeleton, Text } from '@/components/ui';
import { useBatches, useStudents } from '@/features/shared/hooks/useCore';
import { shiftPeriod } from '@/lib/calendar';
import { formatDay, formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { CHIP_TONE, EventRow } from '../components/EventRow';
import { MonthGrid } from '../components/MonthGrid';
import { useMonthEvents, useRemoveEvent, useRestoreEvent, UPCOMING_DAYS, useUpcomingEvents } from '../hooks/useCalendar';
import { describeEvent, type EventChip } from '../lib/describe';

const KIND_CHIP: Record<CalendarEvent['kind'], EventChip> = { holiday: 'holiday', studentLeave: 'leave', classChange: 'change' };

/** G23 — Calendar: month grid with dots, Coming up or the selected day's items, Remove with Undo, Add. */
export function CalendarScreen() {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const [period, setPeriod] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const month = useMonthEvents(period);
  const upcoming = useUpcomingEvents();
  const batches = useBatches();
  const students = useStudents();
  const remove = useRemoveEvent();
  const restore = useRestoreEvent();
  const year = today.slice(0, 4);

  const header = (
    <View style={styles.header}>
      <Text variant="label" color="muted">
        {t('calendar.sub')}
      </Text>
      <Text variant="display" accessibilityRole="header">
        {t('calendar.title')}
      </Text>
    </View>
  );

  if (month.isPending || upcoming.isPending || batches.isPending || students.isPending) {
    return (
      <Screen inTabs>
        {header}
        <Skeleton height={300} />
        <Skeleton height={64} />
      </Screen>
    );
  }

  const monthEvents = month.data ?? [];
  const ctx = { batches: batches.data ?? [], students: students.data ?? [], year };
  const dots = (date: string) => [...new Set(eventsOn(monthEvents, date).map((e) => KIND_CHIP[e.kind]))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const items = selected ? eventsOn(monthEvents, selected) : upcomingEvents(upcoming.data ?? [], today, UPCOMING_DAYS);

  const onRemove = (e: CalendarEvent) =>
    remove.mutate(e.id, {
      onSuccess: () => {
        setExpanded(null);
        showToast({ message: t('calendar.removed'), action: { label: t('calendar.undo'), onPress: () => restore.mutate(e) } });
      },
    });
  const goMonth = (n: number) => {
    setPeriod(shiftPeriod(period, n));
    setSelected(null);
  };
  const add = () => router.push({ pathname: '/calendar/new', params: { date: selected && selected >= today ? selected : today } });

  return (
    <View style={styles.fill}>
      <Screen inTabs>
        {header}
        <View style={styles.monthRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('calendar.prevMonth')} onPress={() => goMonth(-1)} style={styles.chev}>
            <CaretLeft color={colors.ink} size={20} />
          </Pressable>
          <Text variant="title" style={styles.monthName} accessibilityLiveRegion="polite">
            {`${formatPeriod(period, t)} ${period.slice(0, 4)}`}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('calendar.nextMonth')} onPress={() => goMonth(1)} style={styles.chev}>
            <CaretRight color={colors.ink} size={20} />
          </Pressable>
        </View>
        <MonthGrid period={period} today={today} selected={selected} dots={dots} onSelect={(d) => setSelected(d === selected ? null : d)} />
        <View style={styles.legend}>
          {ORDER.map((k) => (
            <View key={k} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors[CHIP_TONE[k].dot] }]} />
              <Text variant="caption" color="ink2">
                {t(LEGEND[k])}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.list}>
          <Text variant="overline" color="muted" style={styles.listHead} accessibilityRole="header">
            {selected ? `${t(`common.weekdays.${weekdayOf(selected)}`)}, ${formatDay(selected, t, year)}` : t('calendar.comingUp')}
          </Text>
          {items.length === 0 ? (
            <Text color="muted" style={styles.empty}>
              {selected ? t('calendar.dayEmpty') : t('calendar.empty')}
            </Text>
          ) : (
            items.map((e) => (
              <EventRow
                key={e.id}
                event={e}
                view={describeEvent(e, ctx, t)}
                expanded={expanded === e.id}
                onToggle={() => setExpanded(expanded === e.id ? null : e.id)}
                onRemove={() => onRemove(e)}
              />
            ))
          )}
        </View>
        <View style={styles.fabSpace} />
      </Screen>
      <Fab label={t('calendar.add')} onPress={add} inTabs />
    </View>
  );
}

const ORDER: EventChip[] = ['holiday', 'leave', 'change'];
const LEGEND: Record<EventChip, string> = { holiday: 'calendar.legendHoliday', leave: 'calendar.legendLeave', change: 'calendar.legendChange' };

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { gap: 2 },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  monthName: { flex: 1, textAlign: 'center' },
  chev: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  listHead: { paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: space.sm },
  empty: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  fabSpace: { height: 72 },
});
