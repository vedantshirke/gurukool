import { addDays, classOn, nextClasses, weekdayOf, type Batch } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Pills, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { DateField } from '@/features/shared/components/DateField';
import { TimeField } from '@/features/shared/components/TimeField';
import { WhatsAppBubble } from '@/features/shared/components/WhatsAppBubble';
import { useBatches, useTutor } from '@/features/shared/hooks/useCore';
import { formatDay } from '@/lib/dates';
import { formatTimeRange } from '@/lib/schedule';
import { clockMinutes } from '@/lib/time';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { Segmented } from '../components/Segmented';
import { useAddEvent, useRangeEvents } from '../hooks/useCalendar';
import { classChangeMessage } from '../lib/message';

type Change = 'newTime' | 'cancel' | 'extra';
const ANOTHER = '__another__';
/** How far ahead the class list and the "another date" check look. */
const HORIZON = 90;

/** G26 — Change a class: one date of one batch moves, is cancelled, or gets an extra class; parents get one message. */
export function ClassChangeScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ batchId?: string; date?: string }>();
  const batches = useBatches();
  const tutor = useTutor();
  const today = clock.todayIST();
  const events = useRangeEvents(today, addDays(today, HORIZON));
  const active = (batches.data ?? []).filter((b) => b.active);
  const batch = active.find((b) => b.id === params.batchId) ?? active[0];

  if (batches.isPending || tutor.isPending || events.isPending || !tutor.data) {
    return (
      <Screen header={<TopBar title={t('calendar.change.title')} />}>
        <Skeleton height={200} />
      </Screen>
    );
  }
  if (!batch) {
    return (
      <Screen header={<TopBar title={t('calendar.change.title')} />}>
        <Text>{t('attendance.noBatches')}</Text>
      </Screen>
    );
  }
  return <ClassChangeForm key={batch.id} initialBatch={batch} batches={active} startDate={params.date && params.date >= today ? params.date : undefined} />;
}

