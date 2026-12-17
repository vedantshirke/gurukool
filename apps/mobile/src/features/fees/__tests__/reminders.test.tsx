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
  jest.spyOn(share, 'openWhatsApp').mockImplementation(async (phone, text) => {
    opened.push({ phone, text });
  });
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

describe('G10 Send reminders (AC-002.4)', () => {
  it('sends the most late first, in the parent language, logs it, and advances', async () => {
    const store = seededStore();
    // Riya's parent reads Marathi; her October fee is overdue.
    store.state.students = store.state.students.map((s) => (s.id === 's1' ? { ...s, parentLocale: 'mr' } : s));
    await renderApp({ store, initialUrl: '/reminders' });

    expect(await screen.findByText(/7 parents haven't paid/)).toBeTruthy();
    expect(screen.getByText('Queue · 0 of 7 sent')).toBeTruthy();
    // Claimed (Riya, November) and paid (Om, November) are not in the queue; Riya's October due is.
    await fireEvent.press(screen.getByRole('button', { name: /^Send to Riya's parent · 1 of 7/ }));
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]!.phone).toBe('+919850012345');
    expect(opened[0]!.text).toContain('ऑक्टोबर महिन्याची ₹1,200 फी');
    expect(opened[0]!.text).toContain('https://pay.anveshlabs.com/f/');
    expect(opened[0]!.text).toContain("Sunita's Classes");
    expect(store.state.reminderLogs).toHaveLength(1);
    // 10+ days late, final reminder off (default) → the follow-up wording.
    expect(store.state.reminderLogs[0]).toMatchObject({ kind: 'feeFollowUp', channel: 'whatsapp_manual' });
    // Riya owes only October (November is claimed); Tanvi owes October and November → one combined message.
    expect(screen.getByLabelText(/^Tanvi Shinde, Mrs. Deepa Shinde, ₹2,400/)).toBeTruthy();
    expect(screen.getByText('Mrs. Deepa Shinde · ₹2,400 · October, November')).toBeTruthy();
    expect(await screen.findByText('Queue · 1 of 7 sent')).toBeTruthy();
  });

  it('a parent with two unpaid months gets one message for the total, and both months are logged', async () => {
    const store = seededStore();
    await renderApp({ store, initialUrl: '/reminders' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Skip Riya/ }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Skip Om/ }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Tanvi's parent · 3 of 7/ }));
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]!.text).toContain("Tanvi Shinde's fee of ₹2,400 for October and November is still pending.");
    // Spec 102: one link for the student (its page shows both months), never due ids.
    expect(opened[0]!.text).toContain('https://pay.anveshlabs.com/f/SeedPayToks3');
    expect(store.state.reminderLogs.map((r) => r.dueId)).toHaveLength(2);
  });

  it('with the final reminder switched on (G29), 10+ days late uses the final wording', async () => {
    const store = seededStore();
    store.state.reminderSettings = { ...store.state.reminderSettings, feeAfter10Days: true };
    await renderApp({ store, initialUrl: '/reminders' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Riya's parent/ }));
    await waitFor(() => expect(store.state.reminderLogs[0]).toMatchObject({ kind: 'feeFinal' }));
  });

  it('skip moves a parent to the end; reopening the same day keeps them sent', async () => {
    const store = seededStore();
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    router.push('/reminders');
    expect(await screen.findByRole('button', { name: /^Send to Riya's parent · 1 of 7/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Skip Riya/ }));
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Om's parent · 2 of 7/ }));
    await waitFor(() => expect(store.state.reminderLogs).toHaveLength(1));

    router.back();
    await waitFor(() => expect(getPathname()).toBe('/home'));
    router.push('/reminders');
    expect(await screen.findByText('Queue · 1 of 7 sent')).toBeTruthy();
    expect(screen.getByLabelText(/^Om Pawar, .* Sent$/)).toBeTruthy();
    // Skip only lasted for that visit: Riya is next again, first in the list.
    expect(await screen.findByRole('button', { name: /^Send to Riya's parent · 1 of 7/ })).toBeTruthy();
  });

  it('done state after the last one; no pay link without a UPI ID', async () => {
    const store = seededStore();
    // Keep one pending due only.
    const keep = [...store.state.dues.values()].find((d) => d.status === 'due')!;
    for (const d of store.state.dues.values()) if (d.id !== keep.id && d.status === 'due') store.state.dues.set(d.id, { ...d, status: 'waived' });
    store.state.tutor = { ...store.state.tutor!, upiVpa: undefined };
    await renderApp({ store, initialUrl: '/reminders' });
    expect(await screen.findByText(/Add your UPI ID first/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Skip/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Send to .* · 1 of 1/ }));
    expect(await screen.findByText('All 1 reminders sent')).toBeTruthy();
    expect(opened[0]!.text).not.toContain('pay.anveshlabs.com');
  });

  it('empty when nobody can be reminded', async () => {
    const store = seededStore();
    for (const d of store.state.dues.values()) if (d.status === 'due') store.state.dues.set(d.id, { ...d, status: 'paid', amountPaid: d.amount });
    await renderApp({ store, initialUrl: '/reminders' });
    expect(await screen.findByText('Nobody to remind')).toBeTruthy();
  });

  it('shows an error toast when WhatsApp cannot open', async () => {
    (share.openWhatsApp as jest.Mock).mockRejectedValueOnce(new Error('no app'));
    const store = seededStore();
    await renderApp({ store, initialUrl: '/reminders' });
    await fireEvent.press(await screen.findByRole('button', { name: /^Send to Riya's parent/ }));
    expect(await screen.findByText("WhatsApp isn't installed on this phone.")).toBeTruthy();
    expect(store.state.reminderLogs).toHaveLength(0);
  });
});
