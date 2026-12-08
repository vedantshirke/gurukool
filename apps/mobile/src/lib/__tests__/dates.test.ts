import i18n from '@/i18n';

import { dayLabel, formatDateTime, formatDay, formatPeriod, istClockOf } from '../dates';

describe('dates', () => {
  afterAll(() => i18n.changeLanguage('en'));

  it('formats months and days, with the year only when it differs', async () => {
    await i18n.changeLanguage('en');
    expect(formatPeriod('2026-11', i18n.t)).toBe('November');
    expect(formatPeriod('2025-12', i18n.t, '2026')).toBe('December 2025');
    expect(formatDay('2026-11-05', i18n.t, '2026')).toBe('5 November');
    await i18n.changeLanguage('mr');
    expect(formatPeriod('2026-11', i18n.t)).toBe('नोव्हेंबर');
  });

  it('labels today and yesterday, across a month boundary', async () => {
    await i18n.changeLanguage('en');
    expect(dayLabel('2026-12-01', '2026-12-01', i18n.t)).toBe('Today');
    expect(dayLabel('2026-11-30', '2026-12-01', i18n.t)).toBe('Yesterday');
    expect(dayLabel('2026-11-17', '2026-12-01', i18n.t)).toBe('17 November');
  });

  it('shows timestamps in IST', async () => {
    await i18n.changeLanguage('en');
    expect(istClockOf('2026-11-17T15:12:00Z')).toBe('20:42');
    expect(formatDateTime('2026-11-17T15:12:00Z', i18n.t, '2026')).toBe('17 November, 8:42 pm');
  });
});
