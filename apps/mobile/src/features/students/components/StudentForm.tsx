import { daysInMonth, formatRupees, normalizeIndianMobile, parseRupees, proratedFirstFee, type Batch, type Locale, type Student, type Tutor } from '@gurukool/shared';
import { router } from 'expo-router';
import { Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Note, Pills, Screen, Text, ToggleRow, TopBar } from '@/components/ui';
import { asDueDay, DuePills, type DueDay } from '@/features/shared/components/BatchForm';
import { DateField } from '@/features/shared/components/DateField';
import { formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useAddGuard } from '@/features/monetization/hooks/usePlan';

import { useCreateStudent, useSendWelcome, useUpdateStudent } from '../hooks/useStudents';

type Lang = 'same' | Locale;
type Errors = Partial<Record<'name' | 'batch' | 'parentName' | 'phone' | 'fee' | 'joinedOn' | 'form', string>>;
const LANG_LABEL: Record<Locale, string> = { en: 'English', mr: 'मराठी', hi: 'हिंदी' };
const feeText = (paise: number) => formatRupees(paise).replace('₹', '');

type Props = { tutor: Tutor; batches: Batch[]; student?: Student; batchId?: string };

/** G17 — add a student, or edit one (`student` given). Fee and due day follow the batch until the tutor changes them. */
export function StudentForm({ tutor, batches, student, batchId }: Props) {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const year = today.slice(0, 4);
  const editing = !!student;
  const initialBatch = batches.find((b) => b.id === (student?.batchId ?? batchId)) ?? (batches.length === 1 ? batches[0] : undefined);

  const [name, setName] = useState(student?.name ?? '');
  const [className, setClassName] = useState(student?.className ?? '');
  const [bId, setBId] = useState(initialBatch?.id ?? '');
  const [parentName, setParentName] = useState(student?.parentName ?? '');
  const [phone, setPhone] = useState(student ? student.parentPhone.replace(/^\+91/, '').replace(/^(\d{5})(\d{5})$/, '$1 $2') : '');
  const [lang, setLang] = useState<Lang>(student?.parentLocale ?? 'same');
  const [fee, setFee] = useState(student ? feeText(student.monthlyFee) : initialBatch ? feeText(initialBatch.monthlyFee) : '');
  const [dueDay, setDueDay] = useState<DueDay>(asDueDay(student?.dueDay ?? initialBatch?.dueDay));
  const [touched, setTouched] = useState({ fee: editing, dueDay: editing });
  const [joinedOn, setJoinedOn] = useState(student?.joinedOn ?? today);
  const [welcome, setWelcome] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const create = useCreateStudent();
  const guard = useAddGuard();
  const sendWelcome = useSendWelcome();
  const update = useUpdateStudent(student?.id ?? '');
  const saving = create.isPending || update.isPending;

  const batch = batches.find((b) => b.id === bId);
  const clear = (k: keyof Errors) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));

  const pickBatch = (id: string) => {
    setBId(id);
    clear('batch');
    const b = batches.find((x) => x.id === id);
    if (!b) return;
    if (!touched.fee) {
      setFee(feeText(b.monthlyFee));
      clear('fee'); // the batch filled it in: an error from an earlier empty save no longer applies
    }
    if (!touched.dueDay) setDueDay(asDueDay(b.dueDay));
  };

  // Helper under the fees: the prorated first month for a mid-month joiner, or when an edit takes effect.
  const paise = parseRupees(fee);
  const joinDay = Number(joinedOn.slice(8, 10));
  const period = joinedOn.slice(0, 7);
  const nextPeriod = (() => {
    const [y, m] = today.slice(0, 7).split('-').map(Number) as [number, number];
    return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  })();
  const feeHelper = editing
    ? t('students.form.feeChangeNext', { month: formatPeriod(nextPeriod, t, year) })
    : paise && joinDay > 1
      ? t('students.form.prorated', { month: formatPeriod(period, t, year), amount: formatRupees(proratedFirstFee(paise, joinedOn)), days: daysInMonth(period) - joinDay + 1 })
      : undefined;

  const save = () => {
    const e164 = normalizeIndianMobile(phone);
    const next: Errors = {
      name: name.trim() ? undefined : t('common.required'),
      batch: bId ? undefined : t('common.required'),
      parentName: parentName.trim() ? undefined : t('common.required'),
      phone: e164 ? undefined : t('students.form.phoneInvalid'),
      fee: paise ? undefined : t('onboarding.batch.feeInvalid'),
      joinedOn: joinedOn <= today ? undefined : t('students.form.futureJoin'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !e164 || !paise) return;
    const input = {
      batchId: bId,
      name: name.trim(),
      className: className.trim() || undefined,
      parentName: parentName.trim(),
      parentPhone: e164,
      parentLocale: lang === 'same' ? undefined : lang,
      monthlyFee: paise,
      dueDay: Number(dueDay),
      joinedOn,
    };
    const done = (msg: string) => {
      router.back();
      showToast({ message: msg });
    };
    if (editing) {
      update.mutate(input, { onSuccess: () => done(t('students.form.updated')), onError: () => setErrors({ form: t('common.errorGeneric') }) });
      return;
    }
    guard({ name: input.name }, () => create.mutate(input, {
      onSuccess: (s) => {
        done(t('students.form.saved', { name: s.name }));
        if (welcome) sendWelcome.mutate({ student: s, tutor }, { onError: () => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' }) });
      },
      onError: () => setErrors({ form: t('common.errorGeneric') }),
    }));
  };

  return (
    <Screen
      header={<TopBar title={t(editing ? 'students.form.editTitle' : 'students.form.newTitle')} />}
      footer={
        <>
          {!editing ? (
            <View style={styles.toggle}>
              <ToggleRow title={t('students.form.welcome')} sub={t('students.form.welcomeSub')} value={welcome} onChange={setWelcome} />
            </View>
          ) : null}
          {errors.form ? (
            <Text variant="label" color="danger">
              {errors.form}
            </Text>
          ) : null}
          <Button label={t(editing ? 'students.form.saveChanges' : 'students.form.save')} onPress={save} loading={saving} />
        </>
      }>
      <Text variant="overline" color="muted">
        {t('students.form.student')}
      </Text>
      <Field
        label={t('students.form.name')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          clear('name');
        }}
        autoCapitalize="words"
        error={errors.name}
      />
      <Field label={t('students.form.className')} value={className} onChangeText={setClassName} placeholder={t('students.form.classNamePh')} autoCapitalize="words" />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('students.form.batch')}
        </Text>
        {batches.length ? (
          <Pills options={batches.map((b) => ({ value: b.id, label: b.name }))} selected={bId ? [bId] : []} onChange={([v]) => v && pickBatch(v)} />
        ) : (
          <>
            <Note tone="warning">{t('students.form.noBatches')}</Note>
            <Button kind="secondary" label={t('students.form.createBatch')} onPress={() => router.push('/batches/new')} />
          </>
        )}
        {errors.batch ? (
          <Text variant="caption" color="danger">
            {errors.batch}
          </Text>
        ) : null}
      </View>

      <Text variant="overline" color="muted">
        {t('students.form.parent')}
      </Text>
      <Field
        label={t('students.form.parentName')}
        value={parentName}
        onChangeText={(v) => {
          setParentName(v);
          clear('parentName');
        }}
        placeholder={t('students.form.parentNamePh')}
        autoCapitalize="words"
        error={errors.parentName}
      />
      <Field
        label={t('students.form.parentPhone')}
        value={phone}
        onChangeText={(v) => {
          setPhone(v.replace(/[^\d\s+]/g, ''));
          clear('phone');
        }}
        prefix="+91"
        icon={<Phone color={colors.muted} size={20} />}
        keyboardType="phone-pad"
        maxLength={14}
        helper={t('students.form.parentPhoneHelper')}
        error={errors.phone}
      />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('students.form.parentLanguage')}
        </Text>
        <Pills
          options={[{ value: 'same' as Lang, label: t('students.form.sameAsMine') }, ...(['en', 'mr', 'hi'] as const).map((l) => ({ value: l as Lang, label: LANG_LABEL[l] }))]}
          selected={[lang]}
          onChange={([v]) => v && setLang(v)}
        />
      </View>

      <Text variant="overline" color="muted">
        {t('students.form.fees')}
      </Text>
      <Field
        label={t('students.form.fee')}
        value={fee}
        onChangeText={(v) => {
          setFee(v.replace(/[^\d,]/g, ''));
          setTouched((x) => ({ ...x, fee: true }));
          clear('fee');
        }}
        prefix="₹"
        keyboardType="number-pad"
        helper={batch ? t('students.form.feeHelper', { amount: formatRupees(batch.monthlyFee) }) : undefined}
        error={errors.fee}
      />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('students.form.dueDay')}
        </Text>
        <DuePills
          value={dueDay}
          onChange={(d) => {
            setDueDay(d);
            setTouched((x) => ({ ...x, dueDay: true }));
          }}
        />
      </View>
      <DateField
        label={t('students.form.joinedOn')}
        value={joinedOn}
        onChange={(d) => {
          setJoinedOn(d);
          clear('joinedOn');
        }}
        max={today}
        thisYear={year}
        error={errors.joinedOn}
      />
      {feeHelper ? <Note tone={editing ? 'info' : 'accent'}>{feeHelper}</Note> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  toggle: { backgroundColor: colors.bg, borderRadius: radius.md, overflow: 'hidden' },
});
