/** The batch fields (name, subject, days, times, fee, due day) shared by G06 (onboarding) and G21 (new/edit). */
import { formatRupees, parseRupees, type Batch } from '@gurukool/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Field, Pills, Text } from '@/components/ui';
import { clockMinutes } from '@/lib/time';
import { space } from '@/theme/tokens';

import { TimeField } from './TimeField';

type Day = Batch['days'][number];
export const DAYS: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DUE_DAYS = ['1', '5', '7', '10', '15'] as const;
export type DueDay = (typeof DUE_DAYS)[number];
/** A due day as one of the pills; any other stored day (1–28) shows as the 5th until changed. */
export const asDueDay = (n: number | undefined): DueDay => ((DUE_DAYS as readonly string[]).includes(String(n)) ? (String(n) as DueDay) : '5');

export type BatchInput = Omit<Batch, 'id' | 'active'>;
type Errors = Partial<Record<'name' | 'days' | 'time' | 'fee', string>>;

/** Form state + validation. `validate()` shows errors and returns the batch input, or null. */
export function useBatchForm(initial?: Partial<Batch>) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [days, setDays] = useState<Day[]>(initial?.days ?? ['mon', 'tue', 'wed', 'thu', 'fri']);
  const [startsAt, setStartsAt] = useState(initial?.startsAt ?? '17:00');
  const [endsAt, setEndsAt] = useState(initial?.endsAt ?? '18:30');
  const [fee, setFee] = useState(initial?.monthlyFee ? formatRupees(initial.monthlyFee).replace('₹', '') : '');
  const [dueDay, setDueDay] = useState<DueDay>(asDueDay(initial?.dueDay));
  const [errors, setErrors] = useState<Errors>({});

  const validate = (): BatchInput | null => {
    const paise = parseRupees(fee);
    const next: Errors = {
      name: name.trim() ? undefined : t('common.required'),
      days: days.length ? undefined : t('onboarding.batch.noDays'),
      time: clockMinutes(endsAt) > clockMinutes(startsAt) ? undefined : t('onboarding.batch.endBeforeStart'),
      fee: paise ? undefined : t('onboarding.batch.feeInvalid'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !paise) return null;
    return {
      name: name.trim(),
      subject: subject.trim() || undefined,
      days: DAYS.filter((d) => days.includes(d)),
      startsAt,
      endsAt,
      monthlyFee: paise,
      dueDay: Number(dueDay),
    };
  };

  const clear = (k: keyof Errors) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));
  return { state: { name, subject, days, startsAt, endsAt, fee, dueDay }, set: { setName, setSubject, setDays, setStartsAt, setEndsAt, setFee, setDueDay }, errors, clear, validate };
}

export function DuePills({ value, onChange }: { value: DueDay; onChange: (d: DueDay) => void }) {
  const { t } = useTranslation();
  return <Pills options={DUE_DAYS.map((d) => ({ value: d, label: t(`onboarding.batch.dueDays.d${d}`) }))} selected={[value]} onChange={([d]) => d && onChange(d)} />;
}

export function BatchFields({ form, withSubject }: { form: ReturnType<typeof useBatchForm>; withSubject?: boolean }) {
  const { t } = useTranslation();
  const { state, set, errors, clear } = form;
  return (
    <>
      <Field
        label={t('onboarding.batch.name')}
        value={state.name}
        onChangeText={(v) => {
          set.setName(v);
          clear('name');
        }}
        placeholder={t('onboarding.batch.namePh')}
        autoCapitalize="words"
        error={errors.name}
      />
      {withSubject ? (
        <Field label={t('batches.form.subject')} value={state.subject} onChangeText={set.setSubject} placeholder={t('batches.form.subjectPh')} autoCapitalize="sentences" />
      ) : null}
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('onboarding.batch.days')}
        </Text>
        <Pills
          options={DAYS.map((d) => ({ value: d, label: t(`common.weekdays.${d}`) }))}
          selected={state.days}
          onChange={(v) => {
            set.setDays(v);
            clear('days');
          }}
          multi
        />
        {errors.days ? (
          <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
            {errors.days}
          </Text>
        ) : null}
      </View>
      <View style={styles.group}>
        <View style={styles.two}>
          <TimeField
            label={t('onboarding.batch.starts')}
            value={state.startsAt}
            onChange={(v) => {
              set.setStartsAt(v);
              clear('time');
            }}
          />
          <TimeField
            label={t('onboarding.batch.ends')}
            value={state.endsAt}
            onChange={(v) => {
              set.setEndsAt(v);
              clear('time');
            }}
            error={errors.time ? ' ' : undefined}
          />
        </View>
        {errors.time ? (
          <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
            {errors.time}
          </Text>
        ) : null}
      </View>
      <Field
        label={t('onboarding.batch.fee')}
        value={state.fee}
        onChangeText={(v) => {
          set.setFee(v.replace(/[^\d,]/g, ''));
          clear('fee');
        }}
        prefix="₹"
        keyboardType="number-pad"
        placeholder="1,200"
        error={errors.fee}
      />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('onboarding.batch.dueDay')}
        </Text>
        <DuePills value={state.dueDay} onChange={set.setDueDay} />
        <Text variant="caption" color="muted">
          {t('onboarding.batch.dueDayHelper')}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
