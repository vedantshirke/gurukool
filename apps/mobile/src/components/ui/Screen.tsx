import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';

type Props = {
  children: React.ReactNode;
  /** Fixed above the scrolling body (e.g. TopBar). */
  header?: React.ReactNode;
  /** Sticky at the bottom (primary action). Rises with the keyboard. */
  footer?: React.ReactNode;
  scroll?: boolean;
};

/**
 * Safe-area page on the ivory background. Body and footer sit in a KeyboardAvoidingView (padding on both
 * platforms — Android is edge-to-edge in SDK 58, so window resizing alone doesn't lift the footer).
 */
export function Screen({ children, header, footer, scroll = true }: Props) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', ...(footer ? [] : (['bottom'] as const))]}>
      {header}
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {scroll ? (
          <ScrollView style={styles.fill} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, styles.content]}>{children}</View>
        )}
        {footer ? (
          <SafeAreaView edges={['bottom']} style={styles.footer}>
            {footer}
          </SafeAreaView>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  content: { flexGrow: 1, padding: space.xl, gap: space.lg },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md + 2, paddingBottom: space.md, gap: space.sm, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
