import { formatRupees, istDateOf, PRICES, yearlySaving } from '@gurukool/shared';
import { Redirect } from 'expo-router';
import { ArrowsClockwise, CaretRight, CreditCard, XCircle } from 'phosphor-react-native';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { formatDay } from '@/lib/dates';
import { clock } from '@/services/clock';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { usePlanChange } from '../hooks/useBilling';
import { usePlan } from '../hooks/usePlan';

/** Play's subscription page for this app (cancel, payment method, invoices). */
const playSubscriptions = (sku: string) => `https://play.google.com/store/account/subscriptions?sku=${sku}&package=app.gurukool.com`;
/** Messages Gurukool sent for the tutor this month: 0 until automatic sends arrive (spec 104). */
const SENT_FOR_YOU = 0;

/** G37 — Your plan: what you pay, when it renews, switch to yearly, Play billing, cancel or keep Pro. */
export function ManagePlanScreen() {
  const { t } = useTranslation();
  const plan = usePlan();
  const cancel = usePlanChange('cancel');
  const resume = usePlanChange('resume');
  const switchYearly = usePlanChange('switchToYearly');
  const [confirm, setConfirm] = useState<'cancel' | 'switch' | null>(null);
  const header = <TopBar title={t('plan.manage.title')} />;

  if (plan.isPending) {
    return (
      <Screen header={header}>
        <Skeleton height={240} />
      </Screen>
    );
  }
  if (!plan.isPro) return <Redirect href="/paywall" />;

  const date = plan.renewsAt ? formatDay(istDateOf(plan.renewsAt), t, clock.todayIST().slice(0, 4)) : '';
  const yearly = plan.period === 'yearly';
  const failed = () => showToast({ message: t('common.errorGeneric'), tone: 'danger' });
  const sku = yearly ? 'pro_yearly' : 'pro_monthly';

  return (
    <Screen header={header}>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text variant="overline" color="accentText" style={styles.flex}>
            {t(yearly ? 'plan.manage.yearly' : 'plan.manage.monthly')}
          </Text>
          <View style={[styles.chip, plan.cancelled ? styles.chipEnds : styles.chipActive]}>
            <Text variant="label" color={plan.cancelled ? 'warning' : 'success'}>
              {plan.cancelled ? t('plan.manage.ends', { date }) : t('plan.manage.active')}
            </Text>
          </View>
        </View>
        <Text variant="display">
          {yearly ? t('plan.manage.priceYearly', { price: formatRupees(PRICES.proYearly) }) : t('plan.manage.priceMonthly', { price: formatRupees(PRICES.proMonthly) })}
        </Text>
        <Text color="ink2">{plan.cancelled ? t('plan.manage.endsLong', { date }) : t('plan.manage.renews', { date })}</Text>
        {plan.switchTo === 'yearly' && !plan.cancelled ? (
          <Text variant="caption" color="muted">
            {t('plan.manage.switchPending', { date })}
          </Text>
        ) : null}
      </View>

      <View style={styles.stats}>
        <Stat label={t('plan.manage.students')} value={String(plan.activeStudents)} sub={t('plan.manage.noLimit')} />
        <Stat label={t('plan.manage.sent')} value={String(SENT_FOR_YOU)} sub={t('plan.manage.sentSub')} />
      </View>

      <View style={styles.list}>
        {!yearly && !plan.cancelled && plan.switchTo !== 'yearly' ? (
          <Row
            icon={<ArrowsClockwise color={colors.ink} size={20} />}
            title={t('plan.manage.switch')}
            sub={t('plan.manage.switchSub', { price: formatRupees(PRICES.proYearly), saving: formatRupees(yearlySaving()) })}
            onPress={() => setConfirm(confirm === 'switch' ? null : 'switch')}
          />
        ) : null}
        <Row
          last={plan.cancelled}
          icon={<CreditCard color={colors.ink} size={20} />}
          title={t('plan.manage.billing')}
          sub={t('plan.manage.billingSub')}
          onPress={() => void Linking.openURL(playSubscriptions(sku))}
        />
        {plan.cancelled ? null : (
          <Row
            last
            icon={<XCircle color={colors.danger} size={20} />}
            title={t('plan.manage.cancel')}
            sub={t('plan.manage.cancelSub', { date })}
            danger
            onPress={() => setConfirm(confirm === 'cancel' ? null : 'cancel')}
          />
        )}
      </View>

      {confirm === 'switch' ? (
        <View style={styles.confirm}>
          <Text>{t('plan.manage.switchConfirm', { date, price: formatRupees(PRICES.proYearly) })}</Text>
          <Button
            label={t('plan.manage.switchYes')}
            loading={switchYearly.isPending}
            onPress={() =>
              switchYearly.mutate(undefined, {
                onSuccess: () => {
                  setConfirm(null);
                  showToast({ message: t('plan.manage.switched', { date }) });
                },
                onError: failed,
              })
            }
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirm(null)} />
        </View>
      ) : null}
      {confirm === 'cancel' ? (
        <View style={[styles.confirm, styles.confirmDanger]}>
          <Text>{t('plan.manage.cancelConfirm')}</Text>
          <Button
            label={t('plan.manage.cancel')}
            loading={cancel.isPending}
            onPress={() =>
              cancel.mutate(undefined, {
                onSuccess: () => {
                  setConfirm(null);
                  showToast({ message: t('plan.manage.cancelled', { date }) });
                },
                onError: failed,
              })
            }
          />
          <Button kind="secondary" label={t('plan.manage.keep')} onPress={() => setConfirm(null)} />
        </View>
      ) : null}
      {plan.cancelled ? (
        <Button
          label={t('plan.manage.keep')}
          loading={resume.isPending}
          onPress={() => resume.mutate(undefined, { onSuccess: () => showToast({ message: t('plan.manage.resumed', { date }) }), onError: failed })}
        />
      ) : null}
    </Screen>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}, ${sub}`}>
      <Text variant="overline" color="muted">
        {label}
      </Text>
      <Text variant="display" style={styles.num}>
        {value}
      </Text>
      <Text variant="caption" color="muted">
        {sub}
      </Text>
    </View>
  );
}

function Row({ icon, title, sub, onPress, danger, last }: { icon: React.ReactNode; title: string; sub: string; onPress: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} onPress={onPress} style={[styles.item, !last && styles.divider]}>
      {icon}
      <View style={styles.flex}>
        <Text variant="bodyStrong" color={danger ? 'danger' : 'ink'}>
          {title}
        </Text>
        <Text variant="caption" color="muted">
          {sub}
        </Text>
      </View>
      <CaretRight color={colors.muted} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chip: { borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 },
  chipActive: { backgroundColor: colors.successSoft },
  chipEnds: { backgroundColor: colors.warningSoft },
  stats: { flexDirection: 'row', gap: space.md },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: 2 },
  num: { fontVariant: ['tabular-nums'] },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  confirm: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  confirmDanger: { backgroundColor: colors.dangerSoft },
});
