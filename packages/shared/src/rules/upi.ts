import { VPA_PATTERN } from '../contracts';

/**
 * UPI intent link for the parent pay page (spec doc "Fee collection"). Money goes straight to the tutor's VPA;
 * Gurukool never holds it. A raw upi:// link isn't tappable inside WhatsApp, so messages carry an https link
 * to the pay page, which opens this.
 */
export function upiIntent(p: { vpa: string; payeeName: string; amountPaise?: number; note?: string }): string {
  const q = new URLSearchParams({ pa: p.vpa, pn: p.payeeName });
  // No amount = a test code (G05): the payer's app shows the payee name, and nothing is pre-filled to pay.
  if (p.amountPaise != null) {
    q.set('am', (p.amountPaise / 100).toFixed(2));
    q.set('cu', 'INR');
  }
  if (p.note) q.set('tn', p.note.slice(0, 50));
  return `upi://pay?${q.toString()}`;
}

/** True for a well-formed UPI ID (name@handle). Whitespace around it is ignored; case doesn't matter. */
export function isValidVpa(input: string): boolean {
  return VPA_PATTERN.test(input.trim());
}

/** The stored form of a UPI ID: trimmed, lower-case. */
export function normalizeVpa(input: string): string {
  return input.trim().toLowerCase();
}

/** ₹ formatting with Indian grouping: 150000 paise → "₹1,500". Paise shown only when non-zero. */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  const opts = Number.isInteger(rupees) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `₹${rupees.toLocaleString('en-IN', opts)}`;
}
