/** Money input. Amounts are integer paise everywhere (CLAUDE.md rule 6); formatRupees (upi.ts) is the output side. */

/**
 * Parses a whole-rupee amount typed by a tutor ("1,200", " 650 ") into paise. Returns null for empty, zero,
 * negative, fractional or non-numeric input — fees are whole rupees.
 */
export function parseRupees(input: string): number | null {
  const s = input.replace(/[\s,₹]/g, '');
  if (!/^\d{1,7}$/.test(s)) return null;
  const rupees = Number(s);
  return rupees > 0 ? rupees * 100 : null;
}
