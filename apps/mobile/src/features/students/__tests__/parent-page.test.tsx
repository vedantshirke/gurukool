/** Spec 102: what the tutor sees after a parent stops messages or asks for deletion on the pay page. */
import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { simulateDeletionRequest, simulateParentMessages } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

const AT = '2026-11-17T20:00:00+05:30';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

describe('a parent who stopped messages (AC-102.7)', () => {
  it('is never offered a send on G10 or G19, and both say why', async () => {
    const opened = jest.spyOn(share, 'openWhatsApp').mockResolvedValue();
    const store = seededStore();
    simulateParentMessages(store, 's1', false, AT); // Riya's parent, who owes October
    await renderApp({ store, initialUrl: '/reminders' });
    expect(await screen.findByText(/6 parents haven't paid/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Send to Riya's parent/ })).toBeNull();
    expect(screen.getByText('Not in this list — stopped Gurukool messages: Mrs. Patil.')).toBeTruthy();

    router.push('/student/s1');
    expect(await screen.findByText(/Mrs. Patil stopped Gurukool messages on 17 November/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remind' })).toBeNull();
    expect(opened).not.toHaveBeenCalled();
  });

  it('turning messages back on puts them back in the queue; G14 shows both', async () => {
    const store = seededStore();
    simulateParentMessages(store, 's1', false, AT);
    simulateParentMessages(store, 's1', true, AT);
    await renderApp({ store, initialUrl: '/reminders' });
    expect(await screen.findByText(/7 parents haven't paid/)).toBeTruthy();
    router.push('/notifications');
    expect(await screen.findByText('Mrs. Patil stopped messages')).toBeTruthy();
    expect(screen.getByText('Mrs. Patil turned messages back on')).toBeTruthy();
  });
});

describe('a parent who asked for deletion (AC-102.8)', () => {
  it('G14 → G19 shows the request; Delete student removes the student with their fees', async () => {
    const store = seededStore();
    simulateDeletionRequest(store, 's2', AT); // Om, who has a paid November fee and receipt
    const omDues = [...store.state.dues.values()].filter((d) => d.studentId === 's2').map((d) => d.id);
    expect(store.state.payments.some((p) => omDues.includes(p.dueId))).toBe(true);
    const { getPathname } = await renderApp({ store, initialUrl: '/notifications' });

    await fireEvent.press(await screen.findByRole('button', { name: /Mrs. Anita Pawar asked to delete their data/ }));
    expect(await screen.findByText(/Mrs. Anita Pawar asked on 17 November to delete Om's data/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete student' }));
    expect(screen.getByText(/Delete Om Pawar with all their fees, payments and receipts\?/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => expect(getPathname()).toBe('/students'));
    expect(store.state.students.some((s) => s.id === 's2')).toBe(false);
    expect([...store.state.dues.values()].some((d) => d.studentId === 's2')).toBe(false);
    expect(store.state.payments.some((p) => omDues.includes(p.dueId))).toBe(false);
    expect(store.state.notifications.some((n) => n.studentId === 's2' || (n.dueId && omDues.includes(n.dueId)))).toBe(false);
  });
});
