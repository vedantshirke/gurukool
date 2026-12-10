import { formatRupees } from '@gurukool/shared';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProgressBar, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { colors, radius, space } from '@/theme/tokens';

import { StatCard } from '../components/StatCard';
import { useReport } from '../hooks/useReport';

/** G13 — Monthly report (in-app, free). The Excel export is Pro and arrives with spec 006. */
export function ReportScreen() {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const { period = today.slice(0, 7) } = useLocalSearchParams<{ period?: string }>();
  const month = formatPeriod(period, t, today.slice(0, 4));
  const { isPending, isError, report, hasDues } = useReport(period);
  const header = <TopBar title={t('fees.report.title', { month })} />;

  if (isPending || isError || !report) {
    return (
      <Screen header={header}>
        {isError ? <Text>{t('common.errorGeneric')}</Text> : <Skeleton height={240} />}
      </Screen>
    );
  }
  if (!hasDues) {
    return (
      <Screen header={header}>
        <Text variant="body" color="muted">
          {t('fees.report.empty', { month })}
        </Text>
      </Screen>
    );
  }

  const pct = report.expected ? Math.round((report.collected / report.expected) * 100) : 0;
  return (
    <Screen header={header}>
      <View style={styles.grid}>
        <StatCard label={t('fees.report.collected')} value={formatRupees(report.collected)} sub={t('fees.report.collectedSub', { pct, total: formatRupees(report.expected) })} />
        <StatCard label={t('fees.report.pending')} value={formatRupees(report.pending)} sub={t('fees.report.pendingSub', { count: report.pendingCount })} valueColor="danger" />
      </View>
      <View style={styles.grid}>
        <StatCard label={t('fees.report.onTime')} value={String(report.paidOnTime)} sub={t('fees.report.onTimeSub')} />
        <StatCard
          label={t('fees.report.delay')}
          value={report.avgDelayDays == null ? t('fees.report.delayNone') : t('fees.report.delayValue', { count: report.avgDelayDays, days: report.avgDelayDays })}
          sub={t('fees.report.delaySub')}
        />
      </View>
      {report.byBatch.length ? (
        <View style={styles.card}>
          <Text variant="overline" color="muted" accessibilityRole="header">
            {t('fees.report.byBatch')}
          </Text>
          {report.byBatch.map((b) => (
            <View key={b.batchId} style={styles.batch} accessible accessibilityLabel={`${b.name}: ${formatRupees(b.collected)} / ${formatRupees(b.expected)}`}>
              <View style={styles.row}>
                <Text variant="bodyStrong" style={styles.flex}>
                  {b.name}
                </Text>
                <Text variant="label" style={styles.num}>
                  {`${formatRupees(b.collected)} / ${formatRupees(b.expected)}`}
                </Text>
              </View>
              <ProgressBar value={b.expected ? b.collected / b.expected : 0} height={10} />
            </View>
          ))}
        </View>
      ) : null}
      {report.byMethod.length ? (
        <View style={styles.card}>
          <Text variant="overline" color="muted" accessibilityRole="header">
            {t('fees.report.howPaid')}
          </Text>
          {report.byMethod.map((m) => (
            <View key={m.method} style={styles.row}>
              <Text variant="body" color="muted" style={styles.flex}>
                {t(`common.method.${m.method}`)}
              </Text>
              <Text variant="bodyStrong" style={styles.num}>
                {String(m.count)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: 14 },
  batch: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  num: { fontVariant: ['tabular-nums'] },
});
