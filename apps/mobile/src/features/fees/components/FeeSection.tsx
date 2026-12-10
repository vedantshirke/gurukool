import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FeeRow, Text } from '@/components/ui';
import { formatPeriod } from '@/lib/dates';
import { space } from '@/theme/tokens';

import type { FeeRowData } from '../hooks/useFees';

type Props = { title: string; rows: FeeRowData[]; onRow: (row: FeeRowData) => void; limit?: number; thisYear: string };

/** A titled list of fee rows on Home; long lists show `limit` rows and a See all / Show less toggle. */
export function FeeSection({ title, rows, onRow, limit, thisYear }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (rows.length === 0) return null;
  const canCollapse = limit != null && rows.length > limit;
  const shown = canCollapse && !open ? rows.slice(0, limit) : rows;
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text variant="overline" color="muted" style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {canCollapse ? (
          <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)} style={styles.toggle}>
            <Text variant="label" color="accentText">
              {open ? t('common.showLess') : t('common.seeAll')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {shown.map((r) => {
        const parts = [r.earlierMonth ? t('fees.home.earlier', { month: formatPeriod(r.due.period, t, thisYear) }) : r.batch?.name, r.late ? t('fees.home.late', { count: r.late, days: r.late }) : null];
        return <FeeRow key={r.due.id} name={r.student.name} meta={parts.filter(Boolean).join(' · ')} amount={r.amount} status={r.chip} onPress={() => onRow(r)} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: space.xs },
  title: { flex: 1 },
  // 48-pt touch target (hitSlop alone measured ~43 dp on device).
  toggle: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'flex-end' },
});
