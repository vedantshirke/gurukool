import { formatIndianMobile } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text, TopBar } from '@/components/ui';
import { config } from '@/lib/config';
import { isAuthError } from '@/repositories/errors';
import { clock } from '@/services/clock';
import { space } from '@/theme/tokens';

import { OtpBoxes, type TextInputRef } from '../components/OtpBoxes';
import { useRequestOtp, useVerifyOtp } from '../hooks/useAuth';
import { resetTo } from '../lib/nextStep';

const RESEND_AFTER_SEC = 30;

/** Seconds left until `until` (ms), ticking once a second. */
function useCountdown(until: number) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - clock.now().getTime()) / 1000)));
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((until - clock.now().getTime()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until]);
  return left;
}

/** G03 — Enter the SMS code: auto-verifies at 6 digits, resend after 30 s, locks after 5 wrong tries (spec 001). */
export function OtpScreen() {
  const { t } = useTranslation();
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<{ text: string; tone: 'danger' | 'success' }>();
  const [locked, setLocked] = useState(false);
  const [resendAt, setResendAt] = useState(() => clock.now().getTime() + RESEND_AFTER_SEC * 1000);
  const left = useCountdown(resendAt);
  const input = useRef<TextInputRef>(null);
  const verify = useVerifyOtp();
  const resend = useRequestOtp();

  const submit = (value = code) => {
    if (value.length !== 6 || locked || verify.isPending) return;
    verify.mutate(
      { phone, code: value },
      {
        onSuccess: ({ next }) => resetTo(next),
        onError: (e) => {
          setCode('');
          if (isAuthError(e, 'too_many')) {
            setLocked(true);
            setMessage({ text: t('onboarding.otp.tooMany'), tone: 'danger' });
          } else if (isAuthError(e, 'wrong_code')) {
            setMessage({ text: t('onboarding.otp.wrong'), tone: 'danger' });
          } else {
            setMessage({ text: t('common.errorGeneric'), tone: 'danger' });
          }
          input.current?.focus();
        },
      },
    );
  };

  const onChange = (v: string) => {
    setCode(v);
    if (message?.tone === 'danger' && !locked) setMessage(undefined);
    if (v.length === 6) submit(v);
  };

  const onResend = () =>
    resend.mutate(phone, {
      onSuccess: ({ resendAfterSec }) => {
        setResendAt(clock.now().getTime() + resendAfterSec * 1000);
        setLocked(false);
        setCode('');
        setMessage({ text: t('onboarding.otp.resent'), tone: 'success' });
        input.current?.focus();
      },
      onError: () => setMessage({ text: t('onboarding.signIn.sendFailed'), tone: 'danger' }),
    });

  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <Screen
      header={<TopBar />}
      footer={
        <Button label={t('onboarding.otp.cta')} onPress={() => submit()} disabled={code.length !== 6 || locked} loading={verify.isPending} />
      }>
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.otp.title')}
        </Text>
        <View style={styles.sentRow}>
          <Text color="ink2">{t('onboarding.otp.sentTo', { phone: formatIndianMobile(phone) })}</Text>
          <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.back()}>
            <Text variant="bodyStrong" color="accentText">
              {t('onboarding.otp.change')}
            </Text>
          </Pressable>
        </View>
      </View>

      <OtpBoxes inputRef={input} value={code} onChange={onChange} label={t('onboarding.otp.a11y')} disabled={locked} error={message?.tone === 'danger'} />

      {message ? (
        <Text variant="label" color={message.tone} accessibilityLiveRegion="polite">
          {message.text}
        </Text>
      ) : null}

      {left > 0 ? (
        <Text variant="label" color="muted">
          {t('onboarding.otp.resendIn', { time: mmss })}
        </Text>
      ) : (
        <Pressable accessibilityRole="button" onPress={onResend} disabled={resend.isPending} style={styles.resend}>
          <Text variant="bodyStrong" color="accentText">
            {t('onboarding.otp.resend')}
          </Text>
        </Pressable>
      )}

      {config.dataSource === 'mock' ? (
        <Text variant="caption" color="muted">
          {t('onboarding.otp.mockHint')}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  sentRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm },
  resend: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
});
