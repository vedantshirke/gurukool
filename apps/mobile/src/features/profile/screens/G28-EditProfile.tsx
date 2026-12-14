import { formatIndianMobile, isValidVpa, normalizeVpa, type Tutor } from '@gurukool/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar, Button, Field, Screen, Skeleton, TopBar } from '@/components/ui';
import { useTutor } from '@/features/shared/hooks/useCore';
import { showToast } from '@/stores/toast';
import { space } from '@/theme/tokens';

import { useUpdateTutor } from '../hooks/useProfile';

/** G28 — Edit profile: name, class name, town, UPI ID, receipt address. The sign-in number is read-only. */
export function EditProfileScreen() {
  const { t } = useTranslation();
  const tutor = useTutor();
  const header = <TopBar title={t('settings.profile.title')} />;
  if (tutor.isPending || !tutor.data) {
    return (
      <Screen header={header}>
        <Skeleton height={320} />
      </Screen>
    );
  }
  return <Form tutor={tutor.data} header={header} />;
}

function Form({ tutor, header }: { tutor: Tutor; header: React.ReactNode }) {
  const { t } = useTranslation();
  const save = useUpdateTutor();
  const [name, setName] = useState(tutor.name);
  const [className, setClassName] = useState(tutor.className);
  const [town, setTown] = useState(tutor.town ?? '');
  const [vpa, setVpa] = useState(tutor.upiVpa ?? '');
  const [address, setAddress] = useState(tutor.receiptAddress ?? '');
  const [tried, setTried] = useState(false);

  const errors = {
    name: name.trim() ? undefined : t('common.required'),
    className: className.trim() ? undefined : t('common.required'),
    vpa: vpa.trim() && !isValidVpa(vpa) ? t('settings.profile.upiInvalid') : undefined,
  };
  const patch = {
    name: name.trim(),
    className: className.trim(),
    town: town.trim() || undefined,
    upiVpa: vpa.trim() ? normalizeVpa(vpa) : undefined,
    receiptAddress: address.trim() || undefined,
  };
  const changed = (Object.keys(patch) as (keyof typeof patch)[]).some((k) => (patch[k] ?? '') !== (tutor[k] ?? ''));

  const onSave = () => {
    setTried(true);
    if (errors.name || errors.className || errors.vpa) return;
    save.mutate(patch, {
      onSuccess: () => {
        router.back();
        showToast({ message: t('settings.profile.saved') });
      },
      onError: () => showToast({ message: t('common.errorGeneric'), tone: 'danger' }),
    });
  };

  return (
    <Screen header={header} footer={<Button label={t('settings.profile.save')} disabled={!changed} loading={save.isPending} onPress={onSave} />}>
      <View style={styles.avatar}>
        <Avatar name={name || tutor.name} size={72} />
      </View>
      <Field label={t('settings.profile.name')} value={name} onChangeText={setName} autoCapitalize="words" error={tried ? errors.name : undefined} />
      <Field
        label={t('settings.profile.className')}
        value={className}
        onChangeText={setClassName}
        autoCapitalize="words"
        helper={t('settings.profile.classHelp')}
        error={tried ? errors.className : undefined}
      />
      <Field label={t('settings.profile.town')} value={town} onChangeText={setTown} autoCapitalize="words" />
      <Field label={t('settings.profile.phone')} value={formatIndianMobile(tutor.phone)} editable={false} helper={t('settings.profile.phoneHelp')} />
      <Field
        label={t('settings.profile.upi')}
        value={vpa}
        onChangeText={setVpa}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="name@bank"
        helper={t('settings.profile.upiHelp')}
        error={tried ? errors.vpa : undefined}
      />
      <Field label={t('settings.profile.address')} value={address} onChangeText={setAddress} multiline maxLength={120} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', paddingVertical: space.sm },
});
