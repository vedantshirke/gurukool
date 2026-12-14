/// <reference types="node" />
/**
 * Every screen the tests route to, and every debug-menu jump, must exist as a real route file in src/app — the test
 * router has its own map, so a missing file (G32 Help, found in the 005 web pass) would otherwise only show on a phone.
 */
import fs from 'fs';
import path from 'path';

import screens from '@/debug/screens.json';

import { ROUTES } from '../renderApp';

const APP = path.join(__dirname, '../../app');
const fileFor = (route: string) => [`${route}.tsx`, `${route}/index.tsx`].map((f) => path.join(APP, f)).find((f) => fs.existsSync(f));

/** Resolves a URL like "/student/s1" or "/attendance" to a route file, trying groups and [param] folders. */
function resolve(url: string, dir = APP): boolean {
  const [head, ...rest] = url.split('/').filter(Boolean);
  if (head === undefined) return fs.existsSync(path.join(dir, 'index.tsx'));
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const name = e.name.replace(/\.tsx$/, '');
    if (e.isDirectory() && /^\(.+\)$/.test(e.name) && resolve(url, path.join(dir, e.name))) return true;
    const matches = name === head || /^\[.+\]$/.test(name);
    if (!matches) continue;
    if (e.isDirectory() && resolve(rest.join('/'), path.join(dir, e.name))) return true;
    if (e.isFile() && e.name.endsWith('.tsx') && rest.length === 0) return true;
  }
  return false;
}

it('every test route has a route file', () => {
  const missing = Object.keys(ROUTES).filter((r) => !fileFor(r));
  expect(missing).toEqual([]);
});

it('every debug-menu jump resolves to a route file', () => {
  const missing = (screens as { id: string; route?: string }[]).filter((s) => s.route && !resolve(s.route.split('?')[0]!)).map((s) => `${s.id} ${s.route}`);
  expect(missing).toEqual([]);
});
