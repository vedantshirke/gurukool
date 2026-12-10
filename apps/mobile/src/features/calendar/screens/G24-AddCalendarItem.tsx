import { addDays, overlappingHoliday, parentsInBatches, type Batch, type Student, type Tutor } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Note, Pills, SearchField, Sheet, Text } from '@/components/ui';
import { DateField } from '@/features/shared/components/DateField';
import { WhatsAppBubble } from '@/features/shared/components/WhatsAppBubble';
import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { matchesQuery } from '@/features/students/lib/search';
import { formatDay } from '@/lib/dates';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { Segmented } from '../components/Segmented';
import { useAddEvent, useRangeEvents } from '../hooks/useCalendar';
import { holidayMessage } from '../lib/message';

/** How far back a holiday or leave can start (fixing last month's attendance). */
const DAYS_BACK = 30;
type Tab = 'holiday' | 'studentLeave' | 'classChange';

/** G24 / G25 — Add to calendar (sheet): My leave (holiday) or Student leave; Class change opens G26. */
export function AddCalendarItemScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ kind?: string; date?: string; studentId?: string }>();
  const today = clock.todayIST();
  const start = params.date && params.date >= addDays(today, -DAYS_BACK) ? params.date : today;
  const [tab, setTab] = useState<Tab>(params.kind === 'studentLeave' || params.studentId ? 'studentLeave' : 'holiday');
  const batches = useBatches();
  const students = useStudents();
  const tutor = useTutor();

  const pick = (v: Tab) => {
    if (v === 'classChange') router.replace({ pathname: '/class-change', params: { date: start } });
    else setTab(v);
  };

  if (batches.isPending || students.isPending || tutor.isPending || !tutor.data) return <Sheet>{null}</Sheet>;
  const active = (batches.data ?? []).filter((b) => b.active);

  return (
    <Sheet title={t('calendar.new.title')}>
      {params.studentId ? null : (
        <Segmented
          options={[
            { value: 'holiday', label: t('calendar.new.myLeave') },
            { value: 'studentLeave', label: t('calendar.new.studentLeave') },
            { value: 'classChange', label: t('calendar.new.classChange') },
          ]}
          value={tab}
          onChange={pick}
        />
      )}
      {tab === 'holiday' ? (
        <HolidayForm start={start} batches={active} students={students.data ?? []} tutor={tutor.data} />
      ) : (
        <LeaveForm start={start} students={(students.data ?? []).filter((s) => s.active)} batches={active} lockedId={params.studentId} />
      )}
    </Sheet>
  );
}

function useDates(start: string) {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(start);
  const [toTouched, setToTouched] = useState(false);
  return {
    from,
    to,
    setFrom: (v: string) => {
      setFrom(v);
      if (!toTouched || to < v) setTo(v);
    },
    setTo: (v: string) => {
      setToTouched(true);
      setTo(v);
    },
  };
}

function HolidayForm({ start, batches, students, tutor }: { start: string; batches: Batch[]; students: Student[]; tutor: Tutor }) {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const year = today.slice(0, 4);
  const d = useDates(start);
  const [batchIds, setBatchIds] = useState<string[]>(batches.map((b) => b.id));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = useAddEvent();
  // Other events from the start to two months after: overlaps, and when classes resume.
  const events = useRangeEvents(d.from, addDays(d.to, 60));
  const ev = events.data ?? [];
  const overlap = overlappingHoliday(ev, d.from, d.to, batchIds);
  const message = holidayMessage({ from: d.from, to: d.to, batchIds }, batches, ev, tutor);
  const parents = parentsInBatches(students, batchIds);

  const save = (shareIt: boolean) => {
    if (d.to < d.from) return setError(t('calendar.new.toBeforeFrom'));
    if (!batchIds.length) return setError(t('calendar.new.pickBatch'));
    add.mutate(
      { kind: 'holiday', from: d.from, to: d.to, batchIds, note: note.trim() || undefined, notifyParents: shareIt },
      {
        onSuccess: () => {
          router.back();
          showToast({ message: t('calendar.new.holidayAdded') });
          // The system share sheet: the tutor picks their class group or broadcast list in WhatsApp.
          if (shareIt) void share.shareText(message).catch(() => undefined);
        },
        onError: () => setError(t('common.errorGeneric')),
      },
    );
  };

  return (
    <>
      <View style={styles.row}>
        <View style={styles.flex}>
          <DateField label={t('calendar.new.from')} value={d.from} onChange={d.setFrom} min={addDays(today, -DAYS_BACK)} thisYear={year} />
        </View>
        <View style={styles.flex}>
          <DateField label={t('calendar.new.to')} value={d.to} onChange={d.setTo} min={d.from} thisYear={year} error={d.to < d.from ? t('calendar.new.toBeforeFrom') : undefined} />
        </View>
      </View>
      <View style={styles.gap}>
        <Text variant="label" color="ink2">
          {t('calendar.new.batches')}
        </Text>
        <Pills multi options={batches.map((b) => ({ value: b.id, label: b.name }))} selected={batchIds} onChange={setBatchIds} />
      </View>
      <Field label={t('calendar.new.note')} value={note} onChangeText={setNote} placeholder={t('calendar.new.notePh')} />
      {overlap ? <Note tone="warning">{t('calendar.new.overlap', { date: formatDay(overlap.from, t, year) })}</Note> : null}
      <View style={styles.gap}>
        <Text variant="overline" color="muted">
          {t('calendar.new.preview')}
        </Text>
        <WhatsAppBubble text={message} />
        <Text variant="caption" color="muted">
          {t('calendar.new.shareHelp', { count: parents })}
        </Text>
      </View>
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button kind="whatsapp" label={t('calendar.new.saveShare')} loading={add.isPending} onPress={() => save(true)} />
      <Pressable accessibilityRole="button" onPress={() => save(false)} style={styles.textBtn}>
        <Text variant="bodyStrong" color="accentText">
          {t('calendar.new.saveOnly')}
        </Text>
      </Pressable>
    </>
  );
}

