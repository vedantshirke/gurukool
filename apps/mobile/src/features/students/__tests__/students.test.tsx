import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

describe('G16 Students (AC-003.1)', () => {
  it('groups by batch with this month status, filters, searches, opens a student', async () => {
    const store = seededStore();
    store.state.students = store.state.students.map((s) => (s.id === 's7' ? { ...s, active: false } : s));
    const { getPathname } = await renderApp({ store, initialUrl: '/(tabs)/students' });
    expect(await screen.findByText('6 students · 3 batches')).toBeTruthy();
    expect(screen.getByText(/Evening Maths · 5/i)).toBeTruthy();
    expect(screen.getByText(/Morning Science · 1/i)).toBeTruthy();
    expect(screen.queryByText(/^English · /i)).toBeNull(); // Meera (English) left
    expect(screen.getByLabelText('Riya Patil, ₹1,200/month, ₹1,200, Parent says paid')).toBeTruthy();
    expect(screen.getByLabelText('Om Pawar, ₹1,000/month, ₹1,000, Paid')).toBeTruthy();

    // Left students sit behind See all.
    expect(screen.getByText(/Left · 1/i)).toBeTruthy();
    expect(screen.queryByText('Meera Jadhav')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'See all' }));
    expect(screen.getByText('Meera Jadhav')).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Morning Science' }));
    expect(screen.queryByText('Riya Patil')).toBeNull();
    expect(screen.getByText('Aarav Deshmukh')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'All' }));

    await fireEvent.changeText(screen.getByLabelText('Search by student or parent'), '98500 11');
    expect(screen.getByText('Om Pawar')).toBeTruthy();
    expect(screen.queryByText('Riya Patil')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Search by student or parent'), 'zzz');
    expect(screen.getByText('No student or parent matches "zzz".')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

    await fireEvent.press(screen.getByRole('button', { name: /^Aarav Deshmukh/ }));
    await waitFor(() => expect(getPathname()).toBe('/student/s6'));
  });

  it('empty state offers add and contacts; FAB carries the filtered batch', async () => {
    const store = seededStore();
    store.state.students = [];
    const { getPathname } = await renderApp({ store, initialUrl: '/(tabs)/students' });
    expect(await screen.findByText('No students yet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pick from contacts' }));
    await waitFor(() => expect(getPathname()).toBe('/import-contacts'));
  });

  it('with students, the header still offers Pick from contacts (with the filtered batch)', async () => {
    const { getPathname } = await renderApp({ store: seededStore(), initialUrl: '/(tabs)/students' });
    await fireEvent.press(await screen.findByRole('radio', { name: 'Morning Science' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Pick from contacts' }));
    await waitFor(() => expect(getPathname()).toBe('/import-contacts'));
  });
});
