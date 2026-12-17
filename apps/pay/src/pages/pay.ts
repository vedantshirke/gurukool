/**
 * P01 pay and P02 payment noted (spec 102), plus the footer's stop-messages and delete-my-data steps.
 * One student's open dues up to this month; pay the unclaimed total by UPI intent or QR; "I've paid" claims them all.
 */
import { upiIntent } from '@gurukool/shared/src/rules/upi';

import { ApiError, type Api, type Locale, type PayPage } from '../api';
import { h, mount } from '../dom';
import { formatRupees, monthsLabel } from '../format';
import { translator } from '../i18n';
import { qrSvg } from '../qr';
import { classHeader, footer, message, setLang } from './layout';

type Step = null | 'stop' | 'stopped' | 'turnedOn' | 'delete' | 'deleteSent';
type State =
  | { phase: 'loading' }
  | { phase: 'notFound' }
  | { phase: 'error'; offline: boolean }
  | { phase: 'ready' | 'noted'; page: PayPage; notedAmount: number };

export function payPage(root: HTMLElement, api: Api, token: string, opts: { locale?: Locale; step?: 'stop' | 'delete' } = {}) {
  const forced = opts.locale;
  let state: State = { phase: 'loading' };
  let locale: Locale = forced ?? 'en';
  let chosen = !!forced;
  let step: Step = null;
  let busy = false;
  let ref = { value: '', error: false, sent: false };

  const set = (s: Partial<{ state: State; step: Step; busy: boolean }>) => {
    if (s.state) state = s.state;
    if (s.step !== undefined) step = s.step;
    if (s.busy !== undefined) busy = s.busy;
    render();
  };

  async function load() {
    set({ state: { phase: 'loading' } });
    try {
      const page = await api.payPage(token);
      if (!page) return set({ state: { phase: 'notFound' } });
      if (!chosen) locale = page.locale;
      // Arriving from a receipt's footer (/f/<token>#stop or #delete) opens that step.
      if (opts.step === 'stop' && !page.optedOut) step = 'stop';
      if (opts.step === 'delete') step = 'delete';
      set({ state: { phase: 'ready', page, notedAmount: 0 } });
    } catch (e) {
      set({ state: { phase: 'error', offline: e instanceof ApiError && e.offline } });
    }
  }

  async function act(fn: () => Promise<void>) {
    if (busy) return;
    set({ busy: true });
    try {
      await fn();
    } catch (e) {
      set({ state: { phase: 'error', offline: e instanceof ApiError && e.offline } });
    } finally {
      set({ busy: false });
    }
  }

  function render() {
    const t = translator(locale);
    setLang(locale);
    if (state.phase === 'loading') return mount(root, h('main', { class: 'page' }, h('div', { class: 'skeleton', 'aria-label': t('loading') })));
    if (state.phase === 'notFound')
      return mount(root, h('main', { class: 'page' }, message(t('notFoundTitle'), t('notFoundBody'))), langOnly());
    if (state.phase === 'error')
      return mount(
        root,
        h('main', { class: 'page' }, message(state.offline ? t('offline') : t('failed'), '', h('button', { type: 'button', class: 'btn secondary', onclick: () => void load() }, t('retry')))),
        langOnly(),
      );

    const page = state.page;
    const head = classHeader(page.class, [page.tutorName, page.town].filter(Boolean).join(' · '));
    const foot = footer({
      t,
      locale,
      branded: page.branded,
      onStop: () => (page.optedOut ? void turnOn() : set({ step: 'stop' })),
      stopLabel: page.optedOut ? t('turnOn') : undefined,
      onDelete: () => set({ step: 'delete' }),
      onLocale: (l) => {
        locale = l;
        chosen = true;
        render();
      },
    });
    if (step) return mount(root, h('main', { class: 'page' }, head, footerStep(step, page, t)), foot);
    if (state.phase === 'noted') return mount(root, h('main', { class: 'page' }, head, noted(page, state.notedAmount, t)), foot);
    return mount(root, h('main', { class: 'page' }, head, ...pay(page, t)), foot);

    function langOnly() {
      return footer({ t, locale, branded: true, onLocale: (l) => ((locale = l), (chosen = true), render()) });
    }
  }

  function pay(page: PayPage, t: ReturnType<typeof translator>): (HTMLElement | null)[] {
    const v = { tutor: page.tutorName, student: page.student };
    const open = page.dues.filter((d) => d.status !== 'claimed');
    const claimed = page.dues.filter((d) => d.status === 'claimed');
    const openAmount = open.reduce((s, d) => s + d.amount - d.paid, 0);
    const claimedAmount = claimed.reduce((s, d) => s + d.amount - d.paid, 0);

    if (page.dues.length === 0) {
      return [
        message(
          t('allPaid'),
          t('allPaidBody', v),
          page.latestReceiptToken ? h('a', { class: 'btn secondary', href: `/r/${page.latestReceiptToken}` }, t('lastReceipt')) : undefined,
        ),
      ];
    }

    const amount = formatRupees(openAmount);
    const months = monthsLabel(open.map((d) => d.period), locale);
    const intent =
      page.upiVpa && openAmount > 0 ? upiIntent({ vpa: page.upiVpa, payeeName: page.tutorName, amountPaise: openAmount, note: `${page.student} ${monthsLabel(open.map((d) => d.period), 'en')}` }) : null;

    return [
      openAmount > 0
        ? h(
            'section',
            { class: 'card fee' },
            h('p', { class: 'overline' }, t('fee')),
            h('p', { class: 'fee-for' }, `${page.student} · ${months}`),
            h('p', { class: 'amount' }, amount),
            page.upiVpa ? h('p', { class: 'muted small' }, t('payTo', { tutor: page.tutorName, vpa: page.upiVpa })) : null,
          )
        : null,
      intent ? h('a', { class: 'btn primary', href: intent }, t('payButton', { amount })) : null,
      intent ? h('p', { class: 'muted small center-text' }, t('opens')) : null,
      intent ? h('div', { class: 'or' }, h('span', {}, t('scan'))) : null,
      intent ? h('div', { class: 'qr-box' }, qrSvg(intent, t('qrLabel', { amount, tutor: page.tutorName })) as unknown as HTMLElement) : null,
      openAmount > 0 && !page.upiVpa ? h('section', { class: 'card' }, h('p', {}, t('noUpi', v))) : null,
      claimed.length
        ? h('section', { class: 'card claimed' }, h('p', {}, t('claimed', { tutor: page.tutorName, amount: formatRupees(claimedAmount), months: monthsLabel(claimed.map((d) => d.period), locale) })))
        : null,
      openAmount > 0
        ? h(
            'section',
            { class: 'card paid-row' },
            h('div', { class: 'grow' }, h('h2', { class: 'subtitle' }, t('alreadyPaid')), h('p', { class: 'muted small' }, t('letKnow', v))),
            h('button', { type: 'button', class: 'btn secondary small-btn', disabled: busy, onclick: () => void claim(openAmount) }, t('iPaid')),
          )
        : null,
    ];
  }

  function noted(page: PayPage, amount: number, t: ReturnType<typeof translator>) {
    const v = { tutor: page.tutorName, amount: formatRupees(amount) };
    const field = h('input', {
      id: 'ref',
      type: 'text',
      inputmode: 'numeric',
      autocomplete: 'off',
      maxlength: 4,
      pattern: '[0-9]{4}',
      value: ref.value,
      'aria-describedby': 'ref-help',
      'aria-invalid': ref.error ? 'true' : 'false',
      oninput: (e: Event) => (ref.value = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4)),
    });
    return h(
      'div',
      { class: 'stack' },
      h('section', { class: 'card center' }, h('div', { class: 'tick', 'aria-hidden': 'true' }, '✓'), h('h2', { class: 'title' }, t('thanks', v)), h('p', { class: 'ink2' }, t('willConfirm', v))),
      ref.sent
        ? h('p', { class: 'note', role: 'status' }, t('sent'))
        : h(
            'form',
            { class: 'stack', novalidate: true, onsubmit: (e: Event) => (e.preventDefault(), void sendRef()) },
            h('label', { for: 'ref', class: 'label' }, t('refLabel')),
            field,
            h('p', { id: 'ref-help', class: ref.error ? 'error small' : 'muted small' }, ref.error ? t('refInvalid') : t('refHelp', v)),
            h('button', { type: 'submit', class: 'btn primary', disabled: busy }, t('send')),
          ),
    );
  }

  function footerStep(s: Exclude<Step, null>, page: PayPage, t: ReturnType<typeof translator>) {
    const v = { tutor: page.tutorName, class: page.class, student: page.student };
    const back = h('button', { type: 'button', class: 'btn secondary', onclick: () => set({ step: null }) }, t('cancel'));
    switch (s) {
      case 'stop':
        return h('section', { class: 'card stack' }, h('h2', { class: 'title' }, t('stopTitle', v)), h('p', { class: 'ink2' }, t('stopBody', v)),
          h('button', { type: 'button', class: 'btn primary', disabled: busy, onclick: () => void stop() }, t('stopYes')), back);
      case 'stopped':
        return h('section', { class: 'card stack' }, h('p', { role: 'status' }, t('stopped', v)),
          h('button', { type: 'button', class: 'btn secondary', disabled: busy, onclick: () => void turnOn() }, t('turnOn')));
      case 'turnedOn':
        return h('section', { class: 'card stack' }, h('p', { role: 'status' }, t('turnedOn')), h('button', { type: 'button', class: 'btn secondary', onclick: () => set({ step: null }) }, '←'));
      case 'delete':
        return h('section', { class: 'card stack' }, h('h2', { class: 'title' }, t('deleteTitle', v)), h('p', { class: 'ink2' }, t('deleteBody', v)),
          h('button', { type: 'button', class: 'btn primary', disabled: busy, onclick: () => void del() }, t('deleteYes')), back);
      case 'deleteSent':
        return h('section', { class: 'card stack' }, h('p', { role: 'status' }, t('deleteSent', v)), h('button', { type: 'button', class: 'btn secondary', onclick: () => set({ step: null }) }, '←'));
    }
  }

  const claim = (amount: number) =>
    act(async () => {
      const page = await api.claim(token);
      ref = { value: '', error: false, sent: false };
      set({ state: { phase: 'noted', page, notedAmount: amount } });
    });

  const sendRef = () => {
    if (!/^\d{4}$/.test(ref.value)) {
      ref.error = true;
      return render();
    }
    return act(async () => {
      await api.addReference(token, ref.value);
      ref = { ...ref, error: false, sent: true };
    });
  };

  const withPage = (fn: (p: PayPage) => PayPage) => {
    if (state.phase === 'ready' || state.phase === 'noted') state = { ...state, page: fn(state.page) };
  };
  const stop = () =>
    act(async () => {
      await api.setMessages(token, false);
      withPage((p) => ({ ...p, optedOut: true }));
      step = 'stopped';
    });
  const turnOn = () =>
    act(async () => {
      await api.setMessages(token, true);
      withPage((p) => ({ ...p, optedOut: false }));
      step = 'turnedOn';
    });
  const del = () =>
    act(async () => {
      await api.requestDeletion(token);
      withPage((p) => ({ ...p, deletionRequested: true }));
      step = 'deleteSent';
    });

  void load();
  return { reload: load };
}
