import { hasDevanagari, padForAndroidLayout } from '../devanagari';

describe('padForAndroidLayout', () => {
  it('adds a trailing thin space to text with Devanagari', () => {
    expect(padForAndroidLayout('सब देखें')).toBe('सब देखें ');
    expect(padForAndroidLayout('WhatsApp पर फिर भेजें')).toBe('WhatsApp पर फिर भेजें ');
  });

  it('leaves Latin-only text alone', () => {
    expect(padForAndroidLayout('See all')).toBe('See all');
    expect(padForAndroidLayout('₹1,200 · UPI')).toBe('₹1,200 · UPI');
    expect(hasDevanagari('')).toBe(false);
  });
});
