/** The site's colours are the app's tokens (UI rule "tokens only"); this fails when one drifts. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const here = join(__dirname, '..', '..');
const tokens = readFileSync(join(here, '..', 'mobile', 'src', 'theme', 'tokens.ts'), 'utf8');
const css = readFileSync(join(here, 'src', 'styles.css'), 'utf8');

describe('styles.css colours = apps/mobile tokens', () => {
  it('every --var matches its token', () => {
    const vars = [...css.matchAll(/--(\w+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1]!, m[2]!.toUpperCase()] as const);
    expect(vars.length).toBeGreaterThan(10);
    for (const [name, hex] of vars) {
      const m = new RegExp(`\\b${name}: '(#[0-9A-Fa-f]{6})'`).exec(tokens);
      expect(m, `token ${name}`).not.toBeNull();
      expect(m![1]!.toUpperCase(), name).toBe(hex);
    }
  });

  it('no other hex colours in the stylesheet (print white aside)', () => {
    const outside = css.replace(/:root \{[\s\S]*?\}/, '').match(/#[0-9A-Fa-f]{6}/g) ?? [];
    expect(outside.filter((c) => !['#FFFFFF', '#DAD5C9'].includes(c.toUpperCase()))).toEqual([]);
  });
});
