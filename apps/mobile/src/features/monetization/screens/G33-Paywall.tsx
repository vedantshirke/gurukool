import { formatRupees, FREE_STUDENT_LIMIT, PRICES, yearlySaving, type BillingProduct } from '@gurukool/shared';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ChatCircleText, FileXls, PaperPlaneTilt, Receipt, Users, X } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text } from '@/components/ui';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { Benefit } from '../components/Benefit';
import { usePurchase, useRestore } from '../hooks/useBilling';
import { usePlan } from '../hooks/usePlan';

/** G33 — Gurukool Pro: what it adds, monthly or yearly, buy or restore (Play Billing mocked until spec 105). */
export function PaywallScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ reason?: string; name?: string }>();
  const plan = usePlan();
  const [period, setPeriod] = useState<BillingProduct['period']>('monthly');
  const purchase = usePurchase();
  const restore = useRestore();
  const busy = purchase.isPending || restore.isPending;
  // A paywall opened while already Pro (stale link) shows the plan instead — but not right after buying here.
  if (!plan.isPending && plan.isPro && !purchase.isSuccess && !restore.isSuccess) return <Redirect href="/manage-plan" />;

  const icon = (I: typeof Users) => <I color={colors.accentText} size={22} />;
  const toWelcome = () => router.replace({ pathname: '/pro-welcome', params: params.name ? { name: params.name } : {} });
  const buy = () =>
    purchase.mutate(period === 'yearly' ? 'pro_yearly' : 'pro_monthly', {
      onSuccess: (r) => {
        if (r.status === 'purchased') toWelcome();
      },
      onError: () => showToast({ message: t('plan.paywall.failed'), tone: 'danger' }),
    });
  const onRestore = () =>
    restore.mutate(undefined, {
      onSuccess: (r) => {
        if (r.status === 'restored') {
          showToast({ message: t('plan.paywall.restored') });
          toWelcome();
        } else showToast({ message: t('plan.paywall.noRestore') });
      },
      onError: () => showToast({ message: t('plan.paywall.failed'), tone: 'danger' }),
    });

  return (
    <Screen
      footer={
        <View style={styles.footer}>
          <Button
            label={period === 'yearly' ? t('plan.paywall.startYearly', { price: formatRupees(PRICES.proYearly) }) : t('plan.paywall.startMonthly', { price: formatRupees(PRICES.proMonthly) })}
            loading={purchase.isPending}
            disabled={busy}
            onPress={buy}
          />
          <Pressable accessibilityRole="button" disabled={busy} onPress={onRestore} style={styles.textBtn}>
            <Text variant="bodyStrong" color="accentText">
              {t('plan.paywall.restore')}
            </Text>
          </Pressable>
        </View>
      }>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('plan.paywall.close')} disabled={busy} onPress={() => router.back()} style={styles.close}>
          <X color={colors.ink} size={22} />
        </Pressable>
      </View>
      <View style={styles.hero}>
        <Text variant="overline" color="accentText">
          {t('plan.paywall.overline')}
        </Text>
        <Text variant="display" accessibilityRole="header">
          {t('plan.paywall.title')}
        </Text>
      </View>
      <View style={styles.benefits}>
        <Benefit icon={icon(Users)} title={t('plan.benefit.students')} sub={t('plan.benefit.studentsSub', { limit: FREE_STUDENT_LIMIT })} />
        <Benefit icon={icon(PaperPlaneTilt)} title={t('plan.benefit.auto')} sub={t('plan.benefit.autoSub')} />
        <Benefit icon={icon(ChatCircleText)} title={t('plan.benefit.absent')} sub={t('plan.benefit.absentSub')} />
        <Benefit icon={icon(Receipt)} title={t('plan.benefit.brand')} sub={t('plan.benefit.brandSub')} />
        <Benefit icon={icon(FileXls)} title={t('plan.benefit.report')} sub={t('plan.benefit.reportSub')} />
      </View>
      <Text variant="overline" color="muted">
        {t('plan.paywall.choose')}
      </Text>
      <View style={styles.plans} accessibilityRole="radiogroup">
        <PlanCard on={period === 'monthly'} onPress={() => setPeriod('monthly')} title={t('plan.paywall.monthly')} price={formatRupees(PRICES.proMonthly)} sub={t('plan.paywall.perMonth')} />
        <PlanCard
          on={period === 'yearly'}
          onPress={() => setPeriod('yearly')}
          title={t('plan.paywall.yearly')}
          price={formatRupees(PRICES.proYearly)}
          sub={t('plan.paywall.yearlyMonthly', { amount: formatRupees(Math.round(PRICES.proYearly / 12 / 100) * 100) })}
          badge={yearlySaving() > 0 ? t('plan.paywall.free2') : undefined}
        />
      </View>
      <Text variant="caption" color="muted">
        {t('plan.paywall.note')}
      </Text>
    </Screen>
  );
}

function PlanCard({ on, onPress, title, price, sub, badge }: { on: boolean; onPress: () => void; title: string; price: string; sub: string; badge?: string }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={[title, price, sub, badge].filter(Boolean).join(', ')} onPress={onPress} style={[styles.plan, on && styles.planOn]}>
      {badge ? (
        <View style={styles.badge}>
          <Text variant="label" color="onInk">
            {badge}
          </Text>
        </View>
      ) : null}
      <Text variant="label" color="ink2">
        {title}
      </Text>
      <Text variant="title" style={styles.price}>
        {price}
      </Text>
      <Text variant="caption" color="muted">
        {sub}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'flex-end' },
  close: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginRight: -space.sm },
  hero: { gap: space.xs },
  benefits: { gap: space.xs, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg },
  plans: { flexDirection: 'row', gap: space.md },
  plan: { flex: 1, gap: 2, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.line, minHeight: 104 },
  planOn: { borderColor: colors.accent },
  price: { fontVariant: ['tabular-nums'] },
  badge: { position: 'absolute', top: -11, right: space.md, backgroundColor: colors.success, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
  footer: { gap: space.xs },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
