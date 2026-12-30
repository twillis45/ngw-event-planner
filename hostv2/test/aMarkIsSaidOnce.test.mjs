// ONE RULE PER STATUS MARK (neu-dot.css; REVIEW-marks "selector lists are written twice", 12/29/2026). A selector that shows a status is listed in
// its state's rule, with color, carve, glyph and size together, and nowhere else in the file: a second listing is a second copy that can disagree.
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/neu-dot.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// the flat rules only (the forced-colors block nests, and paints no status)
const rules = [...css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, sel, body]) => ({ sels: sel.split(/,(?![^()]*\))/).map((s) => s.trim()), body }));
const paints = (r) => /background-color:var\(--neu-dot-(done|needs|now|open)\)/.test(r.body);

describe('neu-dot.css lists each status selector once', () => {
  const status = rules.filter((r) => paints(r) && /--neu-dot-mark-size/.test(r.body));
  test('there is a rule for every state (done, needs, late, now, open)', () => {
    expect(status).toHaveLength(5);
  });
  test('no status selector is painted a second time', () => {
    const count = new Map();
    for (const r of rules.filter(paints)) for (const s of r.sels) count.set(s, (count.get(s) || 0) + 1);
    const twice = status.flatMap((r) => r.sels).filter((s) => count.get(s) > 1);
    expect([...new Set(twice)]).toEqual([]);
  });
  test('no selector names a mark this shell does not draw', () => {
    expect(css).not.toContain('neu-vpd-mark');
  });
});
