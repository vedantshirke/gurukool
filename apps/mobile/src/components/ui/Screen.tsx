import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, RefreshControl, ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';

type Props = {
  children: React.ReactNode;
  /** Fixed above the scrolling body (e.g. TopBar). */
  header?: React.ReactNode;
  /** Sticky at the bottom (primary action). Rises with the keyboard. */
  footer?: React.ReactNode;
  scroll?: boolean;
  /** Inside the tab navigator: the tab bar owns the bottom inset. */
  inTabs?: boolean;
  /** Pull to refresh. */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** The body's ScrollView, e.g. to bring an inline confirmation into view. */
  scrollRef?: React.Ref<ScrollViewInstance>;
};

/** True while the software keyboard is up. */
function useKeyboardVisible() {
  const [visible, setVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * Safe-area page on the ivory background. Body and footer sit in a KeyboardAvoidingView (padding on both
 * platforms — Android is edge-to-edge in SDK 58, so window resizing alone doesn't lift the footer).
 */
export function Screen({ children, header, footer, scroll = true, inTabs, onRefresh, refreshing = false, scrollRef }: Props) {
  // The keyboard covers the navigation bar, so the footer must not add the bottom inset on top of it (found on
  // device: a ~48 dp gap above the keyboard hid field errors below the fold).
  const keyboardVisible = useKeyboardVisible();
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', ...(footer || inTabs ? [] : (['bottom'] as const))]}>
      {header}
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            style={styles.fill}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.accent]} tintColor={colors.accent} /> : undefined}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, styles.content]}>{children}</View>
        )}
        {footer ? (
          <SafeAreaView edges={keyboardVisible ? [] : ['bottom']} style={styles.footer}>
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
