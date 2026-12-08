/**
 * Injectable clock (CLAUDE.md rule 7). Features call clock.now() / todayIST(), never new Date() or Date.now(),
 * so the debug menu can move time and tests can pin it. All day boundaries are midnight Asia/Kolkata.
 */
let offsetMs = 0;

export const clock = {
  now(): Date {
    // eslint-disable-next-line no-restricted-properties -- the one allowed place
    return new Date(Date.now() + offsetMs);
  },
  /** YYYY-MM-DD in IST. */
  todayIST(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(this.now());
  },
  /** Debug/test only. */
  advanceDays(days: number): void {
    offsetMs += days * 86_400_000;
  },
  reset(): void {
    offsetMs = 0;
  },
  /** Test only: pins `now()` to an ISO instant (the offset keeps the clock ticking from there). */
  setNow(iso: string): void {
    // eslint-disable-next-line no-restricted-properties -- the one allowed place
    offsetMs = Date.parse(iso) - Date.now();
  },
};
