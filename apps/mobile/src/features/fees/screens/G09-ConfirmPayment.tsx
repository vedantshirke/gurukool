import { formatRupees } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Note, Sheet, StatusChip, Text } from '@/components/ui';
import { formatDateTime, formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useConfirmClaim, useDueDetail, useRejectClaim } from '../hooks/useFees';

/** G09 — Confirm payment (form sheet): the tutor checks their UPI app, then confirms or rejects a parent's claim. */
export function ConfirmPaymentScreen() {
  const { t } = useTranslation();
  const { dueId = '' } = useLocalSearchParams<{ dueId: string }>();
  const { isPending, due, student } = useDueDetail(dueId);
  const confirm = useConfirmClaim();
  const reject = useRejectClaim();
  const busy = confirm.isPending || reject.isPending;
  const year = clock.todayIST().slice(0, 4);

  if (isPending) return <Sheet standalone>{null}</Sheet>;

  if (!due || !student || due.status !== 'claimed') {
    return (
      <Sheet>
        <Text variant="body">{t('fees.confirm.gone')}</Text>
        <Button kind="secondary" label={t('common.close')} onPress={() => router.back()} />
      </Sheet>
    );
  }

  const amount = formatRupees(due.amount - due.amountPaid);
  const error = confirm.isError || reject.isError ? t('common.errorGeneric') : undefined;

  return (
    <Sheet>
      <StatusChip status="claimed" />
      <Text variant="title" accessibilityRole="header">
        {t('fees.confirm.title', { name: student.name.split(' ')[0] })}
      </Text>
      <View style={styles.card}>
        <Text variant="subtitle" style={styles.amount}>
          {t('fees.confirm.feeFor', { amount, month: formatPeriod(due.period, t, year) })}
        </Text>
        {due.claimedAt ? (
          <Text variant="body" color="muted">
            {t('fees.confirm.markedAt', { date: formatDateTime(due.claimedAt, t, year) })}
          </Text>
        ) : null}
        {due.claimUtrLast4 ? (
          <Text variant="body" color="muted">
            {t('fees.confirm.utr', { last4: due.claimUtrLast4 })}
          </Text>
        ) : null}
      </View>
      <Note>{t('fees.confirm.check', { amount })}</Note>
      {error ? (
        <Text variant="label" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button
        label={t('fees.confirm.yes')}
        loading={confirm.isPending}
        disabled={busy}
        onPress={() =>
          confirm.mutate(due.id, {
            onSuccess: (payment) => {
              router.back();
              showToast({
                message: t('fees.confirm.confirmed'),
                action: { label: t('fees.confirm.viewReceipt'), onPress: () => router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: payment.id } }) },
              });
            },
          })
        }
      />
      <Button
        kind="secondary"
        label={t('fees.confirm.no')}
        loading={reject.isPending}
        disabled={busy}
        onPress={() =>
          reject.mutate(due.id, {
            onSuccess: () => {
              router.back();
              showToast({ message: t('fees.confirm.rejected') });
            },
          })
        }
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  amount: { fontVariant: ['tabular-nums'] },
});
