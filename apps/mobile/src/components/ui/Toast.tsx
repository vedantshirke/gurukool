import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

/** Plain messages go quickly; one with an action ("View receipt") stays long enough to reach it. */
const SHOW_MS = 4500;
const SHOW_WITH_ACTION_MS = 8000;

/** Renders the current toast above everything (mounted once in RootLayout). Announced to screen readers. */
export function ToastHost() {
  const toast = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(hide, toast.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    return () => clearTimeout(id);
  }, [toast, hide]);

  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 88 }]}>
      <View style={[styles.toast, toast.tone === 'danger' && { backgroundColor: colors.danger }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
        <Text variant="body" color="onInk" style={styles.message}>
          {toast.message}
        </Text>
        {toast.action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.action.label}
            hitSlop={8}
            onPress={() => {
              toast.action?.onPress();
              hide();
            }}
            style={styles.action}>
            <Text variant="bodyStrong" color="accent">
              {toast.action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.xl, right: space.xl, alignItems: 'stretch' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48, paddingVertical: space.md, paddingHorizontal: space.lg, backgroundColor: colors.ink, borderRadius: radius.md },
  message: { flex: 1 },
  action: { minHeight: 48, justifyContent: 'center' },
});
