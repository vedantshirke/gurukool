import { QueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import { debugActions } from '@/debug/actions';
import i18n from '@/i18n';
import { createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { renderApp } from '@/test-utils/renderApp';

/** 18 Nov 2026, 10:00 IST — the designs' "today". */
export const DESIGN_NOW = '2026-11-18T04:30:00Z';

export function seededStore() {
  const store = createMockStore();
  debugActions.seedOverdue({ queryClient: new QueryClient(), store });
  return store;
}

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(async () => {
  clock.reset();
  await i18n.changeLanguage('en');
});

describe('G08 Home (AC-002.1)', () => {
  it('shows collected of expected and the four sections', async () => {
    const { getPathname } = await renderApp({ store: seededStore(), initialUrl: '/home' });
    expect(await screen.findByText('November fees')).toBeTruthy();
    expect(screen.getByText("Sunita's Classes")).toBeTruthy();
    // 7 students: ₹8,300 expected this month; Om's ₹1,000 is paid, Riya claimed.
    expect(screen.getByLabelText('Collected this month: ₹1,000 / ₹8,300')).toBeTruthy();
    expect(screen.getByText('of ₹8,300 · 6 parents yet to pay')).toBeTruthy();

    expect(screen.getByText(/Needs your OK · 1/i)).toBeTruthy();
    expect(screen.getByText(/Overdue · 12/i)).toBeTruthy(); // 7 from October + 5 from November (due 5 Nov)
    expect(screen.getByText(/Paid · 1/i)).toBeTruthy();
    expect(screen.queryByText(/Due on/)).toBeNull();

    // Overdue shows 3, most late first (October), then expands.
    const october = screen.getAllByText(/October fee/);
    expect(october).toHaveLength(3);
    await fireEvent.press(screen.getAllByRole('button', { name: 'See all' })[0]!);
    expect(screen.getAllByText(/October fee/)).toHaveLength(7);

    // WhatsApp button counts everyone who can be reminded today.
    await fireEvent.press(screen.getByRole('button', { name: 'Send reminders to 12 parents' }));
    await waitFor(() => expect(getPathname()).toBe('/reminders'));
  });

  it('rows open the right screen: claim → G09, paid → G12, pending → G11', async () => {
    const { getPathname } = await renderApp({ store: seededStore(), initialUrl: '/home' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Riya Patil.*Parent says paid/ }));
    await waitFor(() => expect(getPathname()).toMatch(/^\/confirm-payment\//));
    router.back();
    await fireEvent.press(await screen.findByRole('button', { name: /^Om Pawar.*Paid/ }));
    await waitFor(() => expect(getPathname()).toMatch(/^\/receipt\//));
    router.back();
    await fireEvent.press(within(await screen.findByLabelText(/Tanvi Shinde.*Overdue/)).getByText('Tanvi Shinde'));
    await waitFor(() => expect(getPathname()).toMatch(/^\/record-payment\//));
  });

  it('before the due date this month is "Due on 5 December", and no month dues yet shows the hint', async () => {
    clock.setNow('2026-12-02T04:30:00Z');
    await renderApp({ store: createMockStore(), initialUrl: '/home' });
    expect(await screen.findByText(/Due on 5 December · 7/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Send reminders/ })).toBeNull();
  });
});

describe('G15 first day (AC-002.2)', () => {
  it('shows the checklist and opens add student with the first batch', async () => {
    const store = createMockStore();
    store.reset('empty');
    store.state.batches = [{ id: 'b1', name: 'Evening Maths', days: ['mon'], startsAt: '17:00', endsAt: '18:00', monthlyFee: 1200_00, dueDay: 5, active: true }];
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    expect(await screen.findByText('Welcome, Sunita')).toBeTruthy();
    expect(screen.getByText("Let's get November's fees in")).toBeTruthy();
    expect(screen.getByLabelText('1. Create a batch ✓')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add students' }));
    await waitFor(() => expect(getPathname()).toBe('/student/new'));
  });
});
