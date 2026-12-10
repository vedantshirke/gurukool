import type { Student } from '@gurukool/shared';

/**
 * G16 search: student or parent name (case-insensitive, any script), or 3+ digits anywhere in the parent's number
 * (spaces in the query ignored). An empty query matches everyone.
 */
export function matchesQuery(s: Pick<Student, 'name' | 'parentName' | 'parentPhone'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const digits = q.replace(/[\s-]/g, '');
  if (/^\+?\d{3,}$/.test(digits)) return s.parentPhone.replace(/\D/g, '').includes(digits.replace('+', ''));
  return s.name.toLowerCase().includes(q) || s.parentName.toLowerCase().includes(q);
}
