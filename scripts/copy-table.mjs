#!/usr/bin/env node
// Prints (or, with --write <spec.md>, injects) a key | en | mr | hi table for the given i18n key prefixes.
// Usage: node scripts/copy-table.mjs [--write specs/001-onboarding/spec.md] onboarding common.weekdays
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const wi = args.indexOf('--write');
const target = wi >= 0 ? args.splice(wi, 2)[1] : null;
const load = (l) => JSON.parse(readFileSync(new URL(`../apps/mobile/src/i18n/locales/${l}.json`, import.meta.url)));
const [en, mr, hi] = ['en', 'mr', 'hi'].map(load);
const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const get = (o, key) => key.split('.').reduce((a, k) => a?.[k], o);
const cell = (s) => String(s ?? '⚠ missing').replaceAll('|', '\\|').replaceAll('\n', ' ');
const rows = flat(en).filter(([k]) => args.some((p) => k === p || k.startsWith(`${p}.`)));
const table = ['| key | en | mr | hi |', '|---|---|---|---|', ...rows.map(([k, v]) => `| \`${k}\` | ${cell(v)} | ${cell(get(mr, k))} | ${cell(get(hi, k))} |`)].join('\n');
if (!target) console.log(table);
else {
  const s = readFileSync(target, 'utf8');
  const out = s.replace(/<!-- copy-table:start -->[\s\S]*<!-- copy-table:end -->/, `<!-- copy-table:start -->\n${table}\n<!-- copy-table:end -->`);
  writeFileSync(target, out);
  console.log(`${rows.length} rows → ${target}`);
}
