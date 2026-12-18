import { daysLate, formatIndianMobile, formatRupees, istDateOf, stillDue, type Due } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { PencilSimple, Phone, WhatsappLogo } from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { Linking, Pressable, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar, Button, Note, Screen, Skeleton, StatusChip, Text, TopBar } from '@/components/ui';
import { chipFor } from '@/features/fees/hooks/useFees';
import { useAddGuard } from '@/features/monetization/hooks/usePlan';
import { useSendReminder } from '@/features/fees/hooks/useReminders';
import { reminderMessage } from '@/features/fees/lib/message';
import { formatDateTime, formatDay, formatPeriod } from '@/lib/dates';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useStudentDetail } from '../hooks/useStudentDetail';
import { useDeleteStudent, useUpdateStudent } from '../hooks/useStudents';

/** G19 — Student: parent, this month's fee by state, earlier unpaid months, history, remind, left / rejoin. */
export function StudentDetailScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const d = useStudentDetail(id);
  const send = useSendReminder();
  const update = useUpdateStudent(id);
  const guard = useAddGuard();
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useDeleteStudent(id);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const year = d.today.slice(0, 4);
  const header = (
    <TopBar
      title={t('students.detail.title')}
      right={
        d.student ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('students.detail.edit')} onPress={() => router.push({ pathname: '/student/[id]/edit', params: { id } })} style={styles.iconBtn}>
            <PencilSimple color={colors.ink} size={22} />
          </Pressable>
        ) : null
      }
    />
  );

  if (d.isPending) {
    return (
      <Screen header={header}>
        <Skeleton height={72} />
        <Skeleton height={88} />
        <Skeleton height={160} />
      </Screen>
    );
  }
  const { student, tutor } = d;
  if (!student || !tutor) {
    return (
      <Screen header={header}>
        <Text>{t('common.notFound')}</Text>
      </Screen>
    );
  }

  const first = student.name.split(' ')[0] ?? student.name;
  const failed = () => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' });
  const openDue = (due: Due) => router.push({ pathname: '/record-payment/[dueId]', params: { dueId: due.id } });

  const onRemind = () => {
    if (!d.remind) return;
    send.mutate(
      { dueIds: d.remind.dues.map((x) => x.id), phone: student.parentPhone, text: reminderMessage(d.remind.kind, d.remind.dues, student, tutor), kind: d.remind.kind },
      { onError: failed },
    );
  };

  // This month card: one line and the actions, by state.
  const c = d.current;
  let line = t('students.detail.noDue', { date: formatDay(student.joinedOn, t, year) });
  let actions: React.ReactNode = null;
  if (c) {
    const chip = chipFor(c, d.today);
    if (c.status === 'paid') {
      const p = (d.paymentsByDue.get(c.id) ?? []).at(-1);
      line = t('students.detail.paidOn', { date: formatDay(p?.receivedOn ?? c.dueDate, t, year) });
      actions = p ? <Button kind="secondary" label={t('students.detail.viewReceipt')} onPress={() => router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: p.id } })} /> : null;
    } else if (c.status === 'claimed') {
      line = t('students.detail.claimedOn', { date: c.claimedAt ? formatDateTime(c.claimedAt, t, year) : '' });
      actions = <Button label={t('students.detail.check')} onPress={() => router.push({ pathname: '/confirm-payment/[dueId]', params: { dueId: c.id } })} />;
    } else if (c.status !== 'waived') {
      const parts = [
        c.status === 'partial' ? t('students.detail.partial', { paid: formatRupees(c.amountPaid), left: formatRupees(stillDue(c)) }) : t('students.detail.dueOn', { date: formatDay(c.dueDate, t, year) }),
        chip === 'overdue' ? t('students.detail.late', { count: daysLate(c, d.today), days: daysLate(c, d.today) }) : null,
        d.remindersSent ? t('students.detail.reminders', { count: d.remindersSent }) : null,
      ];
      line = parts.filter(Boolean).join(' · ');
    }
  }
  if (!actions && (d.remind || d.oldestOpen)) {
    actions = (
      <View style={styles.actions}>
        {d.remind ? (
          <Button kind="whatsapp" icon={<WhatsappLogo color={colors.onInk} size={20} />} label={t('students.detail.remind')} onPress={onRemind} loading={send.isPending} />
        ) : null}
        {d.oldestOpen ? <Button kind="secondary" label={t('students.detail.record')} onPress={() => openDue(d.oldestOpen!)} /> : null}
      </View>
    );
  }

  // "18 of 20 classes · 1 on leave": leave days are not classes missed.
  const a = d.attendance;
  const classes = a.present + a.absent;
  const attendanceText =
    classes || a.leave
      ? [classes ? t('students.detail.attendanceLine', { present: a.present, total: classes }) : null, a.leave ? t('students.detail.attendanceLeave', { count: a.leave }) : null]
          .filter(Boolean)
          .join(' · ')
      : t('students.detail.attendanceNone');

  return (
    <Screen header={header} scrollRef={scrollRef}>
      <View style={styles.hero}>
        <Avatar name={student.name} size={56} />
        <View style={styles.flex}>
          <Text variant="title" accessibilityRole="header">
            {student.name}
          </Text>
          <Text variant="body" color="muted">
            {[student.className, d.batch?.name].filter(Boolean).join(' · ')}
          </Text>
          {d.leaveToday ? (
            <View style={styles.leaveChip}>
              <Text variant="label" color="accentText">
                {t('students.detail.onLeaveTill', { date: formatDay(d.leaveToday.to, t, year) })}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {!student.active ? (
        <View style={styles.gap}>
          <Note tone="warning">{`${t('students.detail.left')}. ${t('students.detail.leftBody')}`}</Note>
          <Button
            kind="secondary"
            label={t('students.detail.rejoin')}
            loading={update.isPending}
            onPress={() => guard({ name: student.name }, () => update.mutate({ active: true }, { onSuccess: () => showToast({ message: t('students.detail.rejoined', { name: first }) }) }))}
          />
        </View>
      ) : null}

      {student.deletionRequestedAt ? (
        // Spec 102: the parent asked on the pay page; only the tutor deletes.
        <View style={styles.gap}>
          <Note tone="warning">
            {t('students.detail.deletionAsked', { parent: student.parentName, name: first, date: formatDay(istDateOf(student.deletionRequestedAt), t, year) })}
          </Note>
          {confirmDelete ? (
            <View style={styles.confirm}>
              <Text variant="body">{t('students.detail.deleteConfirm', { name: student.name })}</Text>
              <View style={styles.actions}>
                <Button
                  label={t('students.detail.deleteYes')}
                  loading={remove.isPending}
                  onPress={() =>
                    remove.mutate(undefined, {
                      onSuccess: () => {
                        showToast({ message: t('students.detail.deleted', { name: first }) });
                        router.replace('/students');
                      },
                      onError: () => showToast({ message: t('common.errorGeneric'), tone: 'danger' }),
                    })
                  }
                />
                <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirmDelete(false)} />
              </View>
            </View>
          ) : (
            <Button kind="secondary" label={t('students.detail.delete')} onPress={() => setConfirmDelete(true)} />
          )}
        </View>
      ) : null}

      {student.parentOptedOutAt ? (
        <Note tone="info">{t('students.detail.optedOut', { parent: student.parentName, date: formatDay(istDateOf(student.parentOptedOutAt), t, year) })}</Note>
      ) : null}

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text variant="overline" color="muted">
              {t('students.detail.parent')}
            </Text>
            <Text variant="bodyStrong">{student.parentName}</Text>
            <Text variant="caption" color="muted">
              {formatIndianMobile(student.parentPhone)}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.chatOnWhatsApp')} onPress={() => void share.openWhatsApp(student.parentPhone, '').catch(failed)} style={styles.round}>
            <WhatsappLogo color={colors.whatsapp} size={22} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.call')} onPress={() => void Linking.openURL(`tel:${student.parentPhone}`)} style={styles.round}>
            <Phone color={colors.ink} size={22} />
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text variant="overline" color="muted">
              {t('students.detail.thisMonth', { month: formatPeriod(d.today.slice(0, 7), t) })}
            </Text>
            {c ? (
              <Text variant="amount" style={styles.amount}>
                {formatRupees(c.status === 'paid' ? c.amount : stillDue(c))}
              </Text>
            ) : null}
          </View>
          {c ? <StatusChip status={chipFor(c, d.today)} /> : null}
        </View>
        <Text variant="caption" color="muted">
          {line}
        </Text>
        {actions}
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text variant="overline" color="muted">
              {t('students.detail.attendance')}
            </Text>
            <Text variant="body">{attendanceText}</Text>
          </View>
          {student.active ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/calendar/new', params: { kind: 'studentLeave', studentId: student.id } })}
              style={styles.textBtn}>
              <Text variant="bodyStrong" color="accentText">
                {t('students.detail.addLeave')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {d.earlierOpen.length ? (
        <View style={styles.list}>
          <Text variant="overline" color="muted" style={styles.listHead}>
            {t('students.detail.alsoUnpaid')}
          </Text>
          {d.earlierOpen.map((due) => (
            <Pressable
              key={due.id}
              accessibilityRole="button"
              accessibilityLabel={`${formatPeriod(due.period, t, year)}, ${formatRupees(stillDue(due))}, ${t(`status.${chipFor(due, d.today)}`)}`}
              onPress={() => (due.status === 'claimed' ? router.push({ pathname: '/confirm-payment/[dueId]', params: { dueId: due.id } }) : openDue(due))}
              style={styles.histRow}>
              <Text variant="bodyStrong" style={styles.flex}>
                {formatPeriod(due.period, t, year)}
              </Text>
              <Text variant="body">{formatRupees(stillDue(due))}</Text>
              <StatusChip status={chipFor(due, d.today)} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.list}>
        <Text variant="overline" color="muted" style={styles.listHead} accessibilityRole="header">
          {t('students.detail.history')}
        </Text>
        {d.dues.length === 0 ? (
          <Text variant="body" color="muted" style={styles.histRow}>
            {t('students.detail.noHistory')}
          </Text>
        ) : (
          d.dues.map((due) => (
            <View key={due.id} style={styles.histBlock}>
              <View style={styles.histRow}>
                <Text variant="bodyStrong" style={styles.flex}>
                  {formatPeriod(due.period, t, year)}
                </Text>
                <Text variant="body">{formatRupees(due.amount)}</Text>
                <StatusChip status={chipFor(due, d.today)} />
              </View>
              {(d.paymentsByDue.get(due.id) ?? []).map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="link"
                  accessibilityLabel={`${t('students.detail.receipt')} ${p.receiptNo}, ${formatRupees(p.amount)}, ${formatDay(p.receivedOn, t, year)}`}
                  onPress={() => router.push({ pathname: '/receipt/[paymentId]', params: { paymentId: p.id } })}
                  style={styles.payRow}>
                  <Text variant="caption" color="muted" style={styles.flex}>
                    {`${formatDay(p.receivedOn, t, year)} · ${t(`common.method.${p.method}`)} · ${formatRupees(p.amount)}`}
                  </Text>
                  <Text variant="label" color="accentText">
                    {t('students.detail.receipt')}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))
        )}
      </View>

      {student.active ? (
        confirmLeft ? (
          // Opens at the end of a long page: bring it into view (device check, spec 003).
          <View style={styles.confirm} onLayout={() => scrollRef.current?.scrollToEnd({ animated: true })}>
            <Text variant="body">{t('students.detail.markLeftConfirm', { name: first })}</Text>
            <View style={styles.actions}>
              <Button
                label={t('students.detail.markLeftYes')}
                loading={update.isPending}
                onPress={() =>
                  update.mutate(
                    { active: false },
                    {
                      onSuccess: () => {
                        setConfirmLeft(false);
                        showToast({ message: t('students.detail.markedLeft', { name: first }) });
                      },
                    },
                  )
                }
              />
              <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirmLeft(false)} />
            </View>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setConfirmLeft(true)} style={styles.leave}>
            <Text variant="bodyStrong" color="danger">
              {t('students.detail.markLeft')}
            </Text>
          </Pressable>
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.sm },
  iconBtn: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  round: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  amount: { fontSize: 28, lineHeight: 34, fontVariant: ['tabular-nums'] },
  // Stacked: side by side, "Record payment" wrapped onto two lines at 360 pt (web pass).
  actions: { gap: space.sm },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  listHead: { paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: space.xs },
  histBlock: { borderTopWidth: 1, borderTopColor: colors.line },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg, paddingVertical: space.sm },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, paddingHorizontal: space.lg, paddingBottom: space.sm },
  confirm: { backgroundColor: colors.dangerSoft, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  leave: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  textBtn: { minHeight: 48, justifyContent: 'center', paddingLeft: space.md },
  leaveChip: { alignSelf: 'flex-start', marginTop: space.xs, backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 },
});
