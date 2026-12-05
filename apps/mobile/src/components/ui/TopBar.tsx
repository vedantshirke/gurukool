import { router } from 'expo-router';
import { CaretLeft } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

type Props = { title?: string; onBack?: () => void; right?: React.ReactNode };

/** Figma "Top bar": back button, title, optional action on the right. Back defaults to router.back(). */
export function TopBar({ title, onBack, right }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        hitSlop={4}
        onPress={onBack ?? (() => router.back())}
        style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.paper }]}>
        <CaretLeft color={colors.ink} size={24} />
      </Pressable>
      <Text variant="title" numberOfLines={1} style={styles.title} accessibilityRole="header">
        {title ?? ''}
      </Text>
      {right ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 60, paddingTop: space.sm, paddingLeft: space.sm, paddingRight: space.md },
  back: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
});
