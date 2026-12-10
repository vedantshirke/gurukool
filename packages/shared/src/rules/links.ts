/** Links that leave the app: WhatsApp click-to-chat and the parent web pages (spec 102). */

export const PAY_BASE_URL = 'https://pay.anveshlabs.com';

/** WhatsApp click-to-chat. Opens the app if installed, else the web. Phone in E.164 (+91…). */
export function waLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Parent pay page for a due (P01). Spec 102 swaps the id for an opaque token. */
export const payLink = (dueId: string) => `${PAY_BASE_URL}/f/${encodeURIComponent(dueId)}`;

/** Parent receipt page for a payment (P03). */
export const receiptLink = (paymentId: string) => `${PAY_BASE_URL}/r/${encodeURIComponent(paymentId)}`;
