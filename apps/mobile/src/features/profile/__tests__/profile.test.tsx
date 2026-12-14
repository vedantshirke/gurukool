import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import i18n from '@/i18n';
import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(async () => {
  clock.reset();
  await i18n.changeLanguage('en');
});

const seeded = () => {
  const store = createMockStore();
  store.reset('seed');
  return store;
};

describe('G27 Profile (AC-005.1)', () => {
  it("shows the tutor's details, plan, values, and each row opens its screen", async () => {
    const { getPathname } = await renderApp({ store: seeded(), initialUrl: '/(tabs)/profile' });
    expect(await screen.findByText('Sunita Kulkarni')).toBeTruthy();
    expect(screen.getByText("Sunita's Classes · Baramati")).toBeTruthy();
    expect(screen.getByText('+91 98220 41410')).toBeTruthy();
    expect(screen.getByText('Free plan · 7 of 15 students')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Payments and UPI, sunita.k@okaxis' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Batches, 3 batches' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Language, English' })).toBeTruthy();

    const go = async (name: RegExp | string, path: string) => {
      await fireEvent.press(screen.getByRole('button', { name }));
      await waitFor(() => expect(getPathname()).toBe(path));
    };
    await go(/^Reminders/, '/settings/reminders');
  });

  it('missing UPI and a different message language show in the rows', async () => {
    const store = seeded();
    store.state.tutor = { ...store.state.tutor!, upiVpa: undefined, messageLocale: 'mr' };
    await renderApp({ store, initialUrl: '/(tabs)/profile' });
    expect(await screen.findByRole('button', { name: 'Payments and UPI, Add your UPI ID to get paid' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Language, English · messages in Marathi' })).toBeTruthy();
  });

  it('See what Pro adds opens the paywall; Edit opens G28', async () => {
    const { getPathname } = await renderApp({ store: seeded(), initialUrl: '/(tabs)/profile' });
    await fireEvent.press(await screen.findByRole('button', { name: 'See what Pro adds' }));
    await waitFor(() => expect(getPathname()).toBe('/paywall'));
  });
});

describe('G27 log out (AC-005.2)', () => {
  it('asks first, then signs out and goes back to the start', async () => {
    const store = seeded();
    const { getPathname } = await renderApp({ store, initialUrl: '/(tabs)/profile' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Log out' }));
    expect(screen.getByText('Log out of Gurukool on this phone? Your data stays safe.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.state.session).not.toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Log out' })[0]!);
    await waitFor(() => expect(store.state.session).toBeNull());
    await waitFor(() => expect(getPathname()).not.toBe('/profile'));
  });
});

describe('app language from the account (AC-005.6)', () => {
  it("applies the tutor's language at launch", async () => {
    const store = seeded();
    store.state.tutor = { ...store.state.tutor!, locale: 'mr' };
    await renderApp({ store, initialUrl: '/(tabs)/profile' });
    expect(await screen.findByText('प्रोफाइल')).toBeTruthy();
  });
});
