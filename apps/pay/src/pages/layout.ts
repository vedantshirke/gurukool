/** What every parent page shares: the class header, the footer (stop messages · delete my data · language · brand). */
import type { Locale } from '../api';
import { h } from '../dom';
import { initials } from '../format';
import { LOCALES, type T } from '../i18n';

export function classHeader(cls: string, sub: string) {
  return h(
    'header',
    { class: 'class-head' },
    h('div', { class: 'badge', 'aria-hidden': 'true' }, initials(cls)),
    h('div', { class: 'class-text' }, h('h1', { class: 'class-name' }, cls), sub ? h('p', { class: 'muted small' }, sub) : null),
  );
}

export function footer(opts: {
  t: T;
  locale: Locale;
  branded: boolean;
  onStop?: () => void;
  /** "Stop messages", or "Turn messages back on" once they are off. */
  stopLabel?: string;
  onDelete?: () => void;
  onLocale: (l: Locale) => void;
}) {
  const { t } = opts;
  return h(
    'footer',
    { class: 'foot' },
    h(
      'div',
      { class: 'foot-links' },
      opts.onStop ? h('button', { type: 'button', class: 'link', onclick: opts.onStop }, opts.stopLabel ?? t('stopMessages')) : null,
      opts.onStop && opts.onDelete ? h('span', { 'aria-hidden': 'true', class: 'muted small' }, '·') : null,
      opts.onDelete ? h('button', { type: 'button', class: 'link', onclick: opts.onDelete }, t('deleteData')) : null,
      h('span', { class: 'spacer' }),
      opts.branded ? h('span', { class: 'muted small' }, t('madeWith')) : null,
    ),
    h(
      'nav',
      { class: 'langs', 'aria-label': t('language') },
      ...LOCALES.map((l) =>
        h(
          'button',
          { type: 'button', class: 'lang', lang: l.id, 'aria-pressed': l.id === opts.locale ? 'true' : 'false', onclick: () => opts.onLocale(l.id) },
          l.label,
        ),
      ),
    ),
  );
}

export function message(title: string, body: string, action?: HTMLElement) {
  return h('section', { class: 'card center' }, h('h2', { class: 'title' }, title), h('p', { class: 'muted' }, body), action ?? null);
}

export function setLang(locale: Locale) {
  document.documentElement.lang = locale;
}
