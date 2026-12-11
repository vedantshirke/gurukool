import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

const open = async () => {
  const store = createMockStore();
  store.reset('seed');
  const r = await renderApp({ store, initialUrl: '/(tabs)/profile' });
  await screen.findByText('Sunita Kulkarni');
  router.push('/settings/profile');
  await screen.findByText('Edit profile');
  return { ...r, store };
};

describe('G28 Edit profile (AC-005.3)', () => {
  it('saves the changes, validates, and keeps the phone read-only', async () => {
    const { store, getPathname } = await open();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(screen.getByDisplayValue('+91 98220 41410').props.editable).toBe(false);

    await fireEvent.changeText(screen.getByLabelText('Class name'), '');
    await fireEvent.changeText(screen.getByLabelText('UPI ID for fees'), 'sunita');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Please fill this in.')).toBeTruthy();
    expect(screen.getByText('Enter a UPI ID like name@bank')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Class name'), 'Sunita Tuition');
    await fireEvent.changeText(screen.getByLabelText('UPI ID for fees'), ' Sunita.K@okhdfcbank ');
    await fireEvent.changeText(screen.getByLabelText('Address on receipts (optional)'), 'Shivaji Nagar, Baramati');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Profile saved')).toBeTruthy();
    await waitFor(() => expect(getPathname()).toBe('/profile'));
    expect(store.state.tutor).toMatchObject({ className: 'Sunita Tuition', upiVpa: 'sunita.k@okhdfcbank', receiptAddress: 'Shivaji Nagar, Baramati' });
    // G27 shows the new values straight away.
    expect(await screen.findByText('Sunita Tuition · Baramati')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Payments and UPI, sunita.k@okhdfcbank' })).toBeTruthy();
  });

  it('an empty UPI ID is allowed (reminders then go without a pay link)', async () => {
    const { store } = await open();
    await fireEvent.changeText(screen.getByLabelText('UPI ID for fees'), '');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(store.state.tutor?.upiVpa).toBeUndefined());
  });
});
