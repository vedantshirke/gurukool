import i18n from '@/i18n';

import { formatDays, formatSchedule, formatTimeRange } from '../schedule';

describe('schedule', () => {
  afterAll(() => i18n.changeLanguage('en'));

  it('formats days as ranges or lists', async () => {
    await i18n.changeLanguage('en');
    expect(formatDays(['mon', 'tue', 'wed', 'thu', 'fri'], i18n.t)).toBe('Mon–Fri');
    expect(formatDays(['fri', 'mon', 'wed'], i18n.t)).toBe('Mon, Wed, Fri');
    expect(formatDays(['sat', 'sun'], i18n.t)).toBe('Sat, Sun');
    expect(formatDays(['mon', 'tue', 'wed', 'sat'], i18n.t)).toBe('Mon–Wed, Sat');
  });

  it('formats times, sharing am/pm when it can', async () => {
    await i18n.changeLanguage('en');
    expect(formatTimeRange('17:00', '18:30', i18n.t)).toBe('5:00–6:30 pm');
    expect(formatTimeRange('11:00', '12:30', i18n.t)).toBe('11:00 am–12:30 pm');
    expect(formatSchedule({ days: ['mon', 'wed', 'fri'], startsAt: '07:00', endsAt: '08:30' }, i18n.t)).toBe('Mon, Wed, Fri · 7:00–8:30 am');
    await i18n.changeLanguage('mr');
    expect(formatTimeRange('17:00', '18:30', i18n.t)).toBe('सायं. 5:00–6:30');
  });
});
