/**
 * Leaving the app to message a parent. Free plan: everything goes through the tutor's own WhatsApp via a wa.me link
 * (works in Expo Go; opens the app if installed, else the browser). One object so tests can spy on it.
 */
import { waLink } from '@gurukool/shared';
import { Linking, Share } from 'react-native';

export const share = {
  /** Opens WhatsApp on a chat with `phone` (E.164) and `text` typed in. Rejects if nothing can open it. */
  async openWhatsApp(phone: string, text: string): Promise<void> {
    await Linking.openURL(waLink(phone, text));
  },
  /** System share sheet with plain text (receipt). Resolves false if the tutor dismissed it. */
  async shareText(message: string): Promise<boolean> {
    const r = await Share.share({ message });
    return r.action === Share.sharedAction;
  },
};
