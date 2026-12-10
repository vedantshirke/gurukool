/** Links that leave the app: WhatsApp click-to-chat and the parent web pages (spec 102). */

export const PAY_BASE_URL = 'https://pay.anveshlabs.com';

/** WhatsApp click-to-chat. Opens the app if installed, else the web. Phone in E.164 (+91…). */
export function waLink(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Parent pay page (P01) for one due or several of one student's dues (a combined reminder) — the page shows the
 * total and pays it in one UPI request. Spec 102 swaps the ids for an opaque token.
 */
export const payLink = (dueIds: string | string[]) =>
  `${PAY_BASE_URL}/f/${(Array.isArray(dueIds) ? dueIds : [dueIds]).map(encodeURIComponent).join('.')}`;

/** Parent receipt page for a payment (P03). */
export const receiptLink = (paymentId: string) => `${PAY_BASE_URL}/r/${encodeURIComponent(paymentId)}`;
