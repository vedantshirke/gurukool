import type { CalendarEvent } from '@gurukool/shared';
import { router } from 'expo-router';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import i18n from '@/i18n';
import { clock } from '@/services/clock';
import { share } from '@/services/share';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

let shared: string[];
beforeEach(() => {
  clock.setNow(DESIGN_NOW);
  shared = [];
  jest.spyOn(share, 'shareText').mockImplementation(async (m) => {
    shared.push(m);
    return true;
  });
});
afterEach(async () => {
  clock.reset();
  jest.restoreAllMocks();
  await i18n.changeLanguage('en');
});

describe('G31 Language (AC-005.6)', () => {
  it('changes the app language at once and saves it on the account; messages keep their language', async () => {
    const store = seededStore();
    await renderApp({ store, initialUrl: '/settings/language' });
    await fireEvent.press((await screen.findAllByRole('radio', { name: 'मराठी, Marathi' }))[0]!);
    expect(await screen.findByText('ॲपची भाषा')).toBeTruthy();
    expect(store.state.tutor).toMatchObject({ locale: 'mr', messageLocale: 'en' });
    // Both groups list the languages; the message language is still English.
    const english = screen.getAllByRole('radio', { name: 'English, इंग्रजी' });
    expect(english[1]!.props.accessibilityState.checked).toBe(true);
  });

  it('the default message language changes group messages', async () => {
    const store = seededStore();
    store.state.events.push({ id: 'h', kind: 'holiday', from: '2026-11-21', to: '2026-11-21', batchIds: ['b1', 'b2', 'b3'], notifyParents: false } as CalendarEvent);
    await renderApp({ store, initialUrl: '/settings/language' });
    const marathi = await screen.findAllByRole('radio', { name: 'मराठी, Marathi' });
    await fireEvent.press(marathi[1]!);
    await waitFor(() => expect(store.state.tutor?.messageLocale).toBe('mr'));
    expect(screen.getByText('Saved')).toBeTruthy();
    // The app stays in English; a new holiday's message is in Marathi.
    expect(screen.getByText('App language')).toBeTruthy();
    router.push({ pathname: '/calendar/new', params: { date: '2026-11-20' } });
    expect(await screen.findByLabelText(/^नमस्कार! शुक्रवार, 20 नोव्हेंबर रोजी शिकवणी बंद राहील/)).toBeTruthy();
  });
});
