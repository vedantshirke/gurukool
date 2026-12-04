import { router } from 'expo-router';
import { CalendarCheck, ClipboardText, Wallet, type Icon } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Pills, Screen, Text } from '@/components/ui';
import { SUPPORTED, type AppLocale } from '@/i18n';
import { config } from '@/lib/config';
import { colors, radius, space } from '@/theme/tokens';

import { ROUTES } from '../lib/nextStep';

/** Language names are shown in their own script, whatever the current language. */
const LANGUAGE_NAMES: Record<AppLocale, string> = { en: 'English', mr: 'मराठी', hi: 'हिंदी' };

const BENEFITS: { icon: Icon; title: string; sub: string }[] = [
  { icon: Wallet, title: 'onboarding.welcome.b1Title', sub: 'onboarding.welcome.b1Sub' },
  { icon: ClipboardText, title: 'onboarding.welcome.b2Title', sub: 'onboarding.welcome.b2Sub' },
  { icon: CalendarCheck, title: 'onboarding.welcome.b3Title', sub: 'onboarding.welcome.b3Sub' },
];

/** G01 — Welcome: what Gurukool does, and the app language (spec 001). */
export function WelcomeScreen() {
  const { t, i18n } = useTranslation();
  const debugEnabled = __DEV__ || config.debugMenu;

  return (
    <Screen
      footer={
        <>
          <Button label={t('onboarding.welcome.cta')} onPress={() => router.push(ROUTES.signIn)} />
          <Text variant="caption" color="muted" style={styles.center}>
            {t('onboarding.welcome.footnote')}
          </Text>
        </>
      }>
      <View style={styles.hero}>
        <Pressable
          accessibilityRole={debugEnabled ? 'button' : 'image'}
          accessibilityLabel="Gurukool"
          accessibilityHint={debugEnabled ? 'Long press for the debug menu' : undefined}
          disabled={!debugEnabled}
          delayLongPress={600}
          onLongPress={() => router.push('/debug')}
          style={styles.logo}>
          <CalendarCheck color={colors.accent} size={38} weight="bold" />
        </Pressable>
        <View style={styles.titleBlock}>
          <Text variant="display" style={styles.title} accessibilityRole="header">
            {t('onboarding.welcome.title')}
          </Text>
          <Text variant="body" color="ink2" style={styles.lead}>
            {t('onboarding.welcome.body')}
          </Text>
        </View>
      </View>

      <View style={styles.benefits}>
        {BENEFITS.map(({ icon: IconC, title, sub }) => (
          <View key={title} style={styles.benefit} accessible>
            <View style={styles.benefitIcon}>
              <IconC color={colors.accentText} size={22} />
            </View>
            <View style={styles.benefitText}>
              <Text variant="bodyStrong">{t(title)}</Text>
              <Text variant="label" color="muted">
                {t(sub)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.spacer} />

      <View style={styles.language}>
        <Text variant="label" color="ink2">
          {t('onboarding.welcome.language')}
        </Text>
        <Pills
          options={SUPPORTED.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }))}
          selected={[(i18n.resolvedLanguage ?? 'en') as AppLocale]}
          onChange={([l]) => l && void i18n.changeLanguage(l)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  hero: { gap: space.xxl, paddingTop: space.xxl },
  logo: { width: 72, height: 72, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  titleBlock: { gap: space.sm + 2 },
  title: { fontSize: 32, lineHeight: 38 },
  lead: { fontSize: 16, lineHeight: 24 },
  benefits: { gap: space.lg, paddingTop: space.sm },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  benefitIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, gap: 2 },
  spacer: { flex: 1, minHeight: space.lg },
  language: { gap: space.sm },
});
