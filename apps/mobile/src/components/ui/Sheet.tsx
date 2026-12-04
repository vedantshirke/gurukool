import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

type Props = { title?: string; children: React.ReactNode; /** Draws its own top corners (gallery / custom sheets). */ standalone?: boolean };

/**
 * Figma "Bottom sheet" body: grab handle, optional title, 16-pt stack. Routes G09, G11 and G24 open as native
 * form sheets (RootLayout), so the system draws the scrim and corners; `standalone` draws them here instead.
 */
export function Sheet({ title, children, standalone }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, standalone && styles.standalone]}>
      <View style={styles.handle} importantForAccessibility="no" accessibilityElementsHidden />
      <ScrollView
        bounces={false}
        contentContainerStyle={[styles.content, { paddingBottom: space.xxl + insets.bottom }]}
        keyboardShouldPersistTaps="handled">
        {title ? (
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: colors.surface, flexShrink: 1 },
  standalone: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line, marginTop: space.md },
  content: { paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.lg },
});
