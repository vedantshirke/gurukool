import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

// The native date picker: a button that picks 10 Nov 2026.
jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use imports
  const { Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ onChange }: { onChange: (e: { type: string }, d: Date) => void }) => (
      <Text accessibilityRole="button" onPress={() => onChange({ type: 'set' }, new Date(2026, 10, 10, 12))}>
        PICK 10 NOV
      </Text>
    ),
  };
});

let opened: string[];
beforeEach(() => {
  clock.setNow(DESIGN_NOW);
  opened = [];
  jest.spyOn(share, 'openWhatsApp').mockImplementation(async (_p, text) => void opened.push(text));
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

/** Tanvi's November due (₹1,200, overdue on 18 Nov). */
function setup() {
  const store = seededStore();
  const due = [...store.state.dues.values()].find((d) => d.period === '2026-11' && d.studentId === 's3')!;
  return { store, due };
}

describe('G11 Record a payment (AC-002.5)', () => {
  it('validates the amount', async () => {
    const { store, due } = setup();
    await renderApp({ store, initialUrl: `/record-payment/${due.id}` });
    const amount = await screen.findByLabelText('Amount received');
    expect(screen.getByDisplayValue('1,200')).toBeTruthy();
    await fireEvent.changeText(amount, '');
    await fireEvent.press(screen.getByRole('button', { name: 'Save payment' }));
    expect(screen.getByText('Enter the amount in rupees.')).toBeTruthy();
    await fireEvent.changeText(amount, '1,500');
    await fireEvent.press(screen.getByRole('button', { name: 'Save payment' }));
    expect(screen.getByText("That's more than the ₹1,200 due.")).toBeTruthy();
    expect(store.state.payments.filter((p) => p.dueId === due.id)).toHaveLength(0);
  });

  it('a part payment in cash on a picked date leaves the rest due, and sends the receipt', async () => {
    const { store, due } = setup();
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    router.push({ pathname: '/record-payment/[dueId]', params: { dueId: due.id } });
    expect(await screen.findByText('Record payment for Tanvi Shinde')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Amount received'), '500');
    await fireEvent.press(screen.getByRole('button', { name: /^Date, 18 November/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'PICK 10 NOV' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save payment' }));
    await waitFor(() => expect(getPathname()).toBe('/home'));
    expect(await screen.findByText('Payment saved.')).toBeTruthy();
    expect(store.state.dues.get(due.id)).toMatchObject({ status: 'partial', amountPaid: 500_00 });
    expect(store.state.payments.find((p) => p.dueId === due.id)).toMatchObject({ method: 'cash', amount: 500_00, receivedOn: '2026-11-10' });
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]).toMatch(/^Received ₹500 for Tanvi Shinde, November\. Thank you!\nReceipt: https:\/\/pay\.anveshlabs\.com\/r\//);
  });

  it('the full amount by UPI makes it paid; receipt toggle off sends nothing', async () => {
    const { store, due } = setup();
    await renderApp({ store, initialUrl: `/record-payment/${due.id}` });
    await fireEvent.press(await screen.findByRole('radio', { name: /UPI/ }));
    await fireEvent.press(screen.getByRole('switch', { name: /Send receipt on WhatsApp/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save payment' }));
    await waitFor(() => expect(store.state.dues.get(due.id)?.status).toBe('paid'));
    expect(store.state.payments.find((p) => p.dueId === due.id)?.method).toBe('upi');
    expect(opened).toHaveLength(0);
  });
});
