import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

describe('G20 / G21 batches (AC-003.8)', () => {
  it('lists batches with schedule, count, fee and % paid', async () => {
    await renderApp({ store: seededStore(), initialUrl: '/batches' });
    // Evening Maths: 5 students; Om's ₹1,000 of ₹5,600 paid this month → 18%.
    expect(await screen.findByLabelText('Evening Maths, Mon–Fri · 5:00–6:30 pm, 5 students · ₹1,200/month, 18% paid')).toBeTruthy();
    expect(screen.getByLabelText(/^Morning Science, Mon, Wed, Fri · 7:00–8:30 am, 1 student · ₹1,500\/month, 0% paid$/)).toBeTruthy();
  });

  it('creates a batch with a subject', async () => {
    const store = seededStore();
    const { getPathname } = await renderApp({ store, initialUrl: '/batches' });
    await fireEvent.press(await screen.findByRole('button', { name: 'New batch' }));
    await fireEvent.changeText(await screen.findByLabelText('Batch name'), 'Class 10 Board Prep');
    await fireEvent.changeText(screen.getByLabelText('Subject (optional)'), 'Maths and Science');
    await fireEvent.changeText(screen.getByLabelText('Monthly fee'), '1,800');
    await fireEvent.press(screen.getByRole('button', { name: 'Create batch' }));
    await waitFor(() => expect(getPathname()).toBe('/batches'));
    expect(await screen.findByText('Batch created.')).toBeTruthy();
    expect(store.state.batches.at(-1)).toMatchObject({ name: 'Class 10 Board Prep', subject: 'Maths and Science', monthlyFee: 1800_00, dueDay: 5 });
    expect(await screen.findByText('Class 10 Board Prep')).toBeTruthy();
  });

  it('edits a batch without changing its students', async () => {
    const store = seededStore();
    const fees = store.state.students.map((s) => s.monthlyFee);
    await renderApp({ store, initialUrl: '/batches' });
    await fireEvent.press(await screen.findByRole('button', { name: /^English,/ }));
    expect(await screen.findByDisplayValue('English')).toBeTruthy();
    expect(screen.getByText(/Existing students keep their own fee/)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Monthly fee'), '800');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Batch saved.')).toBeTruthy();
    expect(store.state.batches.find((b) => b.id === 'b3')?.monthlyFee).toBe(800_00);
    expect(store.state.students.map((s) => s.monthlyFee)).toEqual(fees);
    router.push('/batches/nope');
    expect(await screen.findByText('This no longer exists.')).toBeTruthy();
  });
});
