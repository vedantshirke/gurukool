import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';

type Props = { children: React.ReactNode; footer?: React.ReactNode; scroll?: boolean };

/** Safe-area page on the ivory background, with an optional sticky footer for the primary action. */
export function Screen({ children, footer, scroll = true }: Props) {
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <Body style={styles.body} contentContainerStyle={scroll ? styles.content : undefined}>
        {children}
      </Body>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1 },
  content: { padding: space.xl, gap: space.lg },
  footer: { padding: space.xl, gap: space.sm, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
