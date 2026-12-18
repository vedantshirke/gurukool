/** pay.anveshlabs.com (spec 102): /f/<payToken> → P01/P02, /r/<receiptToken> → P03; anything else → "not valid". */
import './styles.css';

import { createApi, type Api } from './api';
import { h, mount } from './dom';
import { translator } from './i18n';
import { message } from './pages/layout';
import { payPage } from './pages/pay';
import { receiptPage } from './pages/receipt';

export function start(root: HTMLElement, path: string, api: Api, hash = '') {
  const m = /^\/(f|r)\/([A-Za-z0-9]{12})\/?$/.exec(path);
  if (!m) {
    const t = translator('en');
    return mount(root, h('main', { class: 'page' }, message(t('notFoundTitle'), t('notFoundBody'))));
  }
  if (m[1] === 'r') return receiptPage(root, api, m[2]!);
  // A receipt's footer links here with #stop or #delete to open that step.
  const step = hash === '#stop' ? 'stop' : hash === '#delete' ? 'delete' : undefined;
  return payPage(root, api, m[2]!, { step });
}

const root = typeof document !== 'undefined' ? document.getElementById('app') : null;
if (root && import.meta.env.MODE !== 'test') {
  const api = createApi(import.meta.env.VITE_SUPABASE_URL ?? '', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '');
  start(root, location.pathname, api, location.hash);
}
