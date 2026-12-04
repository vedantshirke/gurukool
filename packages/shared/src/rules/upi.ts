/**
 * UPI intent link for the parent pay page (spec doc "Fee collection"). Money goes straight to the tutor's VPA;
 * Gurukool never holds it. A raw upi:// link isn't tappable inside WhatsApp, so messages carry an https link
 * to the pay page, which opens this.
 */
export function upiIntent(p: { vpa: string; payeeName: string; amountPaise: number; note: string }): string {
  const rupees = (p.amountPaise / 100).toFixed(2);
  const q = new URLSearchParams({ pa: p.vpa, pn: p.payeeName, am: rupees, cu: 'INR', tn: p.note.slice(0, 50) });
  return `upi://pay?${q.toString()}`;
}

/** ₹ formatting with Indian grouping: 150000 paise → "₹1,500". Paise shown only when non-zero. */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  const opts = Number.isInteger(rupees) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `₹${rupees.toLocaleString('en-IN', opts)}`;
}
