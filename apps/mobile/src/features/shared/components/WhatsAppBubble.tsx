import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

/** How the message will look in WhatsApp: green bubble, text as sent (links shown as typed). */
export function WhatsAppBubble({ text }: { text: string }) {
  return (
    <View style={styles.bubble} accessible accessibilityLabel={text}>
      <Text variant="body" style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { backgroundColor: colors.whatsappSoft, borderRadius: radius.md, borderBottomLeftRadius: 4, padding: space.md, alignSelf: 'stretch' },
  text: { fontSize: 15, lineHeight: 22 },
});
