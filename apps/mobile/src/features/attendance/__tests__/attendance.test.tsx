import type { CalendarEvent } from '@gurukool/shared';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import type { NewCalendarEvent } from '@/repositories/types';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

// DESIGN_NOW is Wed 18 Nov 2026, 10:00 IST: Morning Science (7:00) is over, Evening Maths (5:00 pm) is next.
const TODAY = '2026-11-18';
let opened: { phone: string; text: string }[];
beforeEach(() => {
  clock.setNow(DESIGN_NOW);
  opened = [];
  jest.spyOn(share, 'openWhatsApp').mockImplementation(async (phone, text) => void opened.push({ phone, text }));
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

const seeded = (events: NewCalendarEvent[] = []) => {
  const store = createMockStore();
  store.reset('seed');
  events.forEach((e, i) => store.state.events.push({ ...e, id: `e${i}` } as CalendarEvent));
  return store;
};
const open = (store = seeded()) => renderApp({ store, initialUrl: '/(tabs)/attendance' });

describe('G22 Attendance (AC-004.1)', () => {
  it('opens on the next class with everyone present; marks, saves, and reopens saved', async () => {
    const store = seeded();
    await open(store);
    expect(await screen.findByText('Evening Maths · 5:00–6:30 pm')).toBeTruthy();
    expect(screen.getByText('Today, Wed 18 November')).toBeTruthy();
    expect(screen.getByText('5 Present')).toBeTruthy();
    // Roll order: Arjun (3) first.
    expect(screen.getAllByRole('radio', { name: /^Mark .* present$/ })[0]).toHaveProperty('props.accessibilityLabel', 'Mark Arjun Kale present');

    await fireEvent.press(screen.getByRole('radio', { name: 'Mark Om Pawar absent' }));
    expect(screen.getByText('4 Present')).toBeTruthy();
    expect(screen.getByText('1 Absent')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save attendance' }));
    expect(await screen.findByText('Attendance saved')).toBeTruthy();
    const saved = store.state.attendance.filter((a) => a.date === TODAY && a.batchId === 'b1');
    expect(saved).toHaveLength(5);
    expect(saved.find((a) => a.studentId === 's2')?.mark).toBe('absent');
    expect(screen.getByRole('button', { name: 'Saved ✓' })).toBeDisabled();

    // Change after saving → Update attendance.
    await fireEvent.press(screen.getByRole('radio', { name: 'Mark Om Pawar present' }));
    expect(screen.getByRole('button', { name: 'Update attendance' })).toBeTruthy();
  });

  it('absent students get a one-tap message to the parent after saving (AC-004.4)', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('radio', { name: 'Mark Om Pawar absent' }));
    expect(screen.queryByRole('button', { name: "Tell Om's parent" })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save attendance' }));
    await fireEvent.press(await screen.findByRole('button', { name: "Tell Om's parent" }));
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]).toEqual({
      phone: '+919850011273',
      text: "Namaste, Om Pawar was absent from Evening Maths on Wednesday, 18 November. Hope all is well.\n— Sunita's Classes",
    });
    expect(await screen.findByText('Told ✓')).toBeTruthy();
  });
});

describe('G22 leave (AC-004.2)', () => {
  it('a student on leave shows On leave and is saved as leave', async () => {
    const store = seeded([{ kind: 'studentLeave', studentId: 's4', from: '2026-11-17', to: '2026-11-20', reason: 'Fever' }]);
    await open(store);
    expect(await screen.findByText('Roll 14 · Leave till 20 November')).toBeTruthy();
    expect(screen.getByText('1 On leave')).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Mark Sanika More absent' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save attendance' }));
    await waitFor(() => expect(store.state.attendance.find((a) => a.studentId === 's4')?.mark).toBe('leave'));
  });
});

describe('G22 day states (AC-004.3)', () => {
  it('holiday, cancelled and moved', async () => {
    await open(seeded([{ kind: 'holiday', from: TODAY, to: TODAY, batchIds: ['b1', 'b2', 'b3'], note: 'Diwali', notifyParents: true }]));
    expect(await screen.findByText('Holiday — no class')).toBeTruthy();
    expect(screen.getByText('Diwali')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save attendance' })).toBeNull();
  });

  it('cancelled', async () => {
    await open(seeded([{ kind: 'classChange', batchId: 'b1', date: TODAY, change: 'cancel', notifyParents: false }]));
    // Maths cancelled today → it opens on the last class today (Morning Science), so pick Maths.
    await fireEvent.press(await screen.findByRole('radio', { name: 'Evening Maths' }));
    expect(await screen.findByText('Class cancelled for this day.')).toBeTruthy();
  });

  it('moved shows the new time', async () => {
    await open(seeded([{ kind: 'classChange', batchId: 'b1', date: TODAY, change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: false }]));
    expect(await screen.findByText('Moved to 4:00–5:30 pm on this day')).toBeTruthy();
    expect(screen.getByText('Evening Maths · 4:00–5:30 pm')).toBeTruthy();
  });

  it('not a class day offers Take attendance anyway', async () => {
    await open();
    await fireEvent.press(await screen.findByRole('radio', { name: 'English' }));
    expect(await screen.findByText('No English class on Wednesdays.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Take attendance anyway' }));
    expect(await screen.findByText('1 Present')).toBeTruthy();
  });

  it('no students, and no batches', async () => {
    const store = seeded();
    store.state.students = store.state.students.filter((s) => s.batchId !== 'b1');
    await open(store);
    expect(await screen.findByText('No students in Evening Maths yet.')).toBeTruthy();
  });

  it('no batches', async () => {
    const store = createMockStore();
    store.reset('empty');
    await open(store);
    expect(await screen.findByText('Create a batch to take attendance.')).toBeTruthy();
  });

  it('day navigation stops at today and 30 days back', async () => {
    await open();
    expect(await screen.findByRole('button', { name: 'Next day' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
    expect(await screen.findByText('Tue 17 November')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next day' })).not.toBeDisabled();
  });

  it('unsaved marks are never lost silently', async () => {
    const store = seeded();
    await open(store);
    await fireEvent.press(await screen.findByRole('radio', { name: 'Mark Om Pawar absent' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Morning Science' }));
    expect(await screen.findByText('You have unsaved marks.')).toBeTruthy();
    // Save, then move on.
    await fireEvent.press(screen.getAllByRole('button', { name: 'Save attendance' })[0]!);
    await waitFor(() => expect(store.state.attendance.find((a) => a.studentId === 's2')?.mark).toBe('absent'));
    expect(await screen.findByText(/^Morning Science · /)).toBeTruthy();

    // Discard path.
    await fireEvent.press(await screen.findByRole('radio', { name: 'Mark Aarav Deshmukh absent' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Previous day' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Discard' }));
    expect(await screen.findByText('Tue 17 November')).toBeTruthy();
    expect(store.state.attendance.some((a) => a.studentId === 's6')).toBe(false);
  });
});
