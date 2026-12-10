import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

let opened: { phone: string; text: string }[];
beforeEach(() => {
  clock.setNow(DESIGN_NOW);
  opened = [];
  jest.spyOn(share, 'openWhatsApp').mockImplementation(async (phone, text) => void opened.push({ phone, text }));
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

describe('G19 Student (AC-003.6, .7)', () => {
  it('overdue: parent, this month, earlier unpaid, history; Remind sends one combined message', async () => {
    const store = seededStore();
    const { getPathname } = await renderApp({ store, initialUrl: '/student/s3' });
    expect(await screen.findByText('Tanvi Shinde')).toBeTruthy();
    expect(screen.getByText('Mrs. Deepa Shinde')).toBeTruthy();
    expect(screen.getByText('+91 90110 48291')).toBeTruthy();
    expect(screen.getByText('Due on 5 November · 13 days late')).toBeTruthy();
    expect(screen.getByLabelText('October, ₹1,200, Overdue')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Remind' }));
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]!.text).toContain('₹2,400 for October and November');
    expect(store.state.reminderLogs).toHaveLength(2);
    expect(await screen.findByText('Due on 5 November · 13 days late · 1 reminder sent')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Record payment' }));
    await waitFor(() => expect(getPathname()).toMatch(/^\/record-payment\//));
    // Oldest open due first: October.
    expect(await screen.findByText(/October fee · ₹1,200 due/)).toBeTruthy();
  });

  it('paid this month shows the receipt; claimed shows Check payment', async () => {
    const store = seededStore();
    const { getPathname } = await renderApp({ store, initialUrl: '/student/s2' });
    expect(await screen.findByText(/^Paid on 18 November/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'View receipt' }));
    await waitFor(() => expect(getPathname()).toMatch(/^\/receipt\//));
    router.push('/student/s1');
    await fireEvent.press(await screen.findByRole('button', { name: 'Check payment' }));
    await waitFor(() => expect(getPathname()).toMatch(/^\/confirm-payment\//));
  });

  it('mark as left stops new dues; rejoin restores', async () => {
    const store = seededStore();
    await renderApp({ store, initialUrl: '/student/s5' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Mark as left' }));
    expect(screen.getByText("Stop Arjun's monthly fees? Earlier unpaid fees stay.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, mark as left' }));
    expect(await screen.findByText('Arjun marked as left.')).toBeTruthy();
    expect(store.state.students.find((s) => s.id === 's5')?.active).toBe(false);
    expect(screen.getByText(/Left the class/)).toBeTruthy();
    // Unpaid November stays; December gets nothing.
    expect([...store.state.dues.values()].some((d) => d.studentId === 's5' && d.period === '2026-11' && d.status === 'due')).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Rejoin' }));
    await waitFor(() => expect(store.state.students.find((s) => s.id === 's5')?.active).toBe(true));
  });

  it('unknown student', async () => {
    await renderApp({ store: seededStore(), initialUrl: '/student/nope' });
    expect(await screen.findByText('This no longer exists.')).toBeTruthy();
  });
});
