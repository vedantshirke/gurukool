import { formatRupees, type Tutor } from '@gurukool/shared';
import { router } from 'expo-router';
import { CheckCircle, WhatsappLogo } from 'phosphor-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Note, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { formatPeriod } from '@/lib/dates';
import { clock } from '@/services/clock';
import { showToast } from '@/stores/toast';
import { colors, space } from '@/theme/tokens';

import { QueueRow } from '../components/QueueRow';
import { WhatsAppBubble } from '@/features/shared/components/WhatsAppBubble';
import { useReminderQueue, useSendReminder, type QueueEntry } from '../hooks/useReminders';
import { reminderMessage } from '../lib/message';

/** G10 — Send reminders: one WhatsApp message per pending parent, sent from the tutor's own number. */
export function SendRemindersScreen() {
  const { t } = useTranslation();
  const q = useReminderQueue();

  if (q.isPending || q.isError || !q.tutor) {
    return (
      <Screen header={<TopBar title={t('fees.reminders.title')} />}>
        {q.isError ? <Text>{t('common.errorGeneric')}</Text> : [0, 1, 2].map((i) => <Skeleton key={i} height={56} />)}
      </Screen>
    );
  }

  const stopped = q.stopped.length ? (
    <Note tone="info">{t('fees.reminders.stopped', { names: q.stopped.map((e) => e.student.parentName).join(', ') })}</Note>
  ) : null;

  if (q.items.length === 0) {
    return (
      <Screen header={<TopBar title={t('fees.reminders.title')} />}>
        <Centered title={t('fees.reminders.noneTitle')} body={t('fees.reminders.noneBody')} />
        {stopped}
      </Screen>
    );
  }

  // Order is fixed for this visit (Skip moves a parent to the end); sent state comes from the log.
  return <Queue initial={q.items} tutor={q.tutor} stopped={stopped} />;
}

function Queue({ initial, tutor, stopped }: { initial: QueueEntry[]; tutor: Tutor; stopped: ReactNode }) {
  const { t } = useTranslation();
  const live = useReminderQueue();
  const send = useSendReminder();
  const [order, setOrder] = useState(() => initial.map((i) => i.studentId));
  const [sentHere, setSentHere] = useState<Set<string>>(() => new Set());

  const byId = new Map(initial.map((i) => [i.studentId, i]));
  const sentToday = new Set(live.items.filter((i) => i.sentToday).map((i) => i.studentId));
  const isSent = (id: string) => sentHere.has(id) || sentToday.has(id) || !!byId.get(id)?.sentToday;
  const entries = order.map((id) => byId.get(id)).filter((e): e is QueueEntry => !!e);
  const current = entries.find((e) => !isSent(e.studentId));
  const sentCount = entries.filter((e) => isSent(e.studentId)).length;
  const total = entries.length;
  const first = (name: string) => name.split(' ')[0] ?? name;

  if (!current) {
    return (
      <Screen header={<TopBar title={t('fees.reminders.title')} />} footer={<Button label={t('fees.reminders.backHome')} onPress={() => router.back()} />}>
        <Centered icon title={t('fees.reminders.done', { count: total })} body={t('fees.reminders.doneBody')} />
      </Screen>
    );
  }

  const text = reminderMessage(current.kind, current.dues, current.student, tutor);
  const year = clock.todayIST().slice(0, 4);
  // The parent's place in today's list, so Skip moves the count on ("3 of 7" after two skips), not the sends.
  const n = initial.findIndex((i) => i.studentId === current.studentId) + 1;

  const onSend = () =>
    send.mutate(
      { dueIds: current.dues.map((d) => d.id), phone: current.student.parentPhone, text, kind: current.kind },
      {
        onSuccess: () => setSentHere((s) => new Set(s).add(current.studentId)),
        onError: () => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' }),
      },
    );

  const onSkip = () => setOrder((o) => [...o.filter((id) => id !== current.studentId), current.studentId]);

  return (
    <Screen
      header={<TopBar title={t('fees.reminders.title')} />}
      footer={
        <>
          <Button
            kind="whatsapp"
            icon={<WhatsappLogo color={colors.onInk} size={20} />}
            label={t('fees.reminders.sendTo', { name: first(current.student.name), n, total })}
            loading={send.isPending}
            onPress={onSend}
          />
          {total - sentCount > 1 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('fees.reminders.skip', { name: first(current.student.name) })} onPress={onSkip} style={styles.skip}>
              <Text variant="label" color="muted">
                {t('fees.reminders.skip', { name: first(current.student.name) })}
              </Text>
            </Pressable>
          ) : null}
        </>
      }>
      <Text variant="body" color="ink2">
        {t('fees.reminders.intro', { count: total })}
      </Text>
      {!tutor.upiVpa ? (
        <View style={styles.noUpi}>
          <Note tone="warning">{t('fees.reminders.noUpi')}</Note>
          <Button kind="secondary" label={t('fees.reminders.addUpi')} onPress={() => router.push('/settings/profile')} />
        </View>
      ) : null}
      <View style={styles.card}>
        <Text variant="overline" color="muted">
          {t('fees.reminders.preview')}
        </Text>
        <WhatsAppBubble text={text} />
      </View>
      <View style={styles.list}>
        <Text variant="overline" color="muted" accessibilityRole="header">
          {t('fees.reminders.queue', { sent: sentCount, total })}
        </Text>
        {entries.map((e) => {
          const state = isSent(e.studentId) ? 'sent' : e === current ? 'next' : 'waiting';
          const labels = { sent: t('fees.reminders.sent'), next: t('fees.reminders.next'), waiting: t('fees.reminders.waiting') };
          const amount = formatRupees(e.total);
          // Name the months when a parent owes more than one, so the tutor sees why the amount is bigger.
          const months = e.dues.length > 1 ? ` · ${e.dues.map((d) => formatPeriod(d.period, t, year)).join(', ')}` : '';
          return (
            <QueueRow
              key={e.studentId}
              name={e.student.name}
              sub={`${e.student.parentName} · ${amount}${months}`}
              state={state}
              labels={labels}
              a11y={t('fees.reminders.parentA11y', { name: e.student.name, parent: e.student.parentName, amount, state: labels[state] })}
            />
          );
        })}
      </View>
      {stopped}
    </Screen>
  );
}

function Centered({ title, body, icon }: { title: string; body: string; icon?: boolean }) {
  return (
    <View style={styles.centered}>
      {icon ? <CheckCircle color={colors.success} size={48} /> : null}
      <Text variant="title" style={styles.center} accessibilityRole="header">
        {title}
      </Text>
      <Text variant="body" color="muted" style={styles.center}>
        {body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: colors.line },
  list: { gap: space.sm },
  skip: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  noUpi: { gap: space.sm },
  centered: { alignItems: 'center', gap: space.md, paddingTop: space.xxxl, paddingHorizontal: space.lg },
  center: { textAlign: 'center' },
});
