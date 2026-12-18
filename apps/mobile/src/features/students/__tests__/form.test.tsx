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

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));
const type = async (label: string, text: string) => fireEvent.changeText(await screen.findByLabelText(label), text);

describe('G17 Add student (AC-003.2)', () => {
  it('validates, prorates a mid-month joiner, saves and sends the welcome', async () => {
    const store = seededStore();
    const { getPathname } = await renderApp({ store, initialUrl: '/home' });
    router.push({ pathname: '/student/new', params: { batchId: 'b1' } });
    await press('Save student');
    expect(screen.getAllByText('Please fill this in.')).toHaveLength(2);
    expect(screen.getByText("Enter the parent's 10-digit mobile number.")).toBeTruthy();

    // Batch default: Evening Maths, ₹1,200 due on the 5th; joining 18 Nov → ₹520 for 13 days.
    expect(screen.getByDisplayValue('1,200')).toBeTruthy();
    expect(screen.getByText('November fee will be ₹520 for the 13 days left.')).toBeTruthy();
    await type("Student's full name", 'Ishaan Joshi');
    await type('Class or standard', 'Class 7');
    await type("Parent's name", 'Mrs. Rekha Joshi');
    await type("Parent's WhatsApp number", '98901 22654');
    await fireEvent.press(screen.getByRole('radio', { name: 'मराठी' }));
    await press('Save student');
    await waitFor(() => expect(getPathname()).toBe('/home'));
    expect(await screen.findByText('Ishaan Joshi added.')).toBeTruthy();

    const s = store.state.students.at(-1)!;
    expect(s).toMatchObject({ name: 'Ishaan Joshi', className: 'Class 7', batchId: 'b1', parentPhone: '+919890122654', parentLocale: 'mr', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-11-18', active: true });
    const nov = [...store.state.dues.values()].find((d) => d.studentId === s.id && d.period === '2026-11');
    expect(nov?.amount).toBe(520_00);
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0]!.phone).toBe('+919890122654');
    expect(opened[0]!.text).toContain("Ishaan Joshi यांनी Sunita's Classes मध्ये प्रवेश घेतला आहे");
    // Joined after the 5th: the first fee (₹520, due today) is in the welcome with its link, and counts as reminded.
    expect(opened[0]!.text).toContain('नोव्हेंबरची फी उरलेल्या दिवसांसाठी ₹520.');
    // Spec 102: the student's own pay link (a token), never a due id.
    const ishaan = store.state.students.find((x) => x.name === 'Ishaan Joshi')!;
    expect(opened[0]!.text).toContain(`pay.anveshlabs.com/f/${ishaan.payToken}`);
    await waitFor(() => expect(store.state.reminderLogs.filter((r) => r.dueId === nov!.id)).toHaveLength(1));
  });

  it('switching batch follows its fee and due day unless changed; welcome can be off', async () => {
    const store = seededStore();
    await renderApp({ store, initialUrl: '/student/new' });
    await fireEvent.press(await screen.findByRole('radio', { name: 'Morning Science' }));
    expect(screen.getByDisplayValue('1,500')).toBeTruthy();
    await type('Monthly fee', '1,000');
    await fireEvent.press(screen.getAllByRole('radio', { name: 'English' })[0]!); // the batch, not the language
    expect(screen.getByDisplayValue('1,000')).toBeTruthy();
    await type("Student's full name", 'Anaya');
    await type("Parent's name", 'Mr. Kale');
    await type("Parent's WhatsApp number", '9850044557');
    await fireEvent.press(screen.getByRole('switch', { name: /Send a welcome message/ }));
    await press('Save student');
    await waitFor(() => expect(store.state.students.at(-1)?.name).toBe('Anaya'));
    expect(store.state.students.at(-1)).toMatchObject({ batchId: 'b3', monthlyFee: 1000_00 });
    expect(opened).toHaveLength(0);
  });
});

describe('G17 Edit student (AC-003.3)', () => {
  it('saves changes; a fee change applies from next month', async () => {
    const store = seededStore();
    await renderApp({ store, initialUrl: '/student/s3/edit' });
    expect(await screen.findByDisplayValue('Tanvi Shinde')).toBeTruthy();
    expect(screen.getByText('Fee changes apply from December.')).toBeTruthy();
    expect(screen.queryByRole('switch', { name: /welcome/ })).toBeNull();
    await type('Monthly fee', '1,300');
    await press('Save changes');
    await waitFor(() => expect(store.state.students.find((s) => s.id === 's3')?.monthlyFee).toBe(1300_00));
    const nov = [...store.state.dues.values()].find((d) => d.studentId === 's3' && d.period === '2026-11');
    expect(nov?.amount).toBe(1200_00);
  });
});
