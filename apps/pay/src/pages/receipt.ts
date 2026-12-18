/** P03 — the parent's receipt (spec 102). "Download PDF" is the browser's print, with a print stylesheet. */
import { ApiError, type Api, type Locale, type ReceiptPage } from '../api';
import { h, mount } from '../dom';
import { dayLabel, formatRupees, monthsLabel } from '../format';
import { translator, type Key } from '../i18n';
import { classHeader, footer, message, setLang } from './layout';

export function receiptPage(root: HTMLElement, api: Api, token: string, forced?: Locale) {
  let locale: Locale = forced ?? 'en';
  let chosen = !!forced;
  let data: ReceiptPage | null = null;
  let phase: 'loading' | 'notFound' | 'error' | 'ready' = 'loading';
  let offline = false;

  async function load() {
    phase = 'loading';
    render();
    try {
      data = await api.receiptPage(token);
      phase = data ? 'ready' : 'notFound';
      if (data && !chosen) locale = data.locale;
    } catch (e) {
      phase = 'error';
      offline = e instanceof ApiError && e.offline;
    }
    render();
  }

  function render() {
    const t = translator(locale);
    setLang(locale);
    const onLocale = (l: Locale) => ((locale = l), (chosen = true), render());
    if (phase === 'loading') return mount(root, h('main', { class: 'page' }, h('div', { class: 'skeleton', 'aria-label': t('loading') })));
    if (phase === 'notFound') return mount(root, h('main', { class: 'page' }, message(t('notFoundTitle'), t('notFoundBody'))), footer({ t, locale, branded: true, onLocale }));
    if (phase === 'error' || !data)
      return mount(
        root,
        h('main', { class: 'page' }, message(offline ? t('offline') : t('failed'), '', h('button', { type: 'button', class: 'btn secondary', onclick: () => void load() }, t('retry')))),
        footer({ t, locale, branded: true, onLocale }),
      );
    const r = data;
    const row = (label: string, value: string) => h('div', { class: 'kv' }, h('dt', { class: 'muted' }, label), h('dd', {}, value));
    const card = h(
      'section',
      { class: 'card receipt', 'aria-label': t('receiptNo', { no: r.receiptNo }) },
      h('div', { class: 'receipt-head' }, classHeader(r.class, r.town ?? ''), h('span', { class: 'chip paid' }, t('paid'))),
      h('hr', {}),
      h('p', { class: 'overline' }, t('receiptNo', { no: r.receiptNo })),
      h(
        'dl',
        { class: 'kvs' },
        row(t('student'), r.student),
        row(t('batch'), r.batch),
        row(t('for'), monthsLabel([r.period], locale)),
        row(t('paidOn'), `${dayLabel(r.receivedOn, locale)}, ${t(`method_${r.method}` as Key)}`),
        r.utrLast4 ? row(t('reference'), `••••${r.utrLast4}`) : null,
      ),
      h('hr', { class: 'dashed' }),
      h('div', { class: 'kv total' }, h('dt', {}, t('amountReceived')), h('dd', { class: 'amount-sm' }, formatRupees(r.amount))),
      r.branded ? h('p', { class: 'muted tiny center-text' }, `${t('madeWith')} · anveshlabs.com`) : null,
    );
    mount(
      root,
      h('main', { class: 'page' }, card, h('button', { type: 'button', class: 'btn secondary no-print', onclick: () => window.print() }, t('download'))),
      footer({
        t,
        locale,
        branded: r.branded,
        // Stop / delete live on the student's pay page (same token holder).
        onStop: () => location.assign(`/f/${r.payToken}#stop`),
        onDelete: () => location.assign(`/f/${r.payToken}#delete`),
        onLocale,
      }),
    );
  }

  void load();
  return { reload: load };
}
