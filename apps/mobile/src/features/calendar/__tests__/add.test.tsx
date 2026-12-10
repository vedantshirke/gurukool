import type { CalendarEvent } from '@gurukool/shared';
import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

let shared: string[];
beforeEach(() => {
  clock.setNow(DESIGN_NOW); // Wed 18 Nov 2026
  shared = [];
  jest.spyOn(share, 'shareText').mockImplementation(async (m) => {
    shared.push(m);
    return true;
  });
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

const seeded = () => {
  const store = createMockStore();
  store.reset('seed');
  return store;
};
const openSheet = async (params: Record<string, string>, store = seeded()) => {
  const r = await renderApp({ store, initialUrl: '/(tabs)/calendar' });
  await screen.findByText('Calendar');
  router.push({ pathname: '/calendar/new', params });
  await screen.findByText('Add to calendar');
  return { ...r, store };
};

describe('G24 My leave (AC-004.6)', () => {
  it('previews the message for all batches, shows the parent count, saves and shares', async () => {
    const { store, getPathname } = await openSheet({ date: '2026-11-21' });
    expect(screen.getByRole('tab', { name: 'My leave', selected: true })).toBeTruthy();
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(3);
    const text = "Namaste! No tuition on Saturday, 21 November (all batches).\nClasses continue as usual from Sunday, 22 November.\n— Sunita's Classes";
    expect(screen.getByLabelText(text)).toBeTruthy();
    expect(screen.getByText('Pick your class group or broadcast list. 7 parents are in these batches.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Note (optional)'), 'Wedding');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and share on WhatsApp' }));
    expect(await screen.findByText('Holiday added')).toBeTruthy();
    await waitFor(() => expect(getPathname()).toBe('/calendar'));
    expect(store.state.events).toEqual([{ id: expect.any(String), kind: 'holiday', from: '2026-11-21', to: '2026-11-21', batchIds: ['b1', 'b2', 'b3'], note: 'Wedding', notifyParents: true }]);
    expect(shared).toEqual([text]);
  });

  it('some batches: names them, counts their parents; saves without sharing', async () => {
    const { store } = await openSheet({ date: '2026-11-20' });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Morning Science' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'English' }));
    expect(screen.getByLabelText("Namaste! No tuition on Friday, 20 November (Evening Maths).\nClasses continue as usual from Monday, 23 November.\n— Sunita's Classes")).toBeTruthy();
    expect(screen.getByText('Pick your class group or broadcast list. 5 parents are in these batches.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    await waitFor(() => expect(store.state.events).toHaveLength(1));
    expect(store.state.events[0]).toMatchObject({ batchIds: ['b1'], notifyParents: false });
    expect(shared).toEqual([]);
  });

  it('needs a batch; warns about an overlapping holiday', async () => {
    const store = seeded();
    store.state.events.push({ id: 'h', kind: 'holiday', from: '2026-11-21', to: '2026-11-21', batchIds: ['b3'], notifyParents: false } as CalendarEvent);
    await openSheet({ date: '2026-11-21' }, store);
    expect(await screen.findByText('You already have a holiday on 21 November.')).toBeTruthy();
    for (const name of ['Evening Maths', 'Morning Science', 'English']) await fireEvent.press(screen.getByRole('checkbox', { name }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    expect(screen.getByText('Pick at least one batch.')).toBeTruthy();
    expect(store.state.events).toHaveLength(1);
  });

  it('Class change opens G26', async () => {
    const { getPathname } = await openSheet({ date: '2026-11-20' });
    await fireEvent.press(screen.getByRole('tab', { name: 'Class change' }));
    await waitFor(() => expect(getPathname()).toBe('/class-change'));
    expect(await screen.findByText('Change a class')).toBeTruthy();
  });
});

describe('G25 Student leave (AC-004.7)', () => {
  it('search, pick, save', async () => {
    const { store } = await openSheet({ date: '2026-11-23' });
    await fireEvent.press(screen.getByRole('tab', { name: 'Student leave' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save leave' }));
    expect(screen.getByText('Pick a student.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Search by name'), 'aar');
    await fireEvent.press(screen.getByRole('button', { name: 'Aarav Deshmukh, Morning Science' }));
    expect(screen.getByText('Aarav Deshmukh · Morning Science')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Reason (optional)'), 'Family function');
    await fireEvent.press(screen.getByRole('button', { name: 'Save leave' }));
    expect(await screen.findByText('Leave added for Aarav')).toBeTruthy();
    expect(store.state.events).toEqual([{ id: expect.any(String), kind: 'studentLeave', studentId: 's6', from: '2026-11-23', to: '2026-11-23', reason: 'Family function' }]);
  });

  it('from G19: the student is locked and there are no tabs', async () => {
    await openSheet({ studentId: 's3' });
    expect(screen.getByText('Tanvi Shinde · Evening Maths')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  });
});
