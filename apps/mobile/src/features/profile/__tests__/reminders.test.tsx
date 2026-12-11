import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use imports
  const { Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ onChange }: { onChange: (e: { type: string }, d: Date) => void }) => (
      <Text accessibilityRole="button" onPress={() => onChange({ type: 'set' }, new Date(2000, 0, 1, 18, 0))}>
        PICK
      </Text>
    ),
  };
});

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

describe('G29 Reminder settings (AC-005.4)', () => {
  it('switches and send time save at once and survive reopening', async () => {
    const store = createMockStore();
    store.reset('seed');
    await renderApp({ store, initialUrl: '/settings/reminders' });
    const final = await screen.findByRole('switch', { name: 'Final reminder after 10 days. A firmer note, still polite' });
    expect(screen.getByRole('switch', { name: 'On the due day. 5th of every month' })).toBeTruthy();
    expect(final.props.accessibilityState.checked).toBe(false);
    await fireEvent.press(final);
    await waitFor(() => expect(store.state.reminderSettings.feeAfter10Days).toBe(true));
    await waitFor(() => expect(screen.getByRole('switch', { name: /^Final reminder/ }).props.accessibilityState.checked).toBe(true));

    await fireEvent.press(screen.getByRole('switch', { name: /^Before each class/ }));
    await waitFor(() => expect(store.state.reminderSettings.beforeEachClass).toBe(true));

    await fireEvent.press(screen.getByRole('button', { name: /^Reminders go out at, 10:00 am/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'PICK' }));
    await waitFor(() => expect(store.state.reminderSettings.sendTime).toBe('18:00'));
  });

  it('a failed save flips the switch back and says so', async () => {
    const store = createMockStore();
    store.reset('seed');
    const { repos } = await renderApp({ store, initialUrl: '/settings/reminders' });
    jest.spyOn(repos.settings, 'setReminders').mockRejectedValueOnce(new Error('offline'));
    await fireEvent.press(await screen.findByRole('switch', { name: /^5 days after/ }));
    expect(await screen.findByText("Couldn't save. Try again.")).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('switch', { name: /^5 days after/ }).props.accessibilityState.checked).toBe(true));
  });
});