function LeaveForm({ start, students, batches, lockedId }: { start: string; students: Student[]; batches: Batch[]; lockedId?: string }) {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const year = today.slice(0, 4);
  const d = useDates(start);
  const [studentId, setStudentId] = useState<string | null>(lockedId ?? null);
  const [query, setQuery] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = useAddEvent();
  const chosen = students.find((s) => s.id === studentId);
  const batchName = (s: Student) => batches.find((b) => b.id === s.batchId)?.name ?? '';
  const matches = query.trim() ? students.filter((s) => matchesQuery(s, query)).slice(0, 6) : [];

  const save = () => {
    if (!chosen) return setError(t('calendar.new.pickStudent'));
    if (d.to < d.from) return setError(t('calendar.new.toBeforeFrom'));
    add.mutate(
      { kind: 'studentLeave', studentId: chosen.id, from: d.from, to: d.to, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          router.back();
          showToast({ message: t('calendar.new.leaveAdded', { name: chosen.name.split(' ')[0] ?? chosen.name }) });
        },
        onError: () => setError(t('common.errorGeneric')),
      },
    );
  };

  return (
    <>
      <View style={styles.gap}>
        <Text variant="label" color="ink2">
          {t('calendar.new.student')}
        </Text>
        {chosen ? (
          <View style={styles.chosen}>
            <Text variant="bodyStrong" style={styles.flex}>{`${chosen.name} · ${batchName(chosen)}`}</Text>
            {lockedId ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.edit')} onPress={() => setStudentId(null)} style={styles.change}>
                <Text variant="label" color="accentText">
                  {t('common.edit')}
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            <SearchField value={query} onChangeText={setQuery} placeholder={t('calendar.new.studentPh')} clearLabel={t('common.cancel')} />
            {matches.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.name}, ${batchName(s)}`}
                onPress={() => {
                  setStudentId(s.id);
                  setError(null);
                }}
                style={styles.match}>
                <Text variant="bodyStrong">{s.name}</Text>
                <Text variant="caption" color="muted">
                  {batchName(s)}
                </Text>
              </Pressable>
            ))}
          </>
        )}
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <DateField label={t('calendar.new.from')} value={d.from} onChange={d.setFrom} min={addDays(today, -DAYS_BACK)} thisYear={year} />
        </View>
        <View style={styles.flex}>
          <DateField label={t('calendar.new.to')} value={d.to} onChange={d.setTo} min={d.from} thisYear={year} error={d.to < d.from ? t('calendar.new.toBeforeFrom') : undefined} />
        </View>
      </View>
      <Field label={t('calendar.new.reason')} value={reason} onChangeText={setReason} placeholder={t('calendar.new.reasonPh')} />
      <Note tone="info">{t('calendar.new.leaveNote')}</Note>
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button label={t('calendar.new.saveLeave')} loading={add.isPending} onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48, paddingLeft: space.lg, borderRadius: radius.md, backgroundColor: colors.paper },
  change: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  match: { minHeight: 52, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.paper },
});
