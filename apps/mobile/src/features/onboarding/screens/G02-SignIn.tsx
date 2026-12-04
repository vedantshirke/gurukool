import { normalizeIndianMobile } from '@gurukool/shared';
import { router } from 'expo-router';
import { Phone } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Note, Screen, Text, TopBar } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

import { useRequestOtp } from '../hooks/useAuth';
import { ROUTES } from '../lib/nextStep';

/** G02 — Sign in with phone: validates an Indian mobile number and requests the SMS code (spec 001). */
export function SignInScreen() {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();
  const request = useRequestOtp();

  const submit = () => {
    const phone = normalizeIndianMobile(input);
    if (!phone) return setError(t('onboarding.signIn.invalid'));
    setError(undefined);
    request.mutate(phone, {
      onSuccess: () => router.push({ pathname: ROUTES.otp, params: { phone } }),
      onError: () => setError(t('onboarding.signIn.sendFailed')),
    });
  };

  return (
    <Screen
      header={<TopBar />}
      footer={
        <>
          <Button label={t('onboarding.signIn.cta')} onPress={submit} loading={request.isPending} />
          <Text variant="caption" color="muted" style={styles.center}>
            {t('onboarding.signIn.terms')}
          </Text>
        </>
      }>
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.signIn.title')}
        </Text>
        <Text color="ink2" style={styles.lead}>
          {t('onboarding.signIn.body')}
        </Text>
      </View>
      <Field
        label={t('onboarding.signIn.label')}
        value={input}
        onChangeText={(v) => {
          setInput(v.replace(/[^\d\s+]/g, ''));
          if (error) setError(undefined);
        }}
        prefix="+91"
        icon={<Phone color={colors.muted} size={20} />}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={14}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submit}
        error={error}
      />
      <Note>{t('onboarding.signIn.tip')}</Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  head: { gap: space.sm },
  lead: { fontSize: 15, lineHeight: 22 },
});
