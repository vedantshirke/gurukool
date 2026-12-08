import { formatIndianMobile, formatRupees, parseRupees, stillDue, type Due, type Payment, type Student, type Tutor } from '@gurukool/shared';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarBlank } from 'phosphor-react-native';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Pills, SelectField, Sheet, Text, ToggleRow } from '@/components/ui';
import { useTutor } from '@/features/shared/hooks/useCore';
import { formatDay, formatPeriod, isoToPickerDate, pickerDateToIso } from '@/lib/dates';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useDueDetail, useRecordPayment } from '../hooks/useFees';
import { receiptMessage } from '../lib/message';

type Method = Extract<Payment['method'], 'cash' | 'upi' | 'bank'>;
const METHODS: Method[] = ['cash', 'upi', 'bank'];

/** G11 — Record a payment (form sheet): cash, UPI outside the link or bank; part payments allowed. */
export function RecordPaymentScreen() {
  const { t } = useTranslation();
  const { dueId = '' } = useLocalSearchParams<{ dueId: string }>();
  const { isPending, due, student } = useDueDetail(dueId);
  const tutor = useTutor();

  if (isPending || tutor.isPending) return <Sheet>{null}</Sheet>;
  if (!due || !student || !tutor.data || stillDue(due) === 0 || due.status === 'waived') {
    return (
      <Sheet>
        <Text variant="body">{t('fees.confirm.gone')}</Text>
        <Button kind="secondary" label={t('common.close')} onPress={() => router.back()} />
      </Sheet>
    );
  }
  return <RecordForm due={due} student={student} tutor={tutor.data} />;
}

function RecordForm({ due, student, tutor }: { due: Due; student: Student; tutor: Tutor }) {
  const { t } = useTranslation();
  const record = useRecordPayment();
  const today = clock.todayIST();
  const year = today.slice(0, 4);
  const remaining = stillDue(due);
  const [method, setMethod] = useState<Method>('cash');
  const [amount, setAmount] = useState(formatRupees(remaining).replace('₹', ''));
  const [date, setDate] = useState(today);
  const [picking, setPicking] = useState(false);
  const [sendReceipt, setSendReceipt] = useState(true);
  const [error, setError] = useState<string>();

  const save = () => {
    const paise = parseRupees(amount);
    if (!paise) return setError(t('fees.record.invalid'));
    if (paise > remaining) return setError(t('fees.record.tooMuch', { amount: formatRupees(remaining) }));
    record.mutate(
      { dueId: due.id, amount: paise, method, receivedOn: date },
      {
        onSuccess: (payment) => {
          router.back();
          const view = { label: t('fees.confirm.viewReceipt'), onPress: () => router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: payment.id } }) };
          showToast({ message: t('fees.record.saved'), action: view });
          if (sendReceipt) {
            share.openWhatsApp(student.parentPhone, receiptMessage(payment, due, student, tutor)).catch(() =>
              showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' }),
            );
          }
        },
        onError: () => setError(t('common.errorGeneric')),
      },
    );
  };

  return (
    <Sheet title={t('fees.record.title', { name: student.name })}>
      <Text variant="body" color="muted">
        {t('fees.record.sub', { month: formatPeriod(due.period, t, year), amount: formatRupees(remaining) })}
      </Text>
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('fees.record.how')}
        </Text>
        <Pills options={METHODS.map((m) => ({ value: m, label: t(`common.method.${m}`) }))} selected={[method]} onChange={([m]) => m && setMethod(m)} />
      </View>
      <View style={styles.two}>
        <View style={styles.cell}>
          <Field
            label={t('fees.record.amount')}
            value={amount}
            onChangeText={(v) => {
              setAmount(v.replace(/[^\d,]/g, ''));
              if (error) setError(undefined);
            }}
            prefix="₹"
            keyboardType="number-pad"
            error={error}
          />
        </View>
        <View style={styles.cell}>
          <SelectField label={t('common.date')} value={formatDay(date, t, year)} onPress={() => setPicking((p) => !p)} icon={<CalendarBlank color={colors.muted} size={20} />} />
        </View>
      </View>
      {picking ? (
        <DateTimePicker
          value={isoToPickerDate(date)}
          mode="date"
          maximumDate={isoToPickerDate(today)}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, d) => {
            if (Platform.OS !== 'ios') setPicking(false);
            if (event.type === 'set' && d) setDate(pickerDateToIso(d));
          }}
        />
      ) : null}
      <Text variant="caption" color="muted">
        {t('fees.record.partialHint')}
      </Text>
      <View style={styles.toggle}>
        <ToggleRow
          title={t('fees.record.sendReceipt')}
          sub={t('fees.record.sendReceiptTo', { parent: student.parentName, phone: formatIndianMobile(student.parentPhone) })}
          value={sendReceipt}
          onChange={setSendReceipt}
        />
      </View>
      <Button label={t('fees.record.save')} onPress={save} loading={record.isPending} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, alignItems: 'flex-start' },
  // Side by side from 352 pt wide; stacked on a 360 screen (320 pt of content), where a date wouldn't fit.
  cell: { flex: 1, minWidth: 170 },
  toggle: { backgroundColor: colors.bg, borderRadius: radius.md, overflow: 'hidden' },
});
