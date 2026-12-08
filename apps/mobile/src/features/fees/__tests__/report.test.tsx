import { monthlyReport } from '@gurukool/shared';
import { screen } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

describe('G13 Monthly report (AC-002.7)', () => {
  it('shows the numbers from monthlyReport()', async () => {
    const store = seededStore();
    const dues = [...store.state.dues.values()].filter((d) => d.period === '2026-11');
    const r = monthlyReport({ dues, payments: store.state.payments, students: store.state.students, batches: store.state.batches });
    expect(r).toMatchObject({ expected: 8300_00, collected: 1000_00, pending: 7300_00, pendingCount: 6 });
    await renderApp({ store, initialUrl: '/report' });
    expect(await screen.findByText('November report')).toBeTruthy();
    expect(await screen.findByLabelText('Collected: ₹1,000. 12% of ₹8,300')).toBeTruthy();
    expect(screen.getByLabelText('Pending: ₹7,300. 6 students')).toBeTruthy();
    expect(screen.getByLabelText('Paid on time: 0. by the due date')).toBeTruthy();
    expect(screen.getByLabelText('Avg. delay: 13 days. after the due date')).toBeTruthy();
    expect(screen.getByLabelText('Evening Maths: ₹1,000 / ₹5,600')).toBeTruthy();
    expect(screen.getByText('UPI')).toBeTruthy();
  });

  it('another month with no dues says so', async () => {
    await renderApp({ store: seededStore(), initialUrl: '/report?period=2026-05' });
    expect(await screen.findByText('No fees for May.')).toBeTruthy();
  });
});
