import { formatRupees, toCsv } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { FileXls } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, ProgressBar, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { ProChip } from '@/features/monetization/components/ProCard';
import { usePlan } from '@/features/monetization/hooks/usePlan';
import { useTutor } from '@/features/shared/hooks/useCore';
import { formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { reportFile } from '@/services/reportFile';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { StatCard } from '../components/StatCard';
import { useReport } from '../hooks/useReport';

/** G13 — Monthly report (in-app, free). The Excel (CSV) download is Pro (spec 006). */
export function ReportScreen() {
  const { t } = useTranslation();
  const today = clock.todayIST();
  const { period = today.slice(0, 7) } = useLocalSearchParams<{ period?: string }>();
  const month = formatPeriod(period, t, today.slice(0, 4));
  const { isPending, isError, report, rows, hasDues } = useReport(period);
  const plan = usePlan();
  const tutor = useTutor().data;
  const [downloading, setDownloading] = useState(false);
  const download = async () => {
    if (!plan.has('monthlyReport')) return router.push({ pathname: '/paywall', params: { reason: 'report' } });
    setDownloading(true);
    try {
      const header = ['student', 'parent', 'phone', 'batch', 'month', 'fee', 'paid', 'status', 'paidOn', 'method'].map((c) => t(`plan.report.col.${c}`));
      const body = rows.map((r) => [
        r.student,
        r.parent,
        r.phone,
        r.batch,
        formatPeriod(r.period, t, ''),
        r.fee / 100,
        r.paid / 100,
        t(`status.${r.status}`),
        r.paidOn ?? '',
        r.method ? t(`common.method.${r.method}`) : '',
      ]);
      const safe = (tutor?.className ?? 'Gurukool').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
      await reportFile.share(`Gurukool-${safe}-${period}.csv`, toCsv(header, body), t('plan.report.download'));
    } catch {
      showToast({ message: t('plan.report.failed'), tone: 'danger' });
    } finally {
      setDownloading(false);
    }
  };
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
      <Button
        kind="secondary"
        icon={plan.isPro ? <FileXls color={colors.ink} size={20} /> : <ProChip />}
        label={t('plan.report.download')}
        loading={downloading}
        onPress={() => void download()}
      />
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
