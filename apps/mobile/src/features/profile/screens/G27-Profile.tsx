import { FREE_STUDENT_LIMIT, formatIndianMobile, messageLocaleOf } from '@gurukool/shared';
import Constants from 'expo-constants';
import { Redirect, router } from 'expo-router';
import { BellRinging, ChatCenteredText, CreditCard, PencilSimple, Question, Stack, Translate } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar, Button, Screen, Skeleton, Text } from '@/components/ui';
import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { formatDay } from '@/lib/dates';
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

  const active = (students.data ?? []).filter((s) => s.active).length;
  const batchCount = (batches.data ?? []).filter((b) => b.active).length;
  const appLang = t(`settings.language.name.${me.locale}`);
  const msgLocale = messageLocaleOf(me);
  const language = msgLocale === me.locale ? appLang : t('profile.languageSub', { app: appLang, messages: t(`settings.language.sub.${msgLocale}`) });
  const plan =
    me.plan === 'pro'
      ? me.planRenewsAt
        ? t('profile.planPro', { date: formatDay(me.planRenewsAt.slice(0, 10), t) })
        : t('profile.planProNoDate')
      : t('profile.planFree', { count: active, limit: FREE_STUDENT_LIMIT });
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
          {me.plan === 'free' ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={styles.planLink}>
              <Text variant="label" color="accentText">
                {t('profile.seePro')}
              </Text>
            </Pressable>
          ) : null}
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
