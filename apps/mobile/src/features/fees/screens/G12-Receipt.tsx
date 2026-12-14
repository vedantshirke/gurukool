import { useLocalSearchParams } from 'expo-router';
import { ShareNetwork, WhatsappLogo } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { usePlan } from '@/features/monetization/hooks/usePlan';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, space } from '@/theme/tokens';

import { ReceiptCard } from '../components/ReceiptCard';
import { useReceipt } from '../hooks/useReceipt';
import { receiptMessage } from '../lib/message';

/** G12 — Receipt: what the parent gets, with Share and Resend on WhatsApp. */
export function ReceiptScreen() {
  const { t } = useTranslation();
  const plan = usePlan();
  const { paymentId = '' } = useLocalSearchParams<{ paymentId: string }>();
  const r = useReceipt(paymentId);
  const header = <TopBar title={t('fees.receipt.title')} />;

  if (r.isPending) {
    return (
      <Screen header={header}>
        <Skeleton height={420} />
      </Screen>
    );
  }
  const { payment, due, student, tutor, batch } = r;
  if (!payment || !due || !student || !tutor) {
    return (
      <Screen header={header}>
        <Text variant="body">{t('fees.receipt.notFound')}</Text>
      </Screen>
    );
  }

  const message = receiptMessage(payment, due, student, tutor);
  const failed = () => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' });

  return (
    <Screen
      header={header}
      footer={
        <View style={styles.actions}>
          <View style={styles.cell}>
            <Button kind="secondary" icon={<ShareNetwork color={colors.ink} size={20} />} label={t('fees.receipt.share')} onPress={() => void share.shareText(message).catch(() => undefined)} />
          </View>
          <View style={styles.cellWide}>
            <Button
              kind="whatsapp"
              icon={<WhatsappLogo color={colors.onInk} size={20} />}
              label={t('fees.receipt.resend')}
              onPress={() => void share.openWhatsApp(student.parentPhone, message).catch(failed)}
            />
          </View>
        </View>
      }>
      <ReceiptCard payment={payment} due={due} student={student} batch={batch} tutor={tutor} thisYear={clock.todayIST().slice(0, 4)} branded={!plan.has('unbrandedReceipts')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm + 2 },
  cell: { flexGrow: 1, minWidth: 120 },
  cellWide: { flexGrow: 2, minWidth: 180 },
});
