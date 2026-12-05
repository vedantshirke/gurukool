import type { Teaching, Tutor } from '@gurukool/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Field, Pills, Screen, Text } from '@/components/ui';
import type { AppLocale } from '@/i18n';
import { space } from '@/theme/tokens';

import { Stepper } from '../components/Stepper';
import { useSaveTutor, useTutor } from '../hooks/useOnboarding';
import { ROUTES } from '../lib/nextStep';

const TEACHING: Teaching[] = ['school', 'competitive', 'arts', 'languages', 'other'];

/** G04 — About your classes (step 1 of 4): creates the tutor, or updates it when resuming (spec 001). */
export function SetupClassScreen() {
  const tutor = useTutor();
  // Wait for the tutor so a resumed form starts pre-filled.
  if (tutor.isPending) return <Screen>{null}</Screen>;
  return <ClassForm initial={tutor.data ?? null} />;
}

function ClassForm({ initial }: { initial: Tutor | null }) {
  const { t, i18n } = useTranslation();
  const save = useSaveTutor();
  const [name, setName] = useState(initial?.name ?? '');
  const [className, setClassName] = useState(initial?.className ?? '');
  const [town, setTown] = useState(initial?.town ?? '');
  const [teaches, setTeaches] = useState<Teaching[]>(initial?.teaches ?? []);
  const [errors, setErrors] = useState<{ name?: string; className?: string; form?: string }>({});

  const firstName = name.trim().split(/\s+/)[0] ?? '';

  const submit = () => {
    const next = {
      name: name.trim() ? undefined : t('common.required'),
      className: className.trim() ? undefined : t('common.required'),
    };
    setErrors(next);
    if (next.name || next.className) return;
    save.mutate(
      {
        name: name.trim(),
        className: className.trim(),
        town: town.trim() || undefined,
        teaches: teaches.length ? teaches : undefined,
        locale: (i18n.resolvedLanguage ?? 'en') as AppLocale,
      },
      {
        onSuccess: () => router.push(ROUTES.upi),
        onError: () => setErrors({ form: t('common.errorGeneric') }),
      },
    );
  };

  return (
    <Screen
      footer={
        <>
          {errors.form ? (
            <Text variant="label" color="danger" accessibilityLiveRegion="polite">
              {errors.form}
            </Text>
          ) : null}
          <Button label={t('common.continue')} onPress={submit} loading={save.isPending} />
        </>
      }>
      <View style={styles.top}>
        <Stepper step={1} />
      </View>
      <View style={styles.head}>
        <Text variant="display" accessibilityRole="header">
          {t('onboarding.class.title')}
        </Text>
        <Text color="ink2">{t('onboarding.class.body')}</Text>
      </View>
      <Field
        label={t('onboarding.class.name')}
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (errors.name) setErrors((e) => ({ ...e, name: undefined }));
        }}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        error={errors.name}
      />
      <Field
        label={t('onboarding.class.className')}
        value={className}
        onChangeText={(v) => {
          setClassName(v);
          if (errors.className) setErrors((e) => ({ ...e, className: undefined }));
        }}
        placeholder={firstName ? t('onboarding.class.classNamePh', { name: firstName }) : undefined}
        autoCapitalize="words"
        helper={t('onboarding.class.classNameHelper')}
        error={errors.className}
      />
      <Field label={t('onboarding.class.town')} value={town} onChangeText={setTown} autoCapitalize="words" textContentType="addressCity" />
      <View style={styles.group}>
        <Text variant="label" color="ink2">
          {t('onboarding.class.teach')}
        </Text>
        <Pills options={TEACHING.map((v) => ({ value: v, label: t(`onboarding.class.teaches.${v}`) }))} selected={teaches} onChange={setTeaches} multi />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: space.sm },
  head: { gap: space.sm },
  group: { gap: space.sm },
});
