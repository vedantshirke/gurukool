import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

describe('G12 Receipt (AC-002.6)', () => {
  it('shows the receipt and shares or resends it', async () => {
    const store = seededStore();
    const p = store.state.payments[0]!; // Om's November fee, UPI, seeded as paid
    const shared = jest.spyOn(share, 'shareText').mockResolvedValue(true);
    const sent = jest.spyOn(share, 'openWhatsApp').mockResolvedValue();
    await renderApp({ store, initialUrl: `/receipt/${p.id}` });
    expect(await screen.findByText(`Receipt No. ${p.receiptNo}`)).toBeTruthy();
    for (const text of ["Sunita's Classes", 'Om Pawar', 'Evening Maths', 'November 2026', '18 November', 'UPI', '₹1,000', 'Made with Gurukool · anveshlabs.com']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByText('Paid')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Share' }));
    expect(shared.mock.calls[0]![0]).toContain('Received ₹1,000 for Om Pawar, November.');
    await fireEvent.press(screen.getByRole('button', { name: 'Resend on WhatsApp' }));
    await waitFor(() => expect(sent).toHaveBeenCalledWith('+919850011273', expect.stringContaining(`/r/${p.receiptToken}`)));
  });

  it('a part payment shows what is still due; a missing one says so', async () => {
    const store = seededStore();
    const due = [...store.state.dues.values()].find((d) => d.period === '2026-11' && d.studentId === 's3')!;
    store.state.dues.set(due.id, { ...due, status: 'partial', amountPaid: 500_00 });
    store.state.payments.push({ id: 'p_part', dueId: due.id, amount: 500_00, method: 'cash', receivedOn: '2026-11-10', receiptNo: 'GK-2026-2000' });
    await renderApp({ store, initialUrl: '/receipt/p_part' });
    expect(await screen.findByText('Part paid')).toBeTruthy();
    expect(screen.getByText('Still due')).toBeTruthy();
    expect(screen.getByText('₹700')).toBeTruthy();
  });
});

it('shows the receipt address from G28 (AC-005.3)', async () => {
  const store = seededStore();
  store.state.tutor = { ...store.state.tutor!, receiptAddress: 'Shivaji Nagar, Baramati' };
  await renderApp({ store, initialUrl: `/receipt/${store.state.payments[0]!.id}` });
  expect(await screen.findByText('Shivaji Nagar, Baramati')).toBeTruthy();
});

it('unknown receipt', async () => {
  await renderApp({ store: seededStore(), initialUrl: '/receipt/nope' });
  expect(await screen.findByText("This receipt doesn't exist any more.")).toBeTruthy();
});
