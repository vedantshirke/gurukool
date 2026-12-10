import type { CalendarEvent } from '@gurukool/shared';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import type { NewCalendarEvent } from '@/repositories/types';
import { clock } from '@/services/clock';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW)); // Wed 18 Nov 2026
afterEach(() => clock.reset());

const seeded = (events: NewCalendarEvent[] = []) => {
  const store = createMockStore();
  store.reset('seed');
  events.forEach((e, i) => store.state.events.push({ ...e, id: `e${i}` } as CalendarEvent));
  return store;
};
// The design's November, on real 2026 weekdays.
const DESIGN: NewCalendarEvent[] = [
  { kind: 'holiday', from: '2026-11-21', to: '2026-11-21', batchIds: ['b1', 'b2', 'b3'], notifyParents: true },
  { kind: 'studentLeave', studentId: 's6', from: '2026-11-23', to: '2026-11-25', reason: 'Family function' },
  { kind: 'classChange', batchId: 'b1', date: '2026-11-27', change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: true },
  { kind: 'holiday', from: '2026-12-24', to: '2026-12-26', batchIds: ['b3'], note: 'Christmas', notifyParents: false },
];

describe('G23 Calendar (AC-004.5)', () => {
  it('shows the month with dots and Coming up by kind', async () => {
    await renderApp({ store: seeded(DESIGN), initialUrl: '/(tabs)/calendar' });
    expect(await screen.findByText('November 2026')).toBeTruthy();
    expect(screen.getByText('Coming up')).toBeTruthy();
    expect(screen.getByLabelText('Sat 21 November, 1 item')).toBeTruthy();
    expect(screen.getByLabelText('Mon 23 November, 1 item')).toBeTruthy();
    // Coming up: holiday, leave, class change, and next month's range holiday.
    expect(screen.getByLabelText("No classes, Your leave · all batches, Shared on WhatsApp, Holiday")).toBeTruthy();
    expect(screen.getByLabelText('Aarav Deshmukh, On leave till 25 November · Family function, On leave')).toBeTruthy();
    expect(screen.getByLabelText('Evening Maths at 4:00 pm, Moved from 5:00 pm, this day only, Class change')).toBeTruthy();
    expect(screen.getByLabelText('No English, 24 December – 26 December · Christmas, Holiday')).toBeTruthy();
  });

  it('selecting a day lists its items; tapping again clears; month navigation', async () => {
    await renderApp({ store: seeded(DESIGN), initialUrl: '/(tabs)/calendar' });
    await fireEvent.press(await screen.findByLabelText('Tue 24 November, 1 item'));
    expect(screen.getByText('Tue, 24 November')).toBeTruthy();
    expect(screen.queryByText('No classes')).toBeNull();
    expect(screen.getByText('Aarav Deshmukh')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Thu 19 November'));
    expect(screen.getByText('Nothing on this day.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Thu 19 November'));
    expect(screen.getByText('Coming up')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    expect(await screen.findByText('December 2026')).toBeTruthy();
    expect(screen.getByLabelText('Fri 25 December, 1 item')).toBeTruthy();
  });

  it('remove with Undo', async () => {
    const store = seeded(DESIGN);
    await renderApp({ store, initialUrl: '/(tabs)/calendar' });
    await fireEvent.press(await screen.findByText('Aarav Deshmukh'));
    await fireEvent.press(screen.getByRole('button', { name: 'Remove: Aarav Deshmukh' }));
    expect(await screen.findByText('Removed')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('Aarav Deshmukh')).toBeNull());
    expect(store.state.events.some((e) => e.kind === 'studentLeave')).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Aarav Deshmukh')).toBeTruthy();
    expect(store.state.events.find((e) => e.kind === 'studentLeave')?.id).toBe('e1');
  });

  it('empty and Add opens the sheet with the selected date', async () => {
    const { getPathname } = await renderApp({ store: seeded(), initialUrl: '/(tabs)/calendar' });
    expect(await screen.findByText("Nothing planned. Add your holidays and students' leaves here.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(getPathname()).toBe('/calendar/new'));
  });
});
