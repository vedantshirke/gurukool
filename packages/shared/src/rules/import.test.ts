import { describe, expect, it } from 'vitest';

import { parsePastedList } from './import';
import { dueDayLabel, renderMessage } from './messages';
import { welcomeFirstFee } from './reminders';

describe('parsePastedList (AC-003.5)', () => {
  it('reads child - parent - mobile lines in any common format', () => {
    const { rows, skipped } = parsePastedList(
      [
        'Ishaan Joshi - Rekha Joshi - 98901 22654',
        '2) Aarav Deshmukh, Kavita Deshmukh, +91 98220-41411',
        'Riya Patil | 09850012345',
        '9850011273  Om Pawar  Anita Pawar',
        'इशान जोशी - रेखा जोशी - 9890122655',
        '',
        'Meera Jadhav - no number yet',
        'Tanvi 12345',
      ].join('\n'),
    );
    expect(rows).toEqual([
      { childName: 'Ishaan Joshi', parentName: 'Rekha Joshi', phone: '+919890122654' },
      { childName: 'Aarav Deshmukh', parentName: 'Kavita Deshmukh', phone: '+919822041411' },
      { childName: 'Riya Patil', parentName: undefined, phone: '+919850012345' },
      { childName: 'Om Pawar', parentName: 'Anita Pawar', phone: '+919850011273' },
      { childName: 'इशान जोशी', parentName: 'रेखा जोशी', phone: '+919890122655' },
    ]);
    expect(skipped).toEqual(['Meera Jadhav - no number yet', 'Tanvi 12345']);
  });

  it('keeps siblings (same phone, different child) but drops exact repeats', () => {
    const { rows } = parsePastedList('Ishaan - 9890122654\nIshaan - 98901 22654\nAnaya - 9890122654');
    expect(rows.map((r) => r.childName)).toEqual(['Ishaan', 'Anaya']);
  });

  it('a bare number is a row with no names', () => {
    expect(parsePastedList('9890122654').rows).toEqual([{ phone: '+919890122654', childName: undefined, parentName: undefined }]);
  });
});

describe('welcome message', () => {
  it('names the fee and the due day in the parent language', () => {
    const vars = { class: "Sunita's Classes", student: 'Ishaan', amount: '₹1,200', month: '' };
    expect(renderMessage('welcome', 'en', { ...vars, dueDay: dueDayLabel(5, 'en') })).toContain('₹1,200 a month, due on the 5th.');
    expect(renderMessage('welcome', 'mr', { ...vars, dueDay: dueDayLabel(5, 'mr') })).toContain('दर महिन्याच्या 5 तारखेला');
    expect([1, 2, 3, 11, 12, 13, 21, 22].map((d) => dueDayLabel(d, 'en'))).toEqual(['1st', '2nd', '3rd', '11th', '12th', '13th', '21st', '22nd']);
  });
});

describe('welcome with the first fee', () => {
  const vars = { class: 'Sunita Tuition', student: 'Kiran', amount: '₹1,200', month: 'December', dueDay: '5th', first: '₹850', link: 'https://pay.anveshlabs.com/d/x' };
  it('names the prorated first month and carries the link', () => {
    const text = renderMessage('welcomeFirst', 'en', vars);
    expect(text).toContain('₹1,200 a month, due on the 5th. For December it is ₹850, for the days left.');
    expect(text).toContain('Pay here: https://pay.anveshlabs.com/d/x');
    expect(renderMessage('welcomeFirst', 'mr', { ...vars, month: 'डिसेंबर', dueDay: '5' })).toContain('डिसेंबरची फी उरलेल्या दिवसांसाठी ₹850.');
    expect(renderMessage('welcomeFirst', 'hi', { ...vars, link: undefined })).not.toContain('{link}');
  });
  it('welcomeFirstFee: mention when prorated, link when already due', () => {
    const due = { id: 'd', studentId: 's', period: '2026-12', amount: 850_00, amountPaid: 0, dueDate: '2026-12-10', status: 'due' as const };
    expect(welcomeFirstFee(due, 1200_00, '2026-12-10')).toEqual({ mention: true, withLink: true });
    // Joined 3 Dec, due on the 5th: prorated, not yet due.
    expect(welcomeFirstFee({ ...due, amount: 1000_00, dueDate: '2026-12-05' }, 1200_00, '2026-12-03')).toEqual({ mention: true, withLink: false });
    // Joined on the 1st: full fee, due later — the plain welcome.
    expect(welcomeFirstFee({ ...due, amount: 1200_00, dueDate: '2026-12-05' }, 1200_00, '2026-12-01')).toEqual({ mention: false, withLink: false });
    expect(welcomeFirstFee(undefined, 1200_00, '2026-12-01')).toEqual({ mention: false, withLink: false });
    expect(welcomeFirstFee({ ...due, status: 'paid' }, 1200_00, '2026-12-10')).toEqual({ mention: false, withLink: false });
  });
});
