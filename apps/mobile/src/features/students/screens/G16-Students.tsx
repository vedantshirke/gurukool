import { formatRupees } from '@gurukool/shared';
import { router } from 'expo-router';
import { AddressBook, Stack, UsersThree } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Fab, FeeRow, Note, Pills, Screen, SearchField, Skeleton, Text } from '@/components/ui';
import { useAddGuard, usePlan } from '@/features/monetization/hooks/usePlan';
import { colors, radius, space } from '@/theme/tokens';

import { useStudentList, type StudentRow } from '../hooks/useStudents';

const ALL = '__all__';

/** G16 — Students: everyone by batch with this month's fee status; search, filter, add. */
export function StudentsScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>(ALL);
  const [showLeft, setShowLeft] = useState(false);
  const list = useStudentList(query, filter === ALL ? null : filter);
  const batchParam = filter !== ALL ? filter : list.batches.length === 1 ? list.batches[0]!.id : undefined;
  const plan = usePlan();
  const guard = useAddGuard();
  // A full free plan opens G34 here; G17 / G18 check again on save (the count may change in between).
  const add = () => guard({}, () => router.push(batchParam ? { pathname: '/student/new', params: { batchId: batchParam } } : '/student/new'));
  const importContacts = () => guard({}, () => router.push(batchParam ? { pathname: '/import-contacts', params: { batchId: batchParam } } : '/import-contacts'));
  const open = (r: StudentRow) => router.push({ pathname: '/student/[id]', params: { id: r.student.id } });

  const row = (r: StudentRow) => {
    const fee = t('common.perMonth', { amount: formatRupees(r.student.monthlyFee) });
    return <FeeRow key={r.student.id} name={r.student.name} meta={[r.student.className, fee].filter(Boolean).join(' · ')} amount={r.amount} status={r.chip} onPress={() => open(r)} />;
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.flex}>
        {list.hasAnyone ? (
          <Text variant="label" color="muted">
            {`${t('students.list.studentCount', { count: list.activeCount })} · ${t('students.list.batchCount', { count: list.batches.length })}`}
          </Text>
        ) : null}
        <Text variant="display" accessibilityRole="header">
          {t('students.list.title')}
        </Text>
      </View>
      {/* Bulk add stays reachable once there are students (device check, 003). */}
      {list.hasAnyone ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('students.list.import')} onPress={importContacts} style={styles.iconBtn}>
          <AddressBook color={colors.ink} size={22} />
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={t('students.list.batches')} onPress={() => router.push('/batches')} style={styles.iconBtn}>
        <Stack color={colors.ink} size={22} />
      </Pressable>
    </View>
  );

  if (list.isPending) {
    return (
      <Screen inTabs>
        {header}
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={64} />
        ))}
      </Screen>
    );
  }

  if (!list.hasAnyone) {
    return (
      <Screen inTabs>
        {header}
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <UsersThree color={colors.muted} size={28} />
          </View>
          <Text variant="title" style={styles.center}>
            {t('students.list.emptyTitle')}
          </Text>
          <Text variant="body" color="muted" style={styles.center}>
            {t('students.list.emptyBody')}
          </Text>
          <Button label={t('students.list.add')} onPress={add} />
          <Button
            kind="secondary"
            icon={<AddressBook color={colors.ink} size={20} />}
            label={t('students.list.import')}
            onPress={importContacts}
          />
        </View>
      </Screen>
    );
  }

  const nothing = list.sections.length === 0 && list.orphans.length === 0 && list.left.length === 0;

  return (
    <View style={styles.flex}>
      <Screen inTabs onRefresh={() => void list.refetch()} refreshing={list.isRefetching}>
        {header}
        <SearchField value={query} onChangeText={setQuery} placeholder={t('students.list.search')} clearLabel={t('common.cancel')} />
        {list.batches.length > 1 ? (
          <Pills
            options={[{ value: ALL, label: t('students.list.all') }, ...list.batches.map((b) => ({ value: b.id, label: b.name }))]}
            selected={[filter]}
            onChange={([v]) => v && setFilter(v)}
          />
        ) : null}
        {plan.overLimit ? <Note tone="warning">{t('plan.limit.over', { count: plan.activeStudents })}</Note> : null}
        {list.isError ? <Text>{t('common.errorGeneric')}</Text> : null}
        {nothing ? (
          <Text variant="body" color="muted">
            {t('students.list.noResults', { q: query.trim() })}
          </Text>
        ) : null}
        {list.sections.map((sec) => (
          <View key={sec.batch.id} style={styles.section}>
            <Text variant="overline" color="muted" accessibilityRole="header">
              {t('students.list.section', { batch: sec.batch.name, count: sec.rows.length })}
            </Text>
            {sec.rows.map(row)}
          </View>
        ))}
        {list.orphans.length ? (
          <View style={styles.section}>
            <Text variant="overline" color="muted" accessibilityRole="header">
              {t('students.list.section', { batch: t('students.list.noBatch'), count: list.orphans.length })}
            </Text>
            {list.orphans.map(row)}
          </View>
        ) : null}
        {list.left.length ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text variant="overline" color="muted" style={styles.flex} accessibilityRole="header">
                {t('students.list.left', { count: list.left.length })}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setShowLeft((v) => !v)} style={styles.toggle}>
                <Text variant="label" color="accentText">
                  {showLeft ? t('common.showLess') : t('common.seeAll')}
                </Text>
              </Pressable>
            </View>
            {showLeft ? list.left.map(row) : null}
          </View>
        ) : null}
        <View style={{ height: 72 }} />
      </Screen>
      <Fab label={t('students.list.add')} onPress={add} inTabs />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  iconBtn: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  section: { gap: space.sm },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  toggle: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'flex-end' },
  empty: { alignItems: 'stretch', gap: space.md, paddingTop: space.xxl },
  emptyIcon: { alignSelf: 'center', width: 64, height: 64, borderRadius: 20, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
