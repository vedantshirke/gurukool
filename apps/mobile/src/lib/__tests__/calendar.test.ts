import { monthGrid, shiftPeriod } from '../calendar';

describe('monthGrid', () => {
  it('starts on Sunday and pads to whole weeks', () => {
    const nov = monthGrid('2026-11'); // 1 Nov 2026 is a Sunday
    expect(nov[0]).toEqual(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07']);
    expect(nov).toHaveLength(5);
    expect(nov[4]).toEqual(['2026-11-29', '2026-11-30', null, null, null, null, null]);
    const feb = monthGrid('2028-02'); // leap year, 1 Feb 2028 is a Tuesday
    expect(feb[0]!.slice(0, 3)).toEqual([null, null, '2028-02-01']);
    expect(feb.flat().filter(Boolean)).toHaveLength(29);
  });
  it('shiftPeriod across years', () => {
    expect(shiftPeriod('2026-12', 1)).toBe('2027-01');
    expect(shiftPeriod('2026-01', -1)).toBe('2025-12');
    expect(shiftPeriod('2026-11', 0)).toBe('2026-11');
  });
});
