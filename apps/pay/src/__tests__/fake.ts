/** A fake Supabase RPC endpoint for the page tests: records calls, answers per function. */
import { createApi, type PayPage, type ReceiptPage } from '../api';

export type Handler = (args: Record<string, unknown>) => unknown;

export function fakeApi(handlers: Record<string, Handler | 'offline' | { status: number; message: string }>) {
  const calls: { fn: string; args: Record<string, unknown>; headers: Record<string, string> }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const fn = url.split('/rpc/')[1]!;
    const args = JSON.parse(String(init.body)) as Record<string, unknown>;
    calls.push({ fn, args, headers: init.headers as Record<string, string> });
    const h = handlers[fn];
    if (h === 'offline') throw new TypeError('Failed to fetch');
    if (h && typeof h === 'object') return new Response(JSON.stringify({ message: h.message }), { status: h.status });
    const body = h ? h(args) : null;
    return new Response(body === undefined || body === null ? '' : JSON.stringify(body), { status: 200 });
  }) as unknown as typeof fetch;
  return { api: createApi('https://example.supabase.co', 'sb_publishable_test', fetchImpl), calls };
}

export const TOKEN = 'Ab3dE6gH9jK1';

export const page = (over: Partial<PayPage> = {}): PayPage => ({
  class: "Sunita's Classes",
  tutorName: 'Sunita Kulkarni',
  town: 'Baramati',
  upiVpa: 'sunita.k@okaxis',
  branded: true,
  locale: 'en',
  student: 'Aarav Deshmukh',
  optedOut: false,
  deletionRequested: false,
  dues: [{ id: 'd1', period: '2026-11', amount: 150000, paid: 0, status: 'due' }],
  latestReceiptToken: null,
  ...over,
});

export const receipt = (over: Partial<ReceiptPage> = {}): ReceiptPage => ({
  class: "Sunita's Classes",
  town: 'Baramati',
  branded: true,
  locale: 'en',
  receiptNo: 'GK-2026-1142',
  student: 'Tanvi Shinde',
  batch: 'Evening Maths',
  period: '2026-11',
  receivedOn: '2026-11-04',
  method: 'upi',
  utrLast4: '3907',
  amount: 120000,
  payToken: TOKEN,
  ...over,
});

/** Waits for pending promises (the page's fetch + render). */
export const settle = () => new Promise((r) => setTimeout(r, 0));

export const text = (root: HTMLElement) => (root.textContent ?? '').replace(/\s+/g, ' ');
export const button = (root: HTMLElement, name: string | RegExp) =>
  [...root.querySelectorAll<HTMLElement>('button, a')].find((b) => (typeof name === 'string' ? b.textContent === name : name.test(b.textContent ?? '')));
