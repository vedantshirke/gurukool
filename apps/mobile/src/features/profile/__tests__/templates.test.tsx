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

const openList = async (store = seededStore()) => {
  const r = await renderApp({ store, initialUrl: '/(tabs)/profile' });
  await screen.findByText('Sunita Kulkarni');
  router.push('/settings/templates');
  await screen.findByText(/^Words in {curly brackets}/);
  return { ...r, store };
};

describe('G30 Message templates (AC-005.5)', () => {
  it('lists the six messages with sample values, per language', async () => {
    await openList();
    for (const title of ['Fee due', 'Fee reminder', 'Final reminder', 'Receipt', 'Holiday', 'Absent']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${title}\\. `) })).toBeTruthy();
    }
    expect(screen.getByText(/A gentle reminder from Sunita's Classes: Aarav Deshmukh's tuition fee of ₹1,200 for November/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'मराठी' }));
    expect(screen.getAllByText(/Aarav Deshmukh/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/नोव्हेंबर/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/A gentle reminder from/)).toBeNull();
  });

  it('edits with a live check, saves an override used by real messages in that language only, and resets', async () => {
    const { store } = await openList();
    await fireEvent.press(screen.getByRole('button', { name: /^Fee reminder\. / }));
    const field = await screen.findByLabelText('Message');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await fireEvent.changeText(field, 'Hello {parent}, {student} owes {amount}.');
    expect(screen.getByText("{parent} isn't one of the words Gurukool fills in.")).toBeTruthy();
    expect(screen.getByText('Keep {link} so parents can pay.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await fireEvent.changeText(field, 'Hello, {student} owes {amount} for {month}.');
    await fireEvent.press(screen.getByRole('button', { name: 'Add {link}' }));
    expect(screen.getByDisplayValue('Hello, {student} owes {amount} for {month}. {link}')).toBeTruthy();
    expect(screen.getByLabelText('Hello, Aarav Deshmukh owes ₹1,200 for November. https://pay.anveshlabs.com/f/sample')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Template saved')).toBeTruthy();
    expect(store.state.tutor?.templates).toEqual({ en: { feeFollowUp: 'Hello, {student} owes {amount} for {month}. {link}' } });
    expect(await screen.findByRole('button', { name: /^Fee reminder, Edited\. / })).toBeTruthy();

    // A real reminder: Tanvi's parent (English) gets the new words; Riya's parent (Marathi) still gets the default.
    store.state.students = store.state.students.map((s) => (s.id === 's1' ? { ...s, parentLocale: 'mr' } : s));
    router.push('/reminders');
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Riya's parent/ }));
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]!.text).toContain('ऑक्टोबर');
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Om's parent/ }));
    await waitFor(() => expect(opened).toHaveLength(2));
    expect(opened[1]!.text).toMatch(/^Hello, Om Pawar owes ₹1,000 for October\. https:\/\/pay\.anveshlabs\.com\/f\//);

    // Reset.
    router.back();
    await fireEvent.press(await screen.findByRole('button', { name: /^Fee reminder, Edited\. / }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Reset to default' }));
    expect(await screen.findByText('Back to the default')).toBeTruthy();
    expect(store.state.tutor?.templates).toEqual({ en: {} });
  });
});
