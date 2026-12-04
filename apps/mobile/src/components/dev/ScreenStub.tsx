import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, space } from '@/theme/tokens';

/**
 * Placeholder for a screen whose feature spec hasn't been built yet. Dev-only: shows the screen ID so routes
 * can be checked against the design before any UI exists. Copy here is intentionally not translated.
 */
export function ScreenStub({ id, title }: { id: string; title: string }) {
  return (
    <Screen>
      <View style={styles.card}>
        <Text variant="overline" color="muted">
          {id}
        </Text>
        <Text variant="title">{title}</Text>
        <Text variant="caption" color="muted">
          Not built yet — see specs/README.md for the spec that builds this screen.
        </Text>
      </View>
      <Link href="/debug" style={styles.link}>
        <Text variant="label" color="accentText">
          Open debug menu (G99)
        </Text>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.xs },
  link: { paddingVertical: space.md },
});
