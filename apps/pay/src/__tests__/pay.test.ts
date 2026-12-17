/** P01 / P02 states (AC-102.3–102.5, 102.9, 102.10). */
import { beforeEach, describe, expect, it } from 'vitest';

import { start } from '../main';
import { button, fakeApi, page, settle, text, TOKEN } from './fake';

let root: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  root = document.getElementById('root')!;
});

const open = async (handlers: Parameters<typeof fakeApi>[0], hash = '') => {
  const f = fakeApi(handlers);
  start(root, `/f/${TOKEN}`, f.api, hash);
  await settle();
  return f;
};

describe('P01 pay', () => {
  it('shows the fee, the tutor and UPI ID, a pay button with the UPI request, and the QR', async () => {
    const { calls } = await open({ pay_page: () => page() });
    expect(calls[0]).toMatchObject({ fn: 'pay_page', args: { p_token: TOKEN } });
    expect(calls[0]!.headers.apikey).toBe('sb_publishable_test');
    const t = text(root);
    for (const s of ["Sunita's Classes", 'Sunita Kulkarni · Baramati', 'TUITION FEE', 'Aarav Deshmukh · November 2026', '₹1,500', 'Pay to Sunita Kulkarni · sunita.k@okaxis', 'Opens GPay, PhonePe, Paytm or BHIM', 'or scan from another phone', 'Already paid?', 'Made with Gurukool']) {
      expect(t).toContain(s);
    }
    const pay = button(root, 'Pay ₹1,500 with UPI app') as HTMLAnchorElement;
    expect(pay.getAttribute('href')).toBe('upi://pay?pa=sunita.k%40okaxis&pn=Sunita+Kulkarni&am=1500.00&cu=INR&tn=Aarav+Deshmukh+November+2026');
    const qr = root.querySelector('svg.qr')!;
    expect(qr.getAttribute('aria-label')).toBe('UPI QR code to pay ₹1,500 to Sunita Kulkarni');
    expect(qr.querySelector('path')!.getAttribute('d')!.length).toBeGreaterThan(100);
  });

  it('several months: the total and both months; part-paid counts only what is left', async () => {
    await open({ pay_page: () => page({ dues: [
      { id: 'd0', period: '2026-10', amount: 150000, paid: 50000, status: 'partial' },
      { id: 'd1', period: '2026-11', amount: 150000, paid: 0, status: 'due' },
    ] }) });
    expect(text(root)).toContain('Aarav Deshmukh · October and November 2026');
    expect(button(root, 'Pay ₹2,500 with UPI app')).toBeTruthy();
  });

  it('some claimed: they are waiting; the button covers only the rest', async () => {
    await open({ pay_page: () => page({ dues: [
      { id: 'd0', period: '2026-10', amount: 150000, paid: 0, status: 'claimed' },
      { id: 'd1', period: '2026-11', amount: 150000, paid: 0, status: 'due' },
    ] }) });
    expect(text(root)).toContain('You told Sunita Kulkarni you paid ₹1,500 for October 2026. Waiting for confirmation.');
    expect(button(root, 'Pay ₹1,500 with UPI app')).toBeTruthy();
  });

  it('all claimed: no pay button, no "I\'ve paid"', async () => {
    await open({ pay_page: () => page({ dues: [{ id: 'd1', period: '2026-11', amount: 150000, paid: 0, status: 'claimed' }] }) });
    expect(button(root, /Pay .* with UPI app/)).toBeUndefined();
    expect(button(root, "I've paid")).toBeUndefined();
    expect(text(root)).toContain('Waiting for confirmation');
  });

  it('nothing due: all paid, with the last receipt', async () => {
    await open({ pay_page: () => page({ dues: [], latestReceiptToken: 'Zx9yW8vU7tS6' }) });
    expect(text(root)).toContain('All paid — thank you!');
    expect((button(root, 'See the last receipt') as HTMLAnchorElement).getAttribute('href')).toBe('/r/Zx9yW8vU7tS6');
  });

  it('no UPI ID: no pay button or QR, "ask how to pay", "I\'ve paid" stays', async () => {
    await open({ pay_page: () => page({ upiVpa: null }) });
    expect(button(root, /with UPI app/)).toBeUndefined();
    expect(root.querySelector('svg.qr')).toBeNull();
    expect(text(root)).toContain('Ask Sunita Kulkarni how to pay.');
    expect(button(root, "I've paid")).toBeTruthy();
  });

  it('unknown token, a malformed link, offline, a server error', async () => {
    await open({ pay_page: () => null });
    expect(text(root)).toContain("This link isn't valid any more");

    start(root, '/f/short', fakeApi({}).api);
    await settle();
    expect(text(root)).toContain("This link isn't valid any more");

    await open({ pay_page: 'offline' });
    expect(text(root)).toContain("Couldn't load. Check your connection.");

    await open({ pay_page: { status: 500, message: 'boom' } });
    expect(text(root)).toContain('Something went wrong. Please try again.');
  });

  it('retry reloads', async () => {
    const f = fakeApi({ pay_page: () => page() });
    // The first load fails offline; Try again loads the page.
    const real = f.api.payPage;
    let first = true;
    f.api.payPage = async (t) => {
      if (first) {
        first = false;
        const { ApiError } = await import('../api');
        throw new ApiError('offline', true);
      }
      return real(t);
    };
    start(root, `/f/${TOKEN}`, f.api);
    await settle();
    (button(root, 'Try again') as HTMLButtonElement).click();
    await settle();
    expect(text(root)).toContain('₹1,500');
  });

  it("a Pro tutor's page has no \"Made with Gurukool\" (AC-102.10)", async () => {
    await open({ pay_page: () => page({ branded: false }) });
    expect(text(root)).not.toContain('Made with Gurukool');
  });

  it("opens in the parent's language; the switch changes it (AC-102.9)", async () => {
    await open({ pay_page: () => page({ locale: 'mr' }) });
    expect(document.documentElement.lang).toBe('mr');
    expect(text(root)).toContain('UPI ॲपने ₹1,500 भरा');
    expect(text(root)).toContain('नोव्हेंबर 2026');
    (button(root, 'हिंदी') as HTMLButtonElement).click();
    expect(document.documentElement.lang).toBe('hi');
    expect(text(root)).toContain('UPI ऐप से ₹1,500 भरें');
    expect(button(root, 'हिंदी')!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe("P02 I've paid (AC-102.5)", () => {
  it('claims, thanks the parent, and sends the 4 digits once', async () => {
    const claimed = page({ dues: [{ id: 'd1', period: '2026-11', amount: 150000, paid: 0, status: 'claimed' }] });
    const { calls } = await open({ pay_page: () => page(), claim_by_token: () => claimed, add_claim_reference: () => null });
    (button(root, "I've paid") as HTMLButtonElement).click();
    await settle();
    expect(calls.map((c) => c.fn)).toEqual(['pay_page', 'claim_by_token']);
    expect(text(root)).toContain("Thank you! We've told Sunita Kulkarni.");
    expect(text(root)).toContain("Once Sunita Kulkarni confirms the ₹1,500, you'll get a receipt on WhatsApp.");

    const input = root.querySelector<HTMLInputElement>('#ref')!;
    expect(root.querySelector('label[for="ref"]')!.textContent).toBe('UPI reference, last 4 digits (optional)');
    input.value = '12a';
    input.dispatchEvent(new Event('input'));
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(text(root)).toContain('Enter the last 4 digits of the UPI reference.');
    expect(calls.filter((c) => c.fn === 'add_claim_reference')).toHaveLength(0);

    const again = root.querySelector<HTMLInputElement>('#ref')!;
    again.value = '4821';
    again.dispatchEvent(new Event('input'));
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(calls.at(-1)).toMatchObject({ fn: 'add_claim_reference', args: { p_token: TOKEN, p_utr_last4: '4821' } });
    expect(text(root)).toContain('Sent. Thank you!');
    expect(root.querySelector('form')).toBeNull();
  });
});

describe('footer: stop messages and delete my data (AC-102.7, 102.8)', () => {
  it('stop asks first, then offers to turn them back on', async () => {
    const { calls } = await open({ pay_page: () => page(), set_messages: (a) => ({ optedOut: !a.p_on }) });
    (button(root, 'Stop messages') as HTMLButtonElement).click();
    expect(text(root)).toContain("Stop messages from Sunita's Classes?");
    const confirm = [...root.querySelectorAll('main button')].find((b) => b.textContent === 'Stop messages') as HTMLButtonElement;
    confirm.click();
    await settle();
    expect(calls.at(-1)).toMatchObject({ fn: 'set_messages', args: { p_token: TOKEN, p_on: false } });
    expect(text(root)).toContain('Gurukool will not message you for Aarav Deshmukh');
    (button(root, 'Turn messages back on') as HTMLButtonElement).click();
    await settle();
    expect(calls.at(-1)).toMatchObject({ fn: 'set_messages', args: { p_on: true } });
    expect(text(root)).toContain('Messages are on again.');
  });

  it('an opted-out parent sees "Turn messages back on" in the footer', async () => {
    await open({ pay_page: () => page({ optedOut: true }) });
    expect(button(root, 'Turn messages back on')).toBeTruthy();
    expect(button(root, 'Stop messages')).toBeUndefined();
  });

  it('delete asks first, then sends the request', async () => {
    const { calls } = await open({ pay_page: () => page(), request_deletion: () => null });
    (button(root, 'Delete my data') as HTMLButtonElement).click();
    expect(text(root)).toContain("We'll ask Sunita Kulkarni to delete Aarav Deshmukh's details and fee records from Gurukool.");
    (button(root, 'Send request') as HTMLButtonElement).click();
    await settle();
    expect(calls.at(-1)).toMatchObject({ fn: 'request_deletion', args: { p_token: TOKEN } });
    expect(text(root)).toContain('Request sent to Sunita Kulkarni.');
  });

  it('arriving from a receipt with #stop opens the stop step', async () => {
    await open({ pay_page: () => page() }, '#stop');
    expect(text(root)).toContain("Stop messages from Sunita's Classes?");
  });
});
