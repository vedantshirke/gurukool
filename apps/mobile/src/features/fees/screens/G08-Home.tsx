import { router } from 'expo-router';
import { Bell, WhatsappLogo } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Skeleton, Text } from '@/components/ui';
import { formatDay, formatPeriod } from '@/lib/dates';
import { colors, radius, space } from '@/theme/tokens';

import { CollectedCard } from '../components/CollectedCard';
import { FeeSection } from '../components/FeeSection';
import { FirstDayCard } from '../components/FirstDayCard';
import { useHome, type FeeRowData } from '../hooks/useFees';

/** G08 — Home: this month's fees at a glance (and G15, the first-day state before any student exists). */
export function HomeScreen() {
  const { t } = useTranslation();
  const home = useHome();
  const year = home.today.slice(0, 4);
  const month = formatPeriod(home.period, t);

  if (home.state === 'loading') {
    return (
      <Screen inTabs>
        <Skeleton height={56} width="60%" />
        <Skeleton height={168} r={radius.xl} />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={64} />
        ))}
      </Screen>
    );
  }

  if (home.state === 'error') {
    return (
      <Screen inTabs>
        <View style={styles.error}>
          <Text variant="title">{t('fees.home.errorTitle')}</Text>
          <Button kind="secondary" label={t('fees.home.retry')} onPress={() => void home.refetch()} />
        </View>
      </Screen>
    );
  }

  if (home.state === 'firstDay') {
    const first = home.tutor?.name.trim().split(/\s+/)[0] ?? '';
    const batchId = home.batches[0]?.id;
    return (
      <Screen inTabs>
        <Header title={t('fees.home.firstDay.title', { name: first })} subtitle={home.tutor?.className} />
        <FirstDayCard
          month={month}
          hasBatch={home.batches.length > 0}
          onAddStudents={() => router.push(batchId ? { pathname: '/student/new', params: { batchId } } : '/student/new')}
        />
      </Screen>
    );
  }

  const open = (r: FeeRowData) => {
    if (r.due.status === 'claimed') router.push({ pathname: '/confirm-payment/[dueId]', params: { dueId: r.due.id } });
    else if (r.due.status === 'paid' && r.latestPaymentId) router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: r.latestPaymentId } });
    else router.push({ pathname: '/record-payment/[dueId]', params: { dueId: r.due.id } });
  };
  const s = home.sections;
  const upcomingDate = s.upcoming[0] ? formatDay(s.upcoming[0].due.dueDate, t, year) : '';

  return (
    <Screen inTabs onRefresh={() => void home.refetch()} refreshing={home.isRefetching}>
      <Header
        title={t('fees.home.title', { month })}
        subtitle={home.tutor?.className}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={home.unread ? `${t('fees.home.notifications')}, ${t('fees.home.unread', { count: home.unread })}` : t('fees.home.notifications')}
            onPress={() => router.push('/notifications')}
            style={styles.bell}>
            <Bell color={colors.ink} size={22} />
            {home.unread ? <View style={styles.dot} /> : null}
          </Pressable>
        }
      />
      <CollectedCard {...home.summary} onReport={() => router.push('/report')} />
      {home.toRemind > 0 ? (
        <Button
          kind="whatsapp"
          icon={<WhatsappLogo color={colors.onInk} size={20} />}
          label={t('fees.home.sendReminders', { count: home.toRemind })}
          onPress={() => router.push('/reminders')}
        />
      ) : null}
      {!home.hasMonthDues ? (
        <Text variant="body" color="muted">
          {t('fees.home.noDues', { month })}
        </Text>
      ) : null}
      <FeeSection title={t('fees.home.needsOk', { count: s.needsOk.length })} rows={s.needsOk} onRow={open} thisYear={year} />
      <FeeSection title={t('fees.home.overdue', { count: s.overdue.length })} rows={s.overdue} onRow={open} limit={3} thisYear={year} />
      <FeeSection title={t('fees.home.due', { date: upcomingDate, count: s.upcoming.length })} rows={s.upcoming} onRow={open} limit={3} thisYear={year} />
      <FeeSection title={t('fees.home.paid', { count: s.paid.length })} rows={s.paid} onRow={open} limit={3} thisYear={year} />
    </Screen>
  );
}

function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {subtitle ? (
          <Text variant="label" color="muted">
            {subtitle}
          </Text>
        ) : null}
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerText: { flex: 1, gap: 2 },
  bell: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 11, right: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 1.5, borderColor: colors.surface },
  error: { gap: space.lg, paddingTop: space.xxxl },
});
