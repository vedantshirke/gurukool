/** Bulk import (G18 "Paste a list"): turn lines from WhatsApp or a notebook into students. Never guesses a number. */
import { normalizeIndianMobile } from './phone';

export type PastedRow = { childName?: string; parentName?: string; phone: string };

// An Indian mobile written any common way: optional +91 / 91 / 0, then 10 digits starting 6–9 with optional
// spaces or dashes between digits.
const MOBILE = /(?:\+?91[\s-]?|\b0)?[6-9](?:[\s-]?\d){9}\b/;
const LEADING_NUMBER = /^\s*(?:\d{1,3}[.)]|[-*•])\s+/;
const SEPARATORS = /\s*[-–—,|:\t]\s*|\s{2,}/;

/**
 * One row per line that contains an Indian mobile. What's left of the line is split on - , | : tab or 2+ spaces:
 * first part = child's name, second = parent's name. Blank lines are ignored; lines with no valid mobile are
 * returned in `skipped`; an identical child + phone pair is kept once.
 */
export function parsePastedList(text: string): { rows: PastedRow[]; skipped: string[] } {
  const rows: PastedRow[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(MOBILE);
    const phone = m ? normalizeIndianMobile(m[0]) : null;
    if (!m || !phone) {
      skipped.push(line);
      continue;
    }
    const rest = (line.slice(0, m.index) + ' ' + line.slice((m.index ?? 0) + m[0].length)).replace(LEADING_NUMBER, '');
    const parts = rest
      .split(SEPARATORS)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter((p) => p && !/^[\d\s+]+$/.test(p));
    const row: PastedRow = { phone, childName: parts[0], parentName: parts[1] };
    const key = `${phone}|${(row.childName ?? '').toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(row);
  }
  return { rows, skipped };
}
