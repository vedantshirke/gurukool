import { isValidVpa, normalizeVpa, upiIntent } from '@gurukool/shared';
import { router } from 'expo-router';
import { Wallet } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTranslation } from 'react-i18next';

import { Button, Field, Note, Screen, Text, TopBar } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

import { Stepper } from '../components/Stepper';
import { useSaveTutor, useTutor } from '../hooks/useOnboarding';
import { ROUTES } from '../lib/nextStep';

/** G05 — Your UPI ID (step 2 of 4), with a no-amount test QR so the tutor can check the name (spec 001). */
export function SetupUpiScreen() {
  const tutor = useTutor();
  if (tutor.isPending) return <Screen header={<TopBar />}>{null}</Screen>;
  return <UpiForm name={tutor.data?.name ?? ''} initialVpa={tutor.data?.upiVpa ?? ''} />;
}

function UpiForm({ name, initialVpa }: { name: string; initialVpa: string }) {
  const { t } = useTranslation();
  const save = useSaveTutor();
  const [vpa, setVpa] = useState(initialVpa);
  const [error, setError] = useState<string>();

  const valid = isValidVpa(vpa);

  const submit = () => {
    if (!valid) return setError(t('onboarding.upi.invalid'));
    save.mutate(
      { upiVpa: normalizeVpa(vpa) },
      { onSuccess: () => router.push(ROUTES.batch), onError: () => setError(t('common.errorGeneric')) },
    );
  };

  return (
    <Screen
      header={<TopBar />}
      footer={
        <>
          <Button label={t('onboarding.upi.cta')} onPress={submit} loading={save.isPending} />
          <Button kind="ghost" label={t('onboarding.upi.later')} onPress={() => router.push(ROUTES.batch)} />
        </>
      }>
      <Stepper step={2} />
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.upi.title')}
        </Text>
        <Text color="ink2">{t('onboarding.upi.body')}</Text>
      </View>
      <Field
        label={t('onboarding.upi.label')}
        value={vpa}
        onChangeText={(v) => {
          setVpa(v.replace(/\s/g, ''));
          if (error) setError(undefined);
        }}
        placeholder="name@bank"
        icon={<Wallet color={colors.muted} size={20} />}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        helper={t('onboarding.upi.helper')}
        error={error}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <View style={styles.card}>
        <View style={styles.qr} accessible accessibilityRole="image" accessibilityLabel={valid ? `QR, ${normalizeVpa(vpa)}` : t('onboarding.upi.checkEmpty')}>
          {valid ? (
            <QRCode value={upiIntent({ vpa: normalizeVpa(vpa), payeeName: name })} size={84} color={colors.ink} backgroundColor={colors.surface} />
          ) : (
            <View style={styles.qrEmpty} />
          )}
        </View>
        <View style={styles.cardText}>
          <Text variant="bodyStrong">{t('onboarding.upi.checkTitle')}</Text>
          <Text variant="label" color="muted">
            {valid ? t('onboarding.upi.checkBody', { name }) : t('onboarding.upi.checkEmpty')}
          </Text>
        </View>
      </View>
      <Note tone="secure">{t('onboarding.upi.safe')}</Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  card: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: space.lg, backgroundColor: colors.surface, borderRadius: radius.lg },
  qr: { padding: 6, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.surface },
  qrEmpty: { width: 84, height: 84, backgroundColor: colors.paper, borderRadius: 4 },
  cardText: { flex: 1, gap: space.xs },
});
