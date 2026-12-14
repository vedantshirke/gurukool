import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW)); // Wed 18 Nov 2026, 10:00 IST
afterEach(() => clock.reset());

const openPaywall = async (store = seededStore(), params: Record<string, string> = {}) => {
  const r = await renderApp({ store, initialUrl: '/(tabs)/profile' });
  await screen.findByText('Sunita Kulkarni');
  router.push({ pathname: '/paywall', params });
  await screen.findByText('Get paid on time, without lifting a finger');
  return { ...r, store };
};

describe('G33 Paywall (AC-006.2)', () => {
  it('shows the benefits and both plans; buys yearly; G36 shows the real schedule; Done goes back', async () => {
    const { store, getPathname } = await openPaywall(seededStore(), { name: 'Ishaan Joshi' });
    expect(screen.getByLabelText('Unlimited students. The free plan stops at 15')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Monthly, ₹149, per month', checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Yearly, ₹1,199, ₹100 a month, 2 months free' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start Pro · ₹1,199/year' }));

    expect(await screen.findByText("You're on Pro")).toBeTruthy();
    expect(store.state.tutor).toMatchObject({ plan: 'pro', planPeriod: 'yearly', planRenewsAt: '2027-11-18T04:30:00.000Z' });
    expect(screen.getByText('Thank you, Sunita. Here\'s what changed just now.')).toBeTruthy();
    expect(await screen.findByLabelText('Automatic reminders are on. Due day, 5 days after, at 10:00 am')).toBeTruthy();
    expect(screen.getByLabelText('Unlimited students. Add Ishaan and anyone else')).toBeTruthy();
    expect(screen.getByLabelText("Receipts show Sunita's Classes only. Starting with the next receipt")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(getPathname()).toBe('/profile'));
    // The profile line follows the plan at once.
    expect(await screen.findByText('Pro · renews 18 November 2027')).toBeTruthy();
  });

  it('a cancelled Play sheet stays on the paywall; a failure says nothing was charged', async () => {
    const store = seededStore();
    store.state.billing.next = 'cancel';
    await openPaywall(store);
    await fireEvent.press(screen.getByRole('button', { name: 'Start Pro · ₹149/month' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start Pro · ₹149/month' })).not.toBeDisabled());
    expect(screen.queryByText("You're on Pro")).toBeNull();
    store.state.billing.next = 'fail';
    await fireEvent.press(screen.getByRole('button', { name: 'Start Pro · ₹149/month' }));
    expect(await screen.findByText("The purchase didn't go through. You haven't been charged.")).toBeTruthy();
    expect(store.state.tutor?.plan).toBe('free');
  });

  it('restore: nothing found, then found', async () => {
    const store = seededStore();
    await openPaywall(store);
    await fireEvent.press(screen.getByRole('button', { name: 'Restore purchase' }));
    expect(await screen.findByText('No Pro purchase found on this Google account.')).toBeTruthy();
    store.state.billing.owned = 'monthly';
    await fireEvent.press(screen.getByRole('button', { name: 'Restore purchase' }));
    expect(await screen.findByText("You're on Pro")).toBeTruthy();
  });

  it('already Pro → the plan page', async () => {
    const store = seededStore();
    store.state.tutor = { ...store.state.tutor!, plan: 'pro', planPeriod: 'monthly', planRenewsAt: '2026-12-18T04:30:00.000Z' };
    const { getPathname } = await renderApp({ store, initialUrl: '/paywall' });
    await waitFor(() => expect(getPathname()).toBe('/manage-plan'));
  });
});
