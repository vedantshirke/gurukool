import { Plus } from 'phosphor-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

/** Floating "+ Add …" pill, bottom right. `inTabs`: sits above the tab bar (which owns the bottom inset). */
export function Fab({ label, onPress, inTabs }: { label: string; onPress: () => void; inTabs?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { bottom: (inTabs ? 0 : insets.bottom) + space.xl }, pressed && { opacity: 0.9 }]}>
      <Plus color={colors.onInk} size={20} weight="bold" />
      <Text variant="bodyStrong" color="onInk">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 52,
    paddingLeft: space.lg,
    paddingRight: space.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    elevation: 6,
    shadowColor: colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
});
