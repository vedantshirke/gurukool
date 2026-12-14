import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import type { MockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

const pro = (store: MockStore, period: 'monthly' | 'yearly' = 'monthly') => {
  store.state.tutor = { ...store.state.tutor!, plan: 'pro', planPeriod: period, planRenewsAt: '2026-12-18T04:30:00.000Z' };
  store.state.billing.owned = period;
  return store;
};
const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

describe('G37 Your plan (AC-006.7)', () => {
  it('shows the plan and stats; switches to yearly; opens Play', async () => {
    const store = pro(seededStore());
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderApp({ store, initialUrl: '/manage-plan' });
    expect(await screen.findByText('GURUKOOL PRO · MONTHLY')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();
    expect(screen.getByText('₹149 a month')).toBeTruthy();
    expect(screen.getByText('Renews on 18 December through Google Play')).toBeTruthy();
    expect(screen.getByLabelText('Students: 7, No limit')).toBeTruthy();

    await press('Switch to yearly, ₹1,199 a year · save ₹589');
    expect(screen.getByText("Switch to yearly? From 18 December you'll pay ₹1,199 a year.")).toBeTruthy();
    await press('Switch to yearly');
    expect(await screen.findByText("You'll move to yearly on 18 December")).toBeTruthy();
    expect(store.state.tutor?.planSwitchTo).toBe('yearly');
    expect(screen.getByText('Moves to yearly on 18 December')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Switch to yearly/ })).toBeNull();

    await press(/^Payment and invoices/);
    expect(open).toHaveBeenCalledWith('https://play.google.com/store/account/subscriptions?sku=pro_monthly&package=app.gurukool.com');
  });

  it('cancel asks first, keeps Pro until the end date, and Keep Pro resumes', async () => {
    const store = pro(seededStore(), 'yearly');
    await renderApp({ store, initialUrl: '/manage-plan' });
    expect(await screen.findByText('₹1,199 a year')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Switch to yearly/ })).toBeNull();
    await press('Cancel Pro, You keep Pro until 18 December');
    expect(screen.getByText(/If you cancel, nothing is deleted\./)).toBeTruthy();
    await press('Keep Pro');
    expect(store.state.tutor?.planCancelled).toBeUndefined();

    await press('Cancel Pro, You keep Pro until 18 December');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Cancel Pro' }).at(-1)!);
    expect(await screen.findByText('Pro will end on 18 December')).toBeTruthy();
    expect(store.state.tutor).toMatchObject({ plan: 'pro', planCancelled: true });
    expect(screen.getByText('Ends 18 December')).toBeTruthy();
    expect(screen.getByText("Pro ends on 18 December. You won't be charged again.")).toBeTruthy();

    await press('Keep Pro');
    expect(await screen.findByText('Pro will renew on 18 December')).toBeTruthy();
    expect(store.state.tutor?.planCancelled).toBeUndefined();
  });

  it('after the end date the tutor is free again; the plan page shows the paywall', async () => {
    const store = pro(seededStore());
    store.state.tutor = { ...store.state.tutor!, planCancelled: true, planRenewsAt: '2026-11-17T00:00:00.000Z' };
    const { getPathname } = await renderApp({ store, initialUrl: '/manage-plan' });
    await waitFor(() => expect(getPathname()).toBe('/paywall'));
  });
});
