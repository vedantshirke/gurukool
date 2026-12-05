/** Indian mobile numbers (sign-in G02, parent numbers G17). Stored as +91 followed by 10 digits. */

/**
 * Accepts what people type or paste — spaces, dashes, a leading 0, +91 or 91 — and returns "+91XXXXXXXXXX",
 * or null if it isn't a 10-digit Indian mobile number (those start with 6, 7, 8 or 9).
 */
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

/** "+919822041410" → "+91 98220 41410" (how Indian numbers are usually written). */
export function formatIndianMobile(e164: string): string {
  const d = e164.replace(/^\+91/, '');
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : e164;
}
