/** P03 receipt (AC-102.6, 102.10). */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { start } from '../main';
import { button, fakeApi, receipt, settle, text } from './fake';

let root: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  root = document.getElementById('root')!;
});

describe('P03 receipt', () => {
  it('shows the receipt for its token', async () => {
    const f = fakeApi({ receipt_page: () => receipt() });
    start(root, '/r/Zx9yW8vU7tS6', f.api);
    await settle();
    expect(f.calls[0]).toMatchObject({ fn: 'receipt_page', args: { p_token: 'Zx9yW8vU7tS6' } });
    const t = text(root);
    for (const s of ["Sunita's Classes", 'Baramati', 'Paid', 'Receipt No. GK-2026-1142', 'Tanvi Shinde', 'Evening Maths', 'November 2026', '4 November 2026, UPI', '••••3907', '₹1,200', 'Made with Gurukool · anveshlabs.com']) {
      expect(t).toContain(s);
    }
  });

  it('Download PDF prints; stop / delete go to the pay page steps', async () => {
    const print = vi.fn();
    window.print = print;
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => undefined);
    start(root, '/r/Zx9yW8vU7tS6', fakeApi({ receipt_page: () => receipt() }).api);
    await settle();
    (button(root, 'Download PDF') as HTMLButtonElement).click();
    expect(print).toHaveBeenCalled();
    (button(root, 'Stop messages') as HTMLButtonElement).click();
    expect(assign).toHaveBeenCalledWith('/f/Ab3dE6gH9jK1#stop');
  });

  it('no reference, cash, Hindi, unbranded', async () => {
    start(root, '/r/Zx9yW8vU7tS6', fakeApi({ receipt_page: () => receipt({ utrLast4: null, method: 'cash', locale: 'hi', branded: false }) }).api);
    await settle();
    const t = text(root);
    expect(t).toContain('4 नवंबर 2026, नकद');
    expect(t).not.toContain('••••');
    expect(t).not.toContain('Gurukool से बना');
  });

  it('unknown token', async () => {
    start(root, '/r/Zx9yW8vU7tS6', fakeApi({ receipt_page: () => null }).api);
    await settle();
    expect(text(root)).toContain("This link isn't valid any more");
  });
});
