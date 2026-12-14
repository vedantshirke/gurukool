/** Where G32 sends a tutor who is stuck: WhatsApp when a support number is configured, else email. */
import { normalizeIndianMobile } from '@gurukool/shared';

export const SUPPORT_EMAIL = 'support@anveshlabs.com';

/** The support WhatsApp number (E.164), from EXPO_PUBLIC_SUPPORT_WHATSAPP; undefined when unset or invalid. */
export function supportWhatsApp(raw = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP): string | undefined {
  return raw ? (normalizeIndianMobile(raw) ?? undefined) : undefined;
}
