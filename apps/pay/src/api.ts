/**
 * The pay site's only backend access (spec 102): six database functions called by token with the publishable key.
 * They return just what each page shows; RLS and grants keep everything else out of reach.
 */
export type Locale = 'en' | 'mr' | 'hi';

export type PayPage = {
  class: string;
  tutorName: string;
  town: string | null;
  upiVpa: string | null;
  branded: boolean;
  locale: Locale;
  student: string;
  optedOut: boolean;
  deletionRequested: boolean;
  dues: { id: string; period: string; amount: number; paid: number; status: 'due' | 'partial' | 'claimed' }[];
  latestReceiptToken: string | null;
};

export type ReceiptPage = {
  class: string;
  town: string | null;
  branded: boolean;
  locale: Locale;
  receiptNo: string;
  student: string;
  batch: string;
  period: string;
  receivedOn: string;
  method: 'upi' | 'cash' | 'bank' | 'gateway';
  utrLast4: string | null;
  amount: number;
  payToken: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly offline = false,
  ) {
    super(message);
  }
}

export type Api = ReturnType<typeof createApi>;

export function createApi(url: string, key: string, fetchImpl: typeof fetch = (...a) => fetch(...a)) {
  async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(`${url}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
      });
    } catch {
      throw new ApiError('offline', true);
    }
    const text = await res.text();
    if (!res.ok) {
      let message = `http_${res.status}`;
      try {
        message = (JSON.parse(text) as { message?: string }).message ?? message;
      } catch {
        // not JSON
      }
      throw new ApiError(message);
    }
    return (text ? JSON.parse(text) : null) as T;
  }

  return {
    payPage: (token: string) => rpc<PayPage | null>('pay_page', { p_token: token }),
    claim: (token: string) => rpc<PayPage>('claim_by_token', { p_token: token }),
    addReference: (token: string, last4: string) => rpc<null>('add_claim_reference', { p_token: token, p_utr_last4: last4 }),
    receiptPage: (token: string) => rpc<ReceiptPage | null>('receipt_page', { p_token: token }),
    setMessages: (token: string, on: boolean) => rpc<{ optedOut: boolean }>('set_messages', { p_token: token, p_on: on }),
    requestDeletion: (token: string) => rpc<null>('request_deletion', { p_token: token }),
  };
}
