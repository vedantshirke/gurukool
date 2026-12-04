import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import i18n from '@/i18n';
import { createMockStore, freshState, MOCK_OTP_CODE } from '@/repositories/mock';
import { renderOnboarding } from '@/test-utils/renderOnboarding';

// Render the QR as its payload so the test can read what a UPI app would scan.
jest.mock('react-native-qrcode-svg', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use imports
  const { Text } = require('react-native');
  return { __esModule: true, default: ({ value }: { value: string }) => <Text>{`QR ${value}`}</Text> };
});
// The native time picker: a button that picks 4:00 pm.
jest.mock('@react-native-community/datetimepicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use imports
  const { Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ onChange }: { onChange: (e: { type: string }, d: Date) => void }) => (
      <Text accessibilityRole="button" onPress={() => onChange({ type: 'set' }, new Date(2000, 0, 1, 16, 0))}>
        PICK 16:00
      </Text>
    ),
  };
});

afterEach(() => i18n.changeLanguage('en'));

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));
const type = async (label: string | RegExp, text: string) => fireEvent.changeText(await screen.findByLabelText(label), text);

/** Signed in as a brand-new number, no tutor yet (just after G03). */
function newAccount() {
  const store = createMockStore(freshState());
  store.replace({ ...store.state, session: { phone: '+919890100001' } });
  return store;
}

describe('onboarding flow (spec 001)', () => {
  it('walks G01 → Home with a new number (AC-001.4 – .8)', async () => {
    await act(() => i18n.changeLanguage('mr'));
    const { store, getPathname } = await renderOnboarding({ store: createMockStore(freshState()) });
    await press('सुरू करा');
    await type('मोबाइल नंबर', '98901 00001');
    await press('कोड पाठवा');
    await type('6 अंकी कोड', MOCK_OTP_CODE);
    await waitFor(() => expect(getPathname()).toBe('/class'));

    // G04 (still in Marathi): required fields, then saved with the language picked on G01.
    await press('पुढे');
    expect(screen.getAllByText('हे भरा.')).toHaveLength(2);
    await type('तुमचे नाव', 'Asha Patil');
    await type('क्लासचे नाव', 'Asha Classes');
    await fireEvent.press(screen.getByRole('checkbox', { name: /^भाषा/ }));
    await press('पुढे');
    await waitFor(() => expect(getPathname()).toBe('/upi'));
    expect(store.state.tutor).toMatchObject({ name: 'Asha Patil', className: 'Asha Classes', locale: 'mr', teaches: ['languages'] });
    await act(() => i18n.changeLanguage('en'));

    // G05: QR only for a valid ID; no amount in the test intent.
    expect(screen.queryByText(/^QR /)).toBeNull();
    await type('UPI ID', 'asha');
    await press('Looks right, continue');
    expect(screen.getByText(/looks like name@bank/)).toBeTruthy();
    await type('UPI ID', 'Asha.P@YBL');
    expect(screen.getByText('QR upi://pay?pa=asha.p%40ybl&pn=Asha+Patil')).toBeTruthy();
    await press('Looks right, continue');
    await waitFor(() => expect(getPathname()).toBe('/batch'));
    expect(store.state.tutor?.upiVpa).toBe('asha.p@ybl');

    // G06: validation, then exactly one batch in paise.
    for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) await fireEvent.press(screen.getByRole('checkbox', { name: new RegExp(`^${d}`) }));
    await type('Monthly fee', '0');
    await press('Create batch');
    expect(screen.getByText('Please fill this in.')).toBeTruthy();
    expect(screen.getByText('Pick at least one day.')).toBeTruthy();
    expect(screen.getByText('Enter the monthly fee in rupees.')).toBeTruthy();
    await type('Batch name', 'Spoken English');
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Sat/ }));
    await type('Monthly fee', '1,200');
    await fireEvent.press(screen.getByRole('radio', { name: /10th/ }));
    await press('Create batch');
    await waitFor(() => expect(getPathname()).toBe('/students'));
    expect(store.state.batches).toEqual([
      expect.objectContaining({ name: 'Spoken English', days: ['sat'], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 10 }),
    ]);

    // Back to G06 and Create again must not duplicate.
    router.back();
    expect(await screen.findByDisplayValue('Spoken English')).toBeTruthy();
    await press('Create batch');
    await waitFor(() => expect(getPathname()).toBe('/students'));
    expect(store.state.batches).toHaveLength(1);

    // G07: picking an option completes onboarding, Home is the root, the add screen is on top.
    expect(await screen.findByText('Add students to Spoken English')).toBeTruthy();
    await press(/Pick parents from contacts/);
    await waitFor(() => expect(getPathname()).toBe('/import-contacts'));
    expect(store.state.tutor?.onboardedAt).toBeDefined();
    router.back();
    await waitFor(() => expect(getPathname()).toBe('/home'));
    expect(router.canGoBack()).toBe(false);
  });

  it('G06 rejects an end time before the start (AC-001.7)', async () => {
    const store = newAccount();
    store.state.tutor = { id: 't_1', name: 'Asha', className: 'Asha Classes', phone: '+919890100001', locale: 'en', plan: 'free' };
    await renderOnboarding({ store, initialUrl: '/batch' });
    await press(/^Ends, 6:30 pm/);
    await press('PICK 16:00');
    expect(screen.getByRole('button', { name: /^Ends, 4:00 pm/ })).toBeTruthy();
    await type('Batch name', 'Evening Maths');
    await type('Monthly fee', '1200');
    await press('Create batch');
    expect(screen.getByText('The class must end after it starts.')).toBeTruthy();
    expect(store.state.batches).toHaveLength(0);
  });

  it('Skip on G07 completes onboarding and opens Home (AC-001.8)', async () => {
    const store = newAccount();
    store.state.tutor = { id: 't_1', name: 'Asha', className: 'Asha Classes', phone: '+919890100001', locale: 'en', plan: 'free' };
    store.state.batches = [{ id: 'b_1', name: 'Evening Maths', days: ['mon'], startsAt: '17:00', endsAt: '18:00', monthlyFee: 500_00, dueDay: 5, active: true }];
    const { getPathname } = await renderOnboarding({ store, initialUrl: '/students' });
    await press("Skip, I'll do it later");
    await waitFor(() => expect(getPathname()).toBe('/home'));
    expect(store.state.tutor?.onboardedAt).toBeDefined();
  });

  describe('resume on launch (AC-001.9)', () => {
    const base = { id: 't_1', name: 'Asha', className: 'Asha Classes', phone: '+919890100001', locale: 'en' as const, plan: 'free' as const };
    const batch = { id: 'b_1', name: 'Evening Maths', days: ['mon' as const], startsAt: '17:00', endsAt: '18:00', monthlyFee: 500_00, dueDay: 5, active: true };

    it.each([
      ['no tutor yet', null, [], '/class'],
      ['left after G04', base, [], '/upi'],
      ['left after G05', { ...base, upiVpa: 'asha@ybl' }, [], '/batch'],
      ['left after G06', { ...base, upiVpa: 'asha@ybl' }, [batch], '/students'],
      ['onboarded', { ...base, onboardedAt: '2026-12-04T10:00:00+05:30' }, [batch], '/home'],
    ])('%s', async (_n, tutor, batches, path) => {
      const store = newAccount();
      store.state.tutor = tutor;
      store.state.batches = batches;
      const { getPathname } = await renderOnboarding({ store });
      await waitFor(() => expect(getPathname()).toBe(path));
    });
  });
});
