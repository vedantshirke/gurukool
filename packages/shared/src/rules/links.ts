/** Links that leave the app: WhatsApp click-to-chat and the parent web pages (spec 102). */

export const PAY_BASE_URL = 'https://pay.anveshlabs.com';

/** WhatsApp click-to-chat. Opens the app if installed, else the web. Phone in E.164 (+91…). */
export function waLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Parent pay page (P01) for a student (spec 102): every open due up to this month, so one stable link serves every
 * reminder. No token (a hand-built fixture) → no link.
 */
export const payLink = (payToken: string | undefined) => (payToken ? `${PAY_BASE_URL}/f/${encodeURIComponent(payToken)}` : undefined);

/** Parent receipt page for a payment (P03). Never the receipt number, which is guessable. */
export const receiptLink = (receiptToken: string | undefined) =>
  receiptToken ? `${PAY_BASE_URL}/r/${encodeURIComponent(receiptToken)}` : undefined;
