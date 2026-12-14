import { formatIndianMobile, formatRupees, stillDue, type Batch, type Due, type Payment, type Student, type Tutor } from '@gurukool/shared';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StatusChip, Text } from '@/components/ui';
import { formatDay, formatPeriod } from '@/lib/dates';
import { colors, radius, space } from '@/theme/tokens';

type Props = { payment: Payment; due: Due; student: Student; batch?: Batch; tutor: Tutor; thisYear: string };

/** The receipt as the parent sees it (G12, and later P03). "Made with Gurukool" goes away on Pro (spec 006). */
export function ReceiptCard({ payment, due, student, batch, tutor, thisYear, branded = true }: Props & { branded?: boolean }) {
  const { t } = useTranslation();
  const balance = stillDue(due);
  const rows: [string, string][] = [
    [t('fees.receipt.student'), student.name],
    ...(batch ? ([[t('fees.receipt.batch'), batch.name]] as [string, string][]) : []),
    // A receipt always names the year.
    [t('fees.receipt.for'), `${formatPeriod(due.period, t)} ${due.period.slice(0, 4)}`],
    [t('fees.receipt.paidOn'), formatDay(payment.receivedOn, t, thisYear)],
    [t('fees.receipt.method'), t(`common.method.${payment.method}`)],
    ...(payment.utrLast4 ? ([[t('fees.receipt.reference'), `••••${payment.utrLast4}`]] as [string, string][]) : []),
  ];
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text variant="subtitle">{tutor.className}</Text>
          <Text variant="caption" color="muted">
            {[tutor.town, formatIndianMobile(tutor.phone)].filter(Boolean).join(' · ')}
          </Text>
          {tutor.receiptAddress ? (
            <Text variant="caption" color="muted">
              {tutor.receiptAddress}
            </Text>
          ) : null}
        </View>
        <StatusChip status={balance > 0 ? 'partial' : 'paid'} />
      </View>
      <View style={styles.rule} />
      <Text variant="caption" color="muted">
        {t('fees.receipt.no', { no: payment.receiptNo })}
      </Text>
      {rows.map(([k, v]) => (
        <View key={k} style={styles.row}>
          <Text variant="body" color="muted" style={styles.flex}>
            {k}
          </Text>
          <Text variant="body">{v}</Text>
        </View>
      ))}
      <View style={styles.rule} />
      <View style={styles.row}>
        <Text variant="bodyStrong" style={styles.flex}>
          {t('fees.receipt.received')}
        </Text>
        <Text variant="amount" style={styles.amount}>
          {formatRupees(payment.amount)}
        </Text>
      </View>
      {balance > 0 ? (
        <View style={styles.row}>
          <Text variant="body" color="danger" style={styles.flex}>
            {t('fees.receipt.balance')}
          </Text>
          <Text variant="bodyStrong" color="danger">
            {formatRupees(balance)}
          </Text>
        </View>
      ) : null}
      {branded ? (
        <Text variant="caption" color="muted" style={styles.center}>
          {t('fees.receipt.madeWith')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingVertical: space.xxl, paddingHorizontal: space.xl, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  flex: { flex: 1 },
  rule: { height: 1, backgroundColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  amount: { fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] },
  center: { textAlign: 'center' },
});
