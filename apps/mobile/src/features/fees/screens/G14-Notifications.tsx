import { formatRupees } from '@gurukool/shared';
import { router } from 'expo-router';
import { CheckCircle, Wallet } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { dayLabel, istClockOf } from '@/lib/dates';
import { formatClock } from '@/lib/time';
import { clock } from '@/services/clock';
import { colors, radius, space } from '@/theme/tokens';

import { useNotificationFeed } from '../hooks/useNotifications';

/** G14 — Notifications: parents' claims and payments, grouped by day; opening it marks everything read. */
export function NotificationsScreen() {
  const { t } = useTranslation();
  const feed = useNotificationFeed();
  const today = clock.todayIST();
  const header = <TopBar title={t('fees.notifications.title')} />;

  if (feed.isPending) {
    return (
      <Screen header={header}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={72} />
        ))}
      </Screen>
    );
  }
  if (feed.rows.length === 0) {
    return (
      <Screen header={header}>
        <Text variant="body" color="muted">
          {feed.isError ? t('common.errorGeneric') : t('fees.notifications.empty')}
        </Text>
      </Screen>
    );
  }

  const groups = new Map<string, typeof feed.rows>();
  for (const r of feed.rows) groups.set(r.day, [...(groups.get(r.day) ?? []), r]);

  return (
    <Screen header={header}>
      {[...groups.entries()].map(([day, rows]) => (
        <View key={day} style={styles.group}>
          <Text variant="overline" color="muted" accessibilityRole="header">
            {dayLabel(day, today, t)}
          </Text>
          {rows.map(({ n, due, student, payment, isNew }) => {
            const first = student.name.split(' ')[0];
            const claim = n.kind === 'claim';
            const title = claim
              ? t('fees.notifications.claim', { name: first, amount: formatRupees(due.amount) })
              : t('fees.notifications.payment', { name: first, amount: formatRupees(payment?.amount ?? due.amount) });
            const sub = claim ? t('fees.notifications.claimSub') : t('fees.notifications.paymentSub');
            const time = formatClock(istClockOf(n.createdAt), t);
            const Icon = claim ? Wallet : CheckCircle;
            return (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${sub}. ${time}`}
                onPress={() =>
                  claim
                    ? router.push({ pathname: '/confirm-payment/[dueId]', params: { dueId: due.id } })
                    : payment && router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: payment.id } })
                }
                style={[styles.row, isNew && styles.new]}>
                <View style={[styles.icon, { backgroundColor: claim ? colors.infoSoft : colors.successSoft }]}>
                  <Icon color={claim ? colors.info : colors.success} size={20} />
                </View>
                <View style={styles.text}>
                  <Text variant="bodyStrong">{title}</Text>
                  <Text variant="label" color="muted">
                    {sub}
                  </Text>
                  <Text variant="caption" color="muted">
                    {time}
                  </Text>
                </View>
                {isNew ? <View style={styles.dot} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.xs + 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: 14, paddingHorizontal: space.lg, borderRadius: radius.lg },
  new: { backgroundColor: colors.surface },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginTop: 6 },
});
