import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { share } from '@/services/share';
import { seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

import { supportWhatsApp } from '../lib/support';

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP;
});

describe('G32 Help (AC-005.7)', () => {
  it('search filters, one answer open at a time', async () => {
    await renderApp({ store: seededStore(), initialUrl: '/settings/help' });
    expect(await screen.findByRole('button', { name: 'How do parents pay?' })).toBeTruthy();
    expect(screen.getAllByRole('button', { expanded: false }).length).toBe(7);
    await fireEvent.press(screen.getByRole('button', { name: 'How do parents pay?' }));
    expect(screen.getByText(/pay from any UPI app/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'What if a parent pays in cash?' }));
    expect(screen.queryByText(/pay from any UPI app/)).toBeNull();
    expect(screen.getByText(/choose Cash and the amount/)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Search help'), 'receipt');
    expect(screen.getByRole('button', { name: 'Why do I need to confirm payments?' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'How do parents pay?' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Search help'), 'zzz');
    expect(screen.getByText('No answers match. Message us instead.')).toBeTruthy();
  });

  it('without a support number it offers email', async () => {
    const mail = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await renderApp({ store: seededStore(), initialUrl: '/settings/help' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Email support' }));
    expect(mail).toHaveBeenCalledWith('mailto:support@anveshlabs.com');
  });

  it('with a support number it opens WhatsApp', async () => {
    process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP = '98220 00000';
    const wa = jest.spyOn(share, 'openWhatsApp').mockResolvedValue();
    await renderApp({ store: seededStore(), initialUrl: '/settings/help' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Chat with support' }));
    await waitFor(() => expect(wa).toHaveBeenCalledWith('+919822000000', 'Hi, I need help with Gurukool.'));
  });

  it('supportWhatsApp ignores an invalid number', () => {
    expect(supportWhatsApp('12345')).toBeUndefined();
    expect(supportWhatsApp(undefined)).toBeUndefined();
  });
});
