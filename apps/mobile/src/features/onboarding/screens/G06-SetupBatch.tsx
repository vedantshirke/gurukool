import { formatRupees, parseRupees, type Batch } from '@gurukool/shared';
import { router } from 'expo-router';
import { CurrencyInr } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Pills, Screen, Text, TopBar } from '@/components/ui';
import { clockMinutes } from '@/lib/time';
import { colors, space } from '@/theme/tokens';

import { Stepper } from '../components/Stepper';
import { TimeField } from '../components/TimeField';
import { useBatches, useCreateFirstBatch } from '../hooks/useOnboarding';
import { ROUTES } from '../lib/nextStep';

type Day = Batch['days'][number];
const DAYS: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DUE_DAYS = ['1', '5', '7', '10', '15'] as const;

type Errors = Partial<Record<'name' | 'days' | 'time' | 'fee' | 'form', string>>;

/** G06 — Create first batch (step 3 of 4): days, times, fee and due day; never creates a second batch (spec 001). */
type DueDay = (typeof DUE_DAYS)[number];
const asDueDay = (n: number | undefined): DueDay => ((DUE_DAYS as readonly string[]).includes(String(n)) ? (String(n) as DueDay) : '5');

export function SetupBatchScreen() {
  const batches = useBatches();
  if (batches.isPending) return <Screen header={<TopBar />}>{null}</Screen>;
  // Back from G07 shows the batch that already exists.
  return <BatchForm existing={batches.data?.[0]} />;
}

function BatchForm({ existing }: { existing?: Batch }) {
  const { t } = useTranslation();
  const create = useCreateFirstBatch();
  const [name, setName] = useState(existing?.name ?? '');
  const [days, setDays] = useState<Day[]>(existing?.days ?? ['mon', 'tue', 'wed', 'thu', 'fri']);
  const [startsAt, setStartsAt] = useState(existing?.startsAt ?? '17:00');
  const [endsAt, setEndsAt] = useState(existing?.endsAt ?? '18:30');
  const [fee, setFee] = useState(existing ? formatRupees(existing.monthlyFee).replace('₹', '') : '');
  const [dueDay, setDueDay] = useState<DueDay>(asDueDay(existing?.dueDay));
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const paise = parseRupees(fee);
    const next: Errors = {
      name: name.trim() ? undefined : t('common.required'),
      days: days.length ? undefined : t('onboarding.batch.noDays'),
      time: clockMinutes(endsAt) > clockMinutes(startsAt) ? undefined : t('onboarding.batch.endBeforeStart'),
      fee: paise ? undefined : t('onboarding.batch.feeInvalid'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !paise) return;
    create.mutate(
      { name: name.trim(), days: DAYS.filter((d) => days.includes(d)), startsAt, endsAt, monthlyFee: paise, dueDay: Number(dueDay) },
      { onSuccess: () => router.push(ROUTES.students), onError: () => setErrors({ form: t('common.errorGeneric') }) },
    );
  };

  const clear = (k: keyof Errors) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));

  return (
    <Screen
      header={<TopBar />}
      footer={
        <>
          {errors.form ? (
            <Text variant="label" color="danger">
              {errors.form}
            </Text>
          ) : null}
          <Button label={t('onboarding.batch.cta')} onPress={submit} loading={create.isPending} />
        </>
      }>
      <Stepper step={3} />
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.batch.title')}
        </Text>
        <Text color="ink2">{t('onboarding.batch.body')}</Text>
      </View>
      <Field
        label={t('onboarding.batch.name')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          clear('name');
        }}
        placeholder={t('onboarding.batch.namePh')}
        autoCapitalize="words"
        error={errors.name}
      />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('onboarding.batch.days')}
        </Text>
        <Pills
          options={DAYS.map((d) => ({ value: d, label: t(`common.weekdays.${d}`) }))}
          selected={days}
          onChange={(v) => {
            setDays(v);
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
            value={startsAt}
            onChange={(v) => {
              setStartsAt(v);
              clear('time');
            }}
          />
          <TimeField
            label={t('onboarding.batch.ends')}
            value={endsAt}
            onChange={(v) => {
              setEndsAt(v);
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
        value={fee}
        onChangeText={(v) => {
          setFee(v.replace(/[^\d,]/g, ''));
          clear('fee');
        }}
        prefix="₹"
        icon={<CurrencyInr color={colors.muted} size={20} />}
        keyboardType="number-pad"
        placeholder="1,200"
        error={errors.fee}
      />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('onboarding.batch.dueDay')}
        </Text>
        <Pills options={DUE_DAYS.map((d) => ({ value: d, label: t(`onboarding.batch.dueDays.d${d}`) }))} selected={[dueDay]} onChange={([d]) => d && setDueDay(d)} />
        <Text variant="caption" color="muted">
          {t('onboarding.batch.dueDayHelper')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  group: { gap: space.sm },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
