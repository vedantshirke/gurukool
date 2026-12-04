import i18n from '@/i18n';

import { clockMinutes, clockToPickerDate, formatClock, pickerDateToClock } from '../time';

describe('time', () => {
  afterAll(() => i18n.changeLanguage('en'));

  it('formats 24-hour class times per language', async () => {
    await i18n.changeLanguage('en');
    expect(formatClock('17:00', i18n.t)).toBe('5:00 pm');
    expect(formatClock('07:05', i18n.t)).toBe('7:05 am');
    expect(formatClock('00:30', i18n.t)).toBe('12:30 am');
    expect(formatClock('12:00', i18n.t)).toBe('12:00 pm');
    await i18n.changeLanguage('mr');
    expect(formatClock('17:00', i18n.t)).toBe('सायं. 5:00');
    await i18n.changeLanguage('hi');
    expect(formatClock('07:00', i18n.t)).toBe('सुबह 7:00');
  });

  it('orders and round-trips through the picker', () => {
    expect(clockMinutes('18:30') > clockMinutes('17:00')).toBe(true);
    expect(pickerDateToClock(clockToPickerDate('06:45'))).toBe('06:45');
  });
});
