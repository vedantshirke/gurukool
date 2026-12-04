import { router } from 'expo-router';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import i18n from '@/i18n';
import { createMockStore, freshState, MOCK_OTP_CODE } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { renderOnboarding } from '@/test-utils/renderOnboarding';

const fresh = () => createMockStore(freshState());

afterEach(async () => {
  clock.reset();
  await i18n.changeLanguage('en');
});

describe('G00–G03 (spec 001)', () => {
  it('AC-001.1 signed out → Welcome; the language pills switch the copy', async () => {
    await renderOnboarding({ store: fresh() });
    expect(await screen.findByText('Your tuition, organised.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: /मराठी/ }));
    expect(await screen.findByText('तुमचे क्लासेस, व्यवस्थित.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: /हिंदी/ }));
    expect(await screen.findByText('आपकी ट्यूशन, व्यवस्थित.')).toBeTruthy();
  });

  it('AC-001.2 rejects a bad number, then requests a code for a good one', async () => {
    const { store } = await renderOnboarding({ store: fresh(), initialUrl: '/sign-in' });
    const field = await screen.findByLabelText('Mobile number');
    await fireEvent.changeText(field, '12345');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(screen.getByText(/10-digit mobile number/)).toBeTruthy();
    expect(store.state.otp).toBeNull();

    await fireEvent.changeText(field, '98220 41410');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Sent to +91 98220 41410')).toBeTruthy();
    expect(store.state.otp?.phone).toBe('+919822041410');
  });

  it('AC-001.3 wrong code clears and errors; 5th wrong locks until resend after 30 s', async () => {
    const store = fresh();
    store.state.otp = { phone: '+919890100001', attempts: 0 };
    await renderOnboarding({ store, initialUrl: '/otp?phone=%2B919890100001' });
    const code = await screen.findByLabelText('6-digit code');
    for (let i = 0; i < 4; i++) {
      await fireEvent.changeText(code, '000000');
      expect(await screen.findByText(/That code isn't right/)).toBeTruthy();
    }
    expect(screen.queryByRole('button', { name: 'Resend code' })).toBeNull();
    expect(screen.getByText(/Resend code in 0:/)).toBeTruthy();
    await fireEvent.changeText(code, '000000');
    expect(await screen.findByText(/Too many tries/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Verify' })).toBeDisabled();

    // 30 s later (the countdown reads the injected clock and re-checks every second).
    await act(async () => clock.advanceDays(1 / 2880));
    await fireEvent.press(await screen.findByRole('button', { name: 'Resend code' }));
    expect(await screen.findByText('A new code is on its way.')).toBeTruthy();
    expect(store.state.otp?.attempts).toBe(0);
  });

  it('AC-001.4 a new number lands on G04 with no way back; Sunita lands on Home', async () => {
    const r = await renderOnboarding({ store: fresh(), initialUrl: '/sign-in' });
    await fireEvent.changeText(await screen.findByLabelText('Mobile number'), '9890100001');
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    await fireEvent.changeText(await screen.findByLabelText('6-digit code'), MOCK_OTP_CODE);
    expect(await screen.findByText('About your classes')).toBeTruthy();
    expect(r.getPathname()).toBe('/class');
    expect(router.canGoBack()).toBe(false);

    const s2 = fresh();
    s2.state.otp = { phone: '+919822041410', attempts: 0 };
    const r2 = await renderOnboarding({ store: s2, initialUrl: '/otp?phone=%2B919822041410' });
    await fireEvent.changeText(await screen.findByLabelText('6-digit code'), MOCK_OTP_CODE);
    await waitFor(() => expect(r2.getPathname()).toBe('/home'));
  });
});
