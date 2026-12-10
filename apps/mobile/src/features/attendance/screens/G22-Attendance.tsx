import { addDays, attendanceCounts, weekdayOf, type Attendance, type Student } from '@gurukool/shared';
import { router } from 'expo-router';
import { CaretLeft, CaretRight, CheckCircle, WhatsappLogo } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AttendanceRow, Button, Note, Pills, Screen, Skeleton, Text, type Mark } from '@/components/ui';
import { formatDay } from '@/lib/dates';
import { formatSchedule, formatTimeRange } from '@/lib/schedule';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import { useAttendanceDay, useDefaultBatch, useSaveAttendance } from '../hooks/useAttendance';
import { absentMessage } from '../lib/message';

/** How far back the tutor can take or fix attendance. */
const MAX_DAYS_BACK = 30;
type Target = { batchId: string; date: string };

/** G22 — Attendance: one batch, one day. Everyone present by default; students on leave are never absent. */
export function AttendanceScreen() {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const fallback = useDefaultBatch();
  const [picked, setPicked] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const batchId = picked ?? fallback.batch?.id;
  const day = useAttendanceDay(batchId, date);
  const save = useSaveAttendance();
  const key = `${batchId}|${date}`;
  // Draft marks for the batch+day on screen; anything else is discarded when the target changes.
  const [draft, setDraft] = useState<{ key: string; marks: Record<string, Mark> } | null>(null);
  const [pending, setPending] = useState<Target | null>(null);
  const [anyway, setAnyway] = useState<Set<string>>(new Set());
  const [told, setTold] = useState<Set<string>>(new Set());

  const marks: Record<string, Mark> = { ...day.base, ...(draft?.key === key ? draft.marks : {}) };
  const dirty = draft?.key === key && Object.entries(draft.marks).some(([id, m]) => day.base[id] !== m);

  const go = (next: Target) => {
    setDraft(null);
    setPending(null);
    setPicked(next.batchId);
    setDate(next.date);
  };
  const request = (next: Target) => {
    if (next.batchId === batchId && next.date === date) return;
    if (dirty) setPending(next);
    else go(next);
  };

  const header = (
    <View style={styles.header}>
      {day.batch ? (
        <Text variant="label" color="muted" numberOfLines={1}>
          {`${day.batch.name} · ${day.classOn ? formatTimeRange(day.classOn.startsAt, day.classOn.endsAt, t) : formatSchedule(day.batch, t)}`}
        </Text>
      ) : null}
      <Text variant="display" accessibilityRole="header">
        {t('attendance.title')}
      </Text>
    </View>
  );

  if (fallback.isPending || day.isPending) {
    return (
      <Screen inTabs>
        {header}
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={60} />
        ))}
      </Screen>
    );
  }

  if (!day.batches.length || !day.batch || !day.tutor) {
    return (
      <Screen inTabs>
        {header}
        <View style={styles.card}>
          <Text>{t('attendance.noBatches')}</Text>
          <Button kind="secondary" label={t('attendance.createBatch')} onPress={() => router.push('/batches/new')} />
        </View>
      </Screen>
    );
  }

  const { batch, tutor } = day;
  const year = today.slice(0, 4);
  const weekday = weekdayOf(date);
  const dateText = `${t(`common.weekdays.${weekday}`)} ${formatDay(date, t, year)}`;
  const status = day.classOn?.status ?? 'none';
  const showList = status === 'scheduled' || status === 'moved' || status === 'extra' || (status === 'none' && (day.isSaved || anyway.has(key)));
  const list = day.roster.map((s) => ({ s, mark: marks[s.id] ?? 'present' }));
  const counts = attendanceCounts(list.map((x) => ({ mark: x.mark })));
  const absentSaved = day.savedMarks.filter((m) => m.mark === 'absent').map((m) => day.roster.find((s) => s.id === m.studentId)).filter((s): s is Student => !!s);

  const doSave = (then?: () => void) => {
    const payload: Attendance[] = list.map(({ s, mark }) => ({ batchId: batch.id, studentId: s.id, date, mark }));
    save.mutate(
      { batchId: batch.id, date, marks: payload },
      {
        onSuccess: () => {
          setDraft(null);
          showToast({ message: t('attendance.savedToast') });
          then?.();
        },
        onError: () => showToast({ message: t('common.errorGeneric'), tone: 'danger' }),
      },
    );
  };
  const setMark = (id: string, mark: Mark) => setDraft({ key, marks: { ...(draft?.key === key ? draft.marks : {}), [id]: mark } });
  const tell = (s: Student) =>
    void share
      .openWhatsApp(s.parentPhone, absentMessage(s, batch, date, tutor))
      .then(() => setTold((prev) => new Set(prev).add(`${date}|${s.id}`)))
      .catch(() => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' }));

  const leaveMeta = (s: Student) => {
    const leave = day.events.find((e) => e.kind === 'studentLeave' && e.studentId === s.id);
    const base = s.rollNo ? t('attendance.roll', { n: s.rollNo }) : (s.className ?? '');
    const till = leave && leave.kind === 'studentLeave' ? t('attendance.leaveTill', { date: formatDay(leave.to, t, year) }) : null;
    return [base, till].filter(Boolean).join(' · ');
  };

  const footer =
    showList && list.length ? (
      day.isSaved && !dirty ? (
        <Button kind="secondary" icon={<CheckCircle color={colors.success} size={20} weight="fill" />} label={t('attendance.saved')} disabled onPress={() => undefined} />
      ) : (
        <Button label={t(day.isSaved ? 'attendance.update' : 'attendance.save')} loading={save.isPending} onPress={() => doSave()} />
      )
    ) : undefined;

  return (
    <Screen inTabs footer={footer}>
      {header}

      <View style={styles.dateRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('attendance.prevDay')}
          disabled={date <= addDays(today, -MAX_DAYS_BACK)}
          onPress={() => request({ batchId: batch.id, date: addDays(date, -1) })}
          style={[styles.chev, date <= addDays(today, -MAX_DAYS_BACK) && styles.off]}>
          <CaretLeft color={colors.ink} size={20} />
        </Pressable>
        <Text variant="bodyStrong" style={styles.dateText} accessibilityLiveRegion="polite">
          {date === today ? t('attendance.today', { date: dateText }) : dateText}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('attendance.nextDay')}
          disabled={date >= today}
          onPress={() => request({ batchId: batch.id, date: addDays(date, 1) })}
          style={[styles.chev, date >= today && styles.off]}>
          <CaretRight color={colors.ink} size={20} />
        </Pressable>
      </View>

      {day.batches.length > 1 ? (
        <Pills options={day.batches.map((b) => ({ value: b.id, label: b.name }))} selected={[batch.id]} onChange={([v]) => v && request({ batchId: v, date })} />
      ) : null}

      {pending ? (
        <View style={styles.unsaved}>
          <Text variant="bodyStrong">{t('attendance.unsaved')}</Text>
          <Button label={t('attendance.save')} loading={save.isPending} onPress={() => doSave(() => go(pending))} />
          <Button kind="secondary" label={t('attendance.discard')} onPress={() => go(pending)} />
        </View>
      ) : null}

      {status === 'holiday' ? (
        <View style={styles.card}>
          <Text variant="title">{t('attendance.holiday')}</Text>
          {day.classOn?.event?.kind === 'holiday' && day.classOn.event.note ? <Text color="ink2">{day.classOn.event.note}</Text> : null}
        </View>
      ) : status === 'cancelled' ? (
        <View style={styles.card}>
          <Text>{t('attendance.cancelled')}</Text>
        </View>
      ) : !showList ? (
        <View style={styles.card}>
          <Text>{t('attendance.noClass', { batch: batch.name, weekday: t(`common.weekdaysLong.${weekday}`) })}</Text>
          <Button kind="secondary" label={t('attendance.takeAnyway')} onPress={() => setAnyway((prev) => new Set(prev).add(key))} />
        </View>
      ) : list.length === 0 ? (
        <View style={styles.card}>
          <Text>{t('attendance.noStudents', { batch: batch.name })}</Text>
          <Button kind="secondary" label={t('attendance.addStudent')} onPress={() => router.push({ pathname: '/student/new', params: { batchId: batch.id } })} />
        </View>
      ) : (
        <>
          {status === 'moved' && day.classOn ? <Note tone="info">{t('attendance.moved', { time: formatTimeRange(day.classOn.startsAt, day.classOn.endsAt, t) })}</Note> : null}
          {status === 'extra' ? <Note tone="info">{t('attendance.extra')}</Note> : null}
          <View style={styles.counts} accessibilityLiveRegion="polite">
            <Count tone="successSoft" text={t('attendance.present', { count: counts.present })} />
            <Count tone="dangerSoft" text={t('attendance.absent', { count: counts.absent })} />
            <Count tone="accentSoft" text={t('attendance.onLeave', { count: counts.leave })} />
          </View>
          <View style={styles.rows}>
            {list.map(({ s, mark }) => (
              <AttendanceRow key={s.id} name={s.name} meta={leaveMeta(s)} mark={mark} onChange={(m) => setMark(s.id, m)} />
            ))}
          </View>
          {absentSaved.length && !dirty ? (
            <View style={styles.card}>
              <Text variant="overline" color="muted">
                {date === today ? t('attendance.absentTitle') : t('attendance.absentTitleDay', { date: formatDay(date, t, year) })}
              </Text>
              {absentSaved.map((s) =>
                told.has(`${date}|${s.id}`) ? (
                  <View key={s.id} style={styles.told}>
                    <Text variant="bodyStrong" style={styles.flex}>
                      {s.name}
                    </Text>
                    <Text variant="label" color="success">
                      {t('attendance.told')}
                    </Text>
                  </View>
                ) : (
                  <Button
                    key={s.id}
                    kind="whatsapp"
                    icon={<WhatsappLogo color={colors.onInk} size={20} />}
                    label={t('attendance.tell', { name: s.name.split(' ')[0] ?? s.name })}
                    onPress={() => tell(s)}
                  />
                ),
              )}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Count({ tone, text }: { tone: ColorToken; text: string }) {
  return (
    <View style={[styles.count, { backgroundColor: colors[tone] }]}>
      <Text variant="label">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dateText: { flex: 1, textAlign: 'center' },
  chev: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  off: { opacity: 0.35 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  unsaved: { backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  count: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs + 2 },
  rows: { gap: space.sm },
  told: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
