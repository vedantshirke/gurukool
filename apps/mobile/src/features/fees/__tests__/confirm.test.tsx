import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

const claimed = (store: ReturnType<typeof seededStore>) => [...store.state.dues.values()].find((d) => d.status === 'claimed')!;

describe('G09 Confirm payment (AC-002.3)', () => {
  it('Yes marks it paid with the UPI last 4, notifies, and offers the receipt', async () => {
    const store = seededStore();
    const due = claimed(store);
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    router.push({ pathname: '/confirm-payment/[dueId]', params: { dueId: due.id } });
    expect(await screen.findByText("Riya's parent says they've paid")).toBeTruthy();
    expect(screen.getByText('₹1,200 · November fee')).toBeTruthy();
    expect(screen.getByText('UPI reference ending 4821')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, I received it' }));
    expect(await screen.findByText('Payment confirmed. Receipt ready.')).toBeTruthy();
    await waitFor(() => expect(getPathname()).toBe('/home'));
    expect(store.state.dues.get(due.id)?.status).toBe('paid');
    const payment = store.state.payments.find((p) => p.dueId === due.id)!;
    expect(payment).toMatchObject({ method: 'upi', utrLast4: '4821', amount: 1200_00 });
    expect(store.state.notifications.some((n) => n.kind === 'payment' && n.paymentId === payment.id)).toBe(true);
    // Home now lists Riya under Paid.
    expect(await screen.findByText(/Paid · 2/i)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'View receipt' }));
    await waitFor(() => expect(getPathname()).toBe(`/receipt/${payment.id}`));
  });

  it('Not received yet returns it to due, silently', async () => {
    const store = seededStore();
    const due = claimed(store);
    await renderApp({ store, initialUrl: `/confirm-payment/${due.id}` });
    await fireEvent.press(await screen.findByRole('button', { name: 'Not received yet' }));
    expect(await screen.findByText(/it stays due/)).toBeTruthy();
    expect(store.state.dues.get(due.id)).toMatchObject({ status: 'due', claimedAt: undefined });
    expect(store.state.payments.some((p) => p.dueId === due.id)).toBe(false);
  });

  it('a claim handled elsewhere shows "already handled"', async () => {
    const store = seededStore();
    const due = claimed(store);
    store.state.dues.set(due.id, { ...due, status: 'paid', amountPaid: due.amount });
    await renderApp({ store, initialUrl: `/confirm-payment/${due.id}` });
    expect(await screen.findByText('This payment was already handled.')).toBeTruthy();
  });
});
