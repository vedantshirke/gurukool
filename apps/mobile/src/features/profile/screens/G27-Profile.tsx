import { formatIndianMobile, istDateOf, messageLocaleOf } from '@gurukool/shared';
import Constants from 'expo-constants';
import { Redirect, router } from 'expo-router';
import { BellRinging, ChatCenteredText, CreditCard, PencilSimple, Question, Stack, Translate } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar, Button, Screen, Skeleton, Text } from '@/components/ui';
import { usePlan } from '@/features/monetization/hooks/usePlan';
import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { formatDay } from '@/lib/dates';
import { clock } from '@/services/clock';
import { colors, radius, space } from '@/theme/tokens';

import { SettingsRow } from '../components/SettingsRow';
import { useSignOut } from '../hooks/useProfile';

/** G27 — Profile: who you are, your plan, settings rows, log out. */
export function ProfileScreen() {
  const { t } = useTranslation();
  const tutor = useTutor();
  const batches = useBatches();
  const students = useStudents();
  const signOut = useSignOut();
  const p = usePlan();
  const [confirm, setConfirm] = useState(false);
  const header = (
    <Text variant="display" accessibilityRole="header">
      {t('profile.title')}
    </Text>
  );

  if (tutor.isPending || batches.isPending || students.isPending) {
    return (
      <Screen inTabs>
        {header}
        <Skeleton height={120} />
        <Skeleton height={320} />
      </Screen>
    );
  }
  const me = tutor.data;
  if (!me) return <Redirect href="/" />;

  const batchCount = (batches.data ?? []).filter((b) => b.active).length;
  const appLang = t(`settings.language.name.${me.locale}`);
  const msgLocale = messageLocaleOf(me);
  const language = msgLocale === me.locale ? appLang : t('profile.languageSub', { app: appLang, messages: t(`settings.language.sub.${msgLocale}`) });
  const proDate = p.renewsAt ? formatDay(istDateOf(p.renewsAt), t, clock.todayIST().slice(0, 4)) : '';
  const plan = p.isPro
    ? !proDate
      ? t('profile.planProNoDate')
      : p.cancelled
        ? t('profile.planEnds', { date: proDate })
        : t('profile.planPro', { date: proDate })
    : t('profile.planFree', { count: p.activeStudents, limit: p.limit });
  const icon = (I: typeof Stack) => <I color={colors.ink} size={20} />;

  return (
    <Screen inTabs>
      {header}
      <View style={styles.card}>
        <View style={styles.identity}>
          <Avatar name={me.name} size={56} />
          <View style={styles.flex}>
            <Text variant="title">{me.name}</Text>
            <Text variant="body" color="ink2">
              {[me.className, me.town].filter(Boolean).join(' · ')}
            </Text>
            <Text variant="caption" color="muted">
              {formatIndianMobile(me.phone)}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('profile.edit')} onPress={() => router.push('/settings/profile')} style={styles.edit}>
            <PencilSimple color={colors.ink} size={22} />
          </Pressable>
        </View>
        <View style={styles.plan}>
          <Text variant="bodyStrong" style={styles.flex}>
            {plan}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => (p.isPro ? router.push('/manage-plan') : router.push({ pathname: '/paywall', params: { reason: 'profile' } }))}
            style={styles.planLink}>
            <Text variant="label" color="accentText">
              {p.isPro ? t('plan.manage.title') : t('profile.seePro')}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.list}>
        <SettingsRow
          first
          icon={icon(CreditCard)}
          title={t('profile.upi')}
          value={me.upiVpa ?? t('profile.upiMissing')}
          valueColor={me.upiVpa ? 'muted' : 'warning'}
          onPress={() => router.push('/settings/profile')}
        />
        <SettingsRow icon={icon(Stack)} title={t('profile.batches')} value={t('profile.batchCount', { count: batchCount })} onPress={() => router.push('/batches')} />
        <SettingsRow icon={icon(BellRinging)} title={t('profile.reminders')} value={t('profile.remindersSub')} onPress={() => router.push('/settings/reminders')} />
        <SettingsRow icon={icon(ChatCenteredText)} title={t('profile.templates')} value={t('profile.templatesSub')} onPress={() => router.push('/settings/templates')} />
        <SettingsRow icon={icon(Translate)} title={t('profile.language')} value={language} onPress={() => router.push('/settings/language')} />
        <SettingsRow icon={icon(Question)} title={t('profile.help')} onPress={() => router.push('/settings/help')} />
      </View>

      {confirm ? (
        <View style={styles.confirm}>
          <Text>{t('profile.logoutConfirm')}</Text>
          <Button label={t('profile.logout')} loading={signOut.isPending} onPress={() => signOut.mutate()} />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirm(false)} />
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirm(true)} style={styles.logout}>
          <Text variant="bodyStrong" color="danger">
            {t('profile.logout')}
          </Text>
        </Pressable>
      )}
      {Constants.expoConfig?.version ? (
        <Text variant="caption" color="muted" style={styles.version}>
          {t('profile.version', { version: Constants.expoConfig.version })}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  edit: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md },
  planLink: { minHeight: 48, justifyContent: 'center' },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  confirm: { backgroundColor: colors.dangerSoft, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  logout: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  version: { textAlign: 'center' },
});
