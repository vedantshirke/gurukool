import { describe, expect, it } from 'vitest';

import { checkTemplate, EDITABLE_TEMPLATES, messageLocaleOf, renderMessage, sampleVars, templatePlaceholders } from './messages';

describe('editable templates (spec 005)', () => {
  it('placeholders come from the default English text', () => {
    expect(templatePlaceholders('feeDue')).toEqual(['class', 'student', 'amount', 'month', 'link']);
    expect(templatePlaceholders('holiday')).toEqual(['dates', 'batches', 'resume', 'class']);
    expect(templatePlaceholders('absent')).toEqual(['student', 'batch', 'day', 'date', 'class']);
    expect(EDITABLE_TEMPLATES).toHaveLength(6);
  });

  it('checkTemplate: empty, unknown words, fee messages keep {link}, length', () => {
    expect(checkTemplate('feeDue', 'Hi {student}, {amount} please. {link}').ok).toBe(true);
    expect(checkTemplate('feeDue', '  ')).toMatchObject({ empty: true, ok: false });
    expect(checkTemplate('feeDue', 'Hi {studnt} {amont} {link} {amont}').unknown).toEqual(['{studnt}', '{amont}']);
    expect(checkTemplate('feeDue', 'Hi {student}')).toMatchObject({ missingLink: true, ok: false });
    expect(checkTemplate('receipt', 'Got {amount}, thanks! — {class}').ok).toBe(true); // receipt link is optional
    expect(checkTemplate('holiday', 'x'.repeat(601))).toMatchObject({ tooLong: true, ok: false });
    // Words the message doesn't use are unknown even if another message uses them.
    expect(checkTemplate('holiday', '{amount}').unknown).toEqual(['{amount}']);
  });

  it("renderMessage uses the tutor's override for that language only", () => {
    const vars = { class: "Sunita's Classes", student: 'Om', amount: '₹1,200', month: 'November', link: 'L' };
    const overrides = { mr: { feeDue: 'नमस्कार {student}, {amount} — {link}' } };
    expect(renderMessage('feeDue', 'mr', vars, overrides)).toBe('नमस्कार Om, ₹1,200 — L');
    expect(renderMessage('feeDue', 'en', vars, overrides)).toContain('A gentle reminder from');
    // Without a UPI ID the override's link line goes too.
    expect(renderMessage('feeDue', 'mr', { ...vars, link: undefined }, { mr: { feeDue: 'नमस्कार {student}\n{link}' } })).toBe('नमस्कार Om');
  });

  it('messageLocaleOf falls back to the app language', () => {
    expect(messageLocaleOf({ locale: 'en' })).toBe('en');
    expect(messageLocaleOf({ locale: 'en', messageLocale: 'mr' })).toBe('mr');
  });

  it('sample values render every editable message without leftover words', () => {
    for (const kind of EDITABLE_TEMPLATES) {
      for (const locale of ['en', 'mr', 'hi'] as const) {
        expect(renderMessage(kind, locale, sampleVars(locale, "Sunita's Classes"))).not.toMatch(/\{\w+\}/);
      }
    }
  });
});