function ClassChangeForm({ initialBatch, batches, startDate }: { initialBatch: Batch; batches: Batch[]; startDate?: string }) {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const year = today.slice(0, 4);
  const tutor = useTutor().data!;
  const events = useRangeEvents(today, addDays(today, HORIZON)).data ?? [];
  const add = useAddEvent();
  const [batchId, setBatchId] = useState(initialBatch.id);
  const batch = batches.find((b) => b.id === batchId) ?? initialBatch;
  const classes = nextClasses(batch, today, 6, events);
  const [change, setChange] = useState<Change>('newTime');
  const [which, setWhich] = useState<string>(() => (startDate && classes.some((c) => c.date === startDate) ? startDate : (classes[0]?.date ?? ANOTHER)));
  const [another, setAnother] = useState(startDate ?? today);
  const [startsAt, setStartsAt] = useState(batch.startsAt);
  const [endsAt, setEndsAt] = useState(batch.endsAt);
  // Validation shows after the first save attempt and follows the form from then on.
  const [tried, setTried] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const date = change === 'extra' || which === ANOTHER ? another : which;
  const usual = classOn(batch, date, events.filter((e) => e.kind === 'holiday'));
  const meets = usual.status === 'scheduled';
  const pickBatch = (id: string) => {
    const b = batches.find((x) => x.id === id);
    if (!b) return;
    setBatchId(id);
    setStartsAt(b.startsAt);
    setEndsAt(b.endsAt);
    setWhich(nextClasses(b, today, 1, events)[0]?.date ?? ANOTHER);
  };

  const problem = (): string | null => {
    if (change === 'extra' && meets) return t('calendar.change.meetsThatDay', { batch: batch.name });
    if (change !== 'extra' && !meets) return t('attendance.noClass', { batch: batch.name, weekday: t(`common.weekdaysLong.${weekdayOf(date)}`) });
    if (change !== 'cancel' && clockMinutes(endsAt) <= clockMinutes(startsAt)) return t('calendar.change.endAfter');
    if (change === 'newTime' && startsAt === batch.startsAt && endsAt === batch.endsAt) return t('calendar.change.sameTime');
    return null;
  };
  const issue = problem();
  const message = classChangeMessage({ batch, date, change, startsAt, endsAt, usualStart: batch.startsAt }, tutor);

  const save = (shareIt: boolean) => {
    setTried(true);
    if (issue) return;
    add.mutate(
      {
        kind: 'classChange',
        batchId: batch.id,
        date,
        change,
        startsAt: change === 'cancel' ? undefined : startsAt,
        endsAt: change === 'cancel' ? undefined : endsAt,
        notifyParents: shareIt,
      },
      {
        onSuccess: () => {
          router.back();
          showToast({ message: t(change === 'newTime' ? 'calendar.change.toastMoved' : change === 'cancel' ? 'calendar.change.toastCancelled' : 'calendar.change.toastExtra') });
          if (shareIt) void share.shareText(message).catch(() => undefined);
        },
        onError: () => setSaveError(t('common.errorGeneric')),
      },
    );
  };

  return (
    <Screen
      header={<TopBar title={t('calendar.change.title')} />}
      footer={
        <View style={styles.footer}>
          <Button kind="whatsapp" label={t('calendar.new.saveShare')} loading={add.isPending} onPress={() => save(true)} />
          <Pressable accessibilityRole="button" onPress={() => save(false)} style={styles.textBtn}>
            <Text variant="bodyStrong" color="accentText">
              {t('calendar.new.saveOnly')}
            </Text>
          </Pressable>
        </View>
      }>
      {batches.length > 1 ? (
        <View style={styles.gap}>
          <Text variant="label" color="ink2">
            {t('calendar.change.batch')}
          </Text>
          <Pills options={batches.map((b) => ({ value: b.id, label: b.name }))} selected={[batch.id]} onChange={([v]) => v && pickBatch(v)} />
        </View>
      ) : null}

      <View style={styles.gap}>
        <Text variant="label" color="ink2">
          {t('calendar.change.what')}
        </Text>
        <Segmented
          options={[
            { value: 'newTime', label: t('calendar.change.newTime') },
            { value: 'cancel', label: t('calendar.change.cancel') },
            { value: 'extra', label: t('calendar.change.extra') },
          ]}
          value={change}
          onChange={setChange}
        />
      </View>

      {change === 'extra' ? (
        <DateField label={t('calendar.change.date')} value={another} onChange={setAnother} min={today} thisYear={year} />
      ) : (
        <View style={styles.gap} accessibilityRole="radiogroup">
          <Text variant="label" color="ink2">
            {t('calendar.change.which')}
          </Text>
          {classes.length === 0 ? (
            <Text color="muted">{t('calendar.change.noClasses')}</Text>
          ) : (
            classes.map((c) => (
              <Radio
                key={c.date}
                on={which === c.date}
                label={`${t(`common.weekdays.${weekdayOf(c.date)}`)}, ${formatDay(c.date, t, year)} · ${formatTimeRange(c.startsAt, c.endsAt, t)}`}
                onPress={() => setWhich(c.date)}
              />
            ))
          )}
          <Radio on={which === ANOTHER} label={t('calendar.change.another')} onPress={() => setWhich(ANOTHER)} />
          {which === ANOTHER ? <DateField label={t('calendar.change.date')} value={another} onChange={setAnother} min={today} thisYear={year} /> : null}
        </View>
      )}

      {change !== 'cancel' ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <TimeField label={t('calendar.change.start')} value={startsAt} onChange={setStartsAt} />
          </View>
          <View style={styles.flex}>
            <TimeField label={t('calendar.change.end')} value={endsAt} onChange={setEndsAt} />
          </View>
        </View>
      ) : null}

      <View style={styles.gap}>
        <Text variant="overline" color="muted">
          {t('calendar.change.parentsGet')}
        </Text>
        <WhatsAppBubble text={message} />
      </View>
      {(tried && issue) || saveError ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {(tried && issue) || saveError}
        </Text>
      ) : null}
    </Screen>
  );
}

function Radio({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={[styles.radio, on && styles.radioOn]}>
      <View style={[styles.dot, on && styles.dotOn]} />
      <Text variant="body" style={styles.flex}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  footer: { gap: space.xs },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  radio: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  radioOn: { borderColor: colors.ink },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.muted },
  dotOn: { borderColor: colors.ink, borderWidth: 6 },
});
