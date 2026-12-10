import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

// The native pickers: a button that picks 4:00 pm (time) or Sat 21 Nov 2026 (date).
jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use imports
  const { Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ mode, onChange }: { mode: string; onChange: (e: { type: string }, d: Date) => void }) => (
      <Text accessibilityRole="button" onPress={() => onChange({ type: 'set' }, mode === 'time' ? new Date(2000, 0, 1, 16, 0) : new Date(2026, 10, 21, 12))}>
        PICK
      </Text>
    ),
  };
});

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

const open = async () => {
  const store = createMockStore();
  store.reset('seed');
  const r = await renderApp({ store, initialUrl: '/(tabs)/calendar' });
  await screen.findByText('Calendar');
  router.push('/class-change');
  await screen.findByText('Change a class');
  return { ...r, store };
};

describe('G26 Change a class (AC-004.8)', () => {
  it('new time for one class: lists the next classes, previews, saves and shares', async () => {
    const { store, getPathname } = await open();
    expect(screen.getByRole('radio', { name: 'Wed, 18 November · 5:00–6:30 pm', checked: true })).toBeTruthy();
    expect(screen.getAllByRole('radio', { name: /· 5:00–6:30 pm$/ })).toHaveLength(6);
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    expect(screen.getByText("That's the usual time — pick a new one.")).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Fri, 20 November · 5:00–6:30 pm' }));
    await fireEvent.press(screen.getByRole('button', { name: /^New start, 5:00 pm/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'PICK' }));
    const text = "Namaste! Friday's Evening Maths class (20 November) will be at 4:00–6:30 pm instead of 5:00 pm.\n— Sunita's Classes";
    expect(screen.getByLabelText(text)).toBeTruthy();
    expect(screen.queryByText("That's the usual time — pick a new one.")).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save and share on WhatsApp' }));
    expect(await screen.findByText('Class changed')).toBeTruthy();
    await waitFor(() => expect(getPathname()).toBe('/calendar'));
    expect(store.state.events).toEqual([
      { id: expect.any(String), kind: 'classChange', batchId: 'b1', date: '2026-11-20', change: 'newTime', startsAt: '16:00', endsAt: '18:30', notifyParents: true },
    ]);
    expect(shared).toEqual([text]);
  });

  it('cancel a class for another batch, without sharing', async () => {
    const { store } = await open();
    await fireEvent.press(screen.getByRole('radio', { name: 'Morning Science' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: /^New start/ })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Fri, 20 November · 7:00–8:30 am' }));
    expect(screen.getByLabelText("Namaste! Friday's Morning Science class (20 November) is cancelled. See you at the next class.\n— Sunita's Classes")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    expect(await screen.findByText('Class cancelled')).toBeTruthy();
    expect(store.state.events[0]).toEqual({ id: expect.any(String), kind: 'classChange', batchId: 'b2', date: '2026-11-20', change: 'cancel', notifyParents: false });
    expect(shared).toEqual([]);
  });

  it('extra class only on a day the batch does not meet', async () => {
    const { store } = await open();
    await fireEvent.press(screen.getByRole('tab', { name: 'Extra class' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    expect(screen.getByText('Evening Maths already meets on this day — use New time instead.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Date, 18 November/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'PICK' }));
    expect(screen.queryByText(/already meets/)).toBeNull();
    expect(screen.getByLabelText("Namaste! There's an extra Evening Maths class on Saturday, 21 November at 5:00–6:30 pm.\n— Sunita's Classes")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save without telling parents' }));
    expect(await screen.findByText('Extra class added')).toBeTruthy();
    expect(store.state.events[0]).toMatchObject({ change: 'extra', date: '2026-11-21', startsAt: '17:00', endsAt: '18:30' });
  });
});
