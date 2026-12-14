import type { Student } from '@gurukool/shared';
import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import type { MockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { reportFile } from '@/services/reportFile';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

/** Tops the seed (7 active) up to `n` active students in Evening Maths. */
function fill(store: MockStore, n: number) {
  const active = store.state.students.filter((s) => s.active).length;
  for (let i = active; i < n; i++) {
    store.state.students.push({
      id: `x${i}`, batchId: 'b1', name: `Extra ${i}`, parentName: `Parent ${i}`, parentPhone: `+9198700${String(10000 + i).slice(-5)}`,
      monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-06-01', active: true,
    } as Student);
  }
  return store;
}
const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));
const type = async (label: string, text: string) => fireEvent.changeText(await screen.findByLabelText(label), text);

describe('G34 student limit (AC-006.3)', () => {
  it('G16 Add at 15 opens the sheet; Not now closes it', async () => {
    const { getPathname } = await renderApp({ store: fill(seededStore(), 15), initialUrl: '/(tabs)/students' });
    await press('Add student');
    expect(await screen.findByText("You've reached 15 students")).toBeTruthy();
    expect(screen.getByText(/A new student would be your 16th\./)).toBeTruthy();
    await press('Not now');
    await waitFor(() => expect(getPathname()).toBe('/students'));
  });

  it('G17 Save names the student, keeps the form, and See Pro plans → buy → back to add', async () => {
    // At 15 already (e.g. opened from G07 or a link): G17 checks again on save.
    const store = fill(seededStore(), 15);
    const { getPathname } = await renderApp({ store, initialUrl: '/(tabs)/students' });
    await screen.findByText(/students ·/);
    router.push({ pathname: '/student/new', params: { batchId: 'b1' } });
    await type("Student's full name", 'Ishaan Joshi');
    await type("Parent's name", 'Mrs. Rekha Joshi');
    await type("Parent's WhatsApp number", '98901 22654');
    await press('Save student');
    expect(await screen.findByText(/Ishaan would be your 16th\./)).toBeTruthy();
    expect(store.state.students.some((s) => s.name === 'Ishaan Joshi')).toBe(false);
    await press('Not now');
    // Back on the form. (The test router has no stack layout, so the form remounts here; on a phone the native stack
    // keeps what was typed — checked on device.)
    await waitFor(() => expect(getPathname()).toBe('/student/new'));
    await type("Student's full name", 'Ishaan Joshi');
    await type("Parent's name", 'Mrs. Rekha Joshi');
    await type("Parent's WhatsApp number", '98901 22654');
    await press('Save student');
    await press('See Pro plans');
    await press('Start Pro · ₹149/month');
    expect(await screen.findByLabelText('Unlimited students. Add Ishaan and anyone else')).toBeTruthy();
    await press('Done');
    await waitFor(() => expect(getPathname()).toBe('/student/new'));
    await type("Student's full name", 'Ishaan Joshi');
    await type("Parent's name", 'Mrs. Rekha Joshi');
    await type("Parent's WhatsApp number", '98901 22654');
    await press('Save student');
    await waitFor(() => expect(store.state.students.some((s) => s.name === 'Ishaan Joshi')).toBe(true));
  });

  it('G18 bulk: says how many fit', async () => {
    await renderApp({ store: fill(seededStore(), 13), initialUrl: '/(tabs)/students' });
    await screen.findByText(/students ·/);
    router.push({ pathname: '/import-contacts', params: { source: 'paste' } });
    await fireEvent.changeText(await screen.findByLabelText('Paste a list'), 'Ishaan Joshi - Rekha Joshi - 98901 22654\nSara Khan - Nazia Khan - 9822 111 222\nOm Rao - Ravi Rao - 9822 333 444');
    await press('Review');
    await press('Add 3 students');
    expect(await screen.findByText(/You can add 2 more on the free plan; you picked 3\./)).toBeTruthy();
  });

  it('G19 Rejoin counts too', async () => {
    const store = fill(seededStore(), 15);
    store.state.students.push({ ...store.state.students[0]!, id: 'gone', name: 'Kiran Rao', parentPhone: '+919870099999', active: false });
    await renderApp({ store, initialUrl: '/student/gone' });
    await press('Rejoin');
    expect(await screen.findByText(/Kiran would be your 16th\./)).toBeTruthy();
    expect(store.state.students.find((s) => s.id === 'gone')?.active).toBe(false);
  });

  it('Pro tutors are never stopped', async () => {
    const store = fill(seededStore(), 20);
    store.state.tutor = { ...store.state.tutor!, plan: 'pro', planPeriod: 'monthly', planRenewsAt: '2026-12-18T04:30:00.000Z' };
    const { getPathname } = await renderApp({ store, initialUrl: '/(tabs)/students' });
    await press('Add student');
    await waitFor(() => expect(getPathname()).toBe('/student/new'));
  });
});

