import { describe, expect, it } from 'vitest';

import { Tutor } from '../contracts';
import { parseRupees } from './money';
import { formatIndianMobile, normalizeIndianMobile } from './phone';
import { isValidVpa, normalizeVpa, upiIntent } from './upi';

describe('phone (G02)', () => {
  it.each([
    ['9822041410', '+919822041410'],
    ['98220 41410', '+919822041410'],
    [' 098220-41410', '+919822041410'],
    ['+91 98220 41410', '+919822041410'],
    ['919822041410', '+919822041410'],
    ['6000000000', '+916000000000'],
  ])('accepts %s', (input, out) => expect(normalizeIndianMobile(input)).toBe(out));

  it.each(['', '12345', '5822041410', '98220414100', 'abcdefghij', '+1 9822041410'])('rejects %s', (input) =>
    expect(normalizeIndianMobile(input)).toBeNull(),
  );

  it('formats for display', () => expect(formatIndianMobile('+919822041410')).toBe('+91 98220 41410'));
});

describe('UPI ID (G05)', () => {
  it.each(['sunita.k@okaxis', 'sunita_k-1@ybl', '9822041410@paytm', '  Sunita.K@OKAXIS '])('valid: %s', (v) =>
    expect(isValidVpa(v)).toBe(true),
  );
  it.each(['sunita', '@okaxis', 'sunita@', 'a b@okaxis', 'sunita@ok axis', 'sunita@1bank'])('invalid: %s', (v) =>
    expect(isValidVpa(v)).toBe(false),
  );
  it('normalises and agrees with the Tutor contract', () => {
    const vpa = normalizeVpa('  Sunita.K@OKAXIS ');
    expect(vpa).toBe('sunita.k@okaxis');
    expect(Tutor.shape.upiVpa.safeParse(vpa).success).toBe(true);
  });
  it('test intent has no amount; a fee intent has amount and INR', () => {
    const test = new URL(upiIntent({ vpa: 'sunita.k@okaxis', payeeName: 'Sunita Kulkarni' }).replace('upi://', 'https://x/'));
    expect(test.searchParams.get('pa')).toBe('sunita.k@okaxis');
    expect(test.searchParams.get('pn')).toBe('Sunita Kulkarni');
    expect(test.searchParams.has('am')).toBe(false);
    const fee = new URL(upiIntent({ vpa: 'a@b', payeeName: 'S', amountPaise: 1500_00, note: 'Nov fee' }).replace('upi://', 'https://x/'));
    expect(fee.searchParams.get('am')).toBe('1500.00');
    expect(fee.searchParams.get('cu')).toBe('INR');
  });
});

describe('parseRupees (G06)', () => {
  it.each([
    ['1200', 1200_00],
    ['1,200', 1200_00],
    [' ₹650 ', 650_00],
  ])('%s → %i paise', (input, paise) => expect(parseRupees(input)).toBe(paise));
  it.each(['', '0', '-5', '12.5', 'abc', '12345678'])('rejects %s', (input) => expect(parseRupees(input)).toBeNull());
});
