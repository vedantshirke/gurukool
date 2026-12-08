import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

describe('G14 Notifications (AC-002.8)', () => {
  it('bell dot → list newest first by day → opening clears the dot → rows navigate', async () => {
    const store = seededStore(); // one claim notification (Riya), today
    store.state.notifications.push({ id: 'n_old', kind: 'claim', createdAt: '2026-11-17T14:00:00Z', dueId: store.state.notifications[0]!.dueId, readAt: '2026-11-17T15:00:00Z' });
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Notifications, 1 unread' }));
    await waitFor(() => expect(getPathname()).toBe('/notifications'));
    expect(await screen.findByText('Today')).toBeTruthy();
    expect(screen.getByText('Yesterday')).toBeTruthy();
    expect(screen.getAllByText("Riya's parent says they've paid ₹1,200")).toHaveLength(2);
    expect(store.state.notifications.some((n) => !n.readAt)).toBe(true);

    router.back();
    await waitFor(() => expect(store.state.notifications.every((n) => n.readAt)).toBe(true));
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeTruthy();

    router.push('/notifications');
    await fireEvent.press((await screen.findAllByRole('button', { name: /^Riya's parent says/ }))[0]!);
    await waitFor(() => expect(getPathname()).toMatch(/^\/confirm-payment\//));
  });

  it('empty feed', async () => {
    const store = seededStore();
    store.state.notifications = [];
    await renderApp({ store, initialUrl: '/notifications' });
    expect(await screen.findByText(/Nothing new/)).toBeTruthy();
  });
});