describe('over the limit after Pro ends (AC-006.4)', () => {
  it('nothing is removed; the list explains', async () => {
    const store = fill(seededStore(), 26);
    store.state.tutor = { ...store.state.tutor!, plan: 'pro', planCancelled: true, planRenewsAt: '2026-11-17T00:00:00.000Z' };
    await renderApp({ store, initialUrl: '/(tabs)/students' });
    expect(await screen.findByText('You have 26 students on the free plan. They all stay; to add more, go Pro or mark some as left.')).toBeTruthy();
    expect(store.state.students.filter((s) => s.active)).toHaveLength(26);
  });
});

describe('Pro elsewhere (AC-006.5)', () => {
  const pro = (store: MockStore) => {
    store.state.tutor = { ...store.state.tutor!, plan: 'pro', planPeriod: 'monthly', planRenewsAt: '2026-12-18T04:30:00.000Z' };
    return store;
  };

  it('G29: free tutors see the Pro card (→ paywall, or hide it); Pro tutors a note', async () => {
    const { getPathname } = await renderApp({ store: seededStore(), initialUrl: '/settings/reminders' });
    expect(await screen.findByText('Automatic reminders are part of Pro')).toBeTruthy();
    await press('Keep sending them myself');
    expect(screen.queryByText('Automatic reminders are part of Pro')).toBeNull();
    router.replace('/settings/reminders');
    await press('Try Pro · ₹149/month');
    await waitFor(() => expect(getPathname()).toBe('/paywall'));
  });

  it('G29 on Pro', async () => {
    await renderApp({ store: pro(seededStore()), initialUrl: '/settings/reminders' });
    expect(await screen.findByText('Pro sends these for you at the time below.')).toBeTruthy();
    expect(screen.queryByText('Automatic reminders are part of Pro')).toBeNull();
  });

  it('receipts drop "Made with Gurukool" on Pro', async () => {
    const store = pro(seededStore());
    await renderApp({ store, initialUrl: `/receipt/${store.state.payments[0]!.id}` });
    expect(await screen.findByText("Sunita's Classes")).toBeTruthy();
    expect(screen.queryByText('Made with Gurukool · anveshlabs.com')).toBeNull();
  });
});

describe('G13 Excel download (AC-006.6)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('free → the paywall', async () => {
    const { getPathname } = await renderApp({ store: seededStore(), initialUrl: '/report' });
    await press(/^Download report \(Excel\)/);
    await waitFor(() => expect(getPathname()).toBe('/paywall'));
  });

  it('Pro → a CSV of the month, shared', async () => {
    const shared: { name: string; csv: string }[] = [];
    jest.spyOn(reportFile, 'share').mockImplementation(async (name, csv) => void shared.push({ name, csv }));
    const store = seededStore();
    store.state.tutor = { ...store.state.tutor!, plan: 'pro', planPeriod: 'monthly', planRenewsAt: '2026-12-18T04:30:00.000Z' };
    await renderApp({ store, initialUrl: '/report?period=2026-11' });
    await press('Download report (Excel)');
    await waitFor(() => expect(shared).toHaveLength(1));
    expect(shared[0]!.name).toBe("Gurukool-Sunita-s-Classes-2026-11.csv");
    const lines = shared[0]!.csv.split('\r\n');
    expect(lines[0]).toBe('﻿"Student","Parent","Phone","Batch","Month","Fee (₹)","Paid (₹)","Status","Paid on","Method"');
    expect(lines.some((l) => l.startsWith('"Tanvi Shinde","Mrs. Deepa Shinde","+919011048291","Evening Maths","November","1200","0","Due"'))).toBe(true);
  });
});
