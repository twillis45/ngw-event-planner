// The Next step headline is the step's label, word for word, set at a size that steps down with its length
// (src/askSize.js; owner 12/15/2026, "just deal with the size"). This reads EVERY playbook task label.
// e2e/heroHeadlineFitsItsCard.spec.mjs measures the turkey step in a browser; this proves the rule over all of them.
import { it as test, expect } from 'vitest';
import TOK from '../src/neuTokens.json';
import { ASK_TIERS, askTier, askSizePx, askSizeProps } from '../src/askSize.js';

const files = import.meta.glob('../../src/lib/playbooks/data/*.js', { eager: true });
const LABELS = Object.values(files).flatMap((m) => ((m.default && m.default.tasks) || []).map((t) => t.label)).filter((l) => typeof l === 'string');

// Today's smallest display size for the headline anywhere is 34px (clamp(34px, ...)), 36px at 390 wide: tier 0 is never smaller than this.
const TODAY_MIN = 34;
const sizeOf = (text) => askSizePx(askTier(text)) || TODAY_MIN;

test('there are playbook labels to read (the owner counted 858; the data folder holds 937 task labels)', () => {
  expect(LABELS.length).toBeGreaterThanOrEqual(858);
});

test('every label gets a tier, and every tier but today’s has a token size', () => {
  for (const l of LABELS) { const t = askTier(l); expect(t, l.slice(0, 40)).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(ASK_TIERS.length); }
  ASK_TIERS.slice(1).forEach(([, key]) => expect(TOK.type[key], key).toBeGreaterThan(0));
});

test('the size never grows with length, and never goes below the readable floor (the count token, 20px)', () => {
  const byLength = [...LABELS].sort((a, b) => a.length - b.length);
  let prev = Infinity;
  for (const l of byLength) { const s = sizeOf(l); expect(s, l.length + ' chars').toBeLessThanOrEqual(prev); expect(s).toBeGreaterThanOrEqual(TOK.type.count); prev = s; }
  const sizes = [...new Set(byLength.map(sizeOf))];
  expect(sizes.length, 'every tier is used by some label').toBe(ASK_TIERS.length);
  expect(askTier('x'.repeat(40))).toBe(0); expect(askTier('x'.repeat(41))).toBe(1);
  expect(askTier('x'.repeat(90))).toBe(1); expect(askTier('x'.repeat(91))).toBe(2);
  expect(askTier('x'.repeat(160))).toBe(2); expect(askTier('x'.repeat(161))).toBe(3);
});

// Lines at 390 wide: the column is 350px. The factor is calibrated on the real turkey step in the browser, not guessed
// (bold sans, 0.56em per character; word wrap costs about a tenth more).
const estimate = (len, px) => { const perLine = Math.floor(350 / (0.56 * px * 1.1)); const lines = Math.ceil(len / perLine); return { lines, h: lines * px * 1.08 }; };
const VH = 844;

test('at 390x844 every label’s headline is at most 4 lines or 30% of the screen, but the few longest, which stay under 45%', () => {
  const over = LABELS.map((l) => ({ len: l.length, ...estimate(l.length, sizeOf(l)) })).filter((e) => e.lines > 4 && e.h > 0.3 * VH);
  for (const e of over) { expect(e.len, 'only the longest labels may pass 30%').toBeGreaterThan(300); expect(e.h).toBeLessThanOrEqual(0.45 * VH); }
  expect(over.length, 'a handful, not a class').toBeLessThanOrEqual(Math.ceil(LABELS.length * 0.02));
});

test('the longest 20 labels fit the budget with the tiers and do not without them (the red proof, in numbers)', () => {
  const longest = [...LABELS].sort((a, b) => b.length - a.length).slice(0, 20);
  const without = longest.filter((l) => { const e = estimate(l.length, TODAY_MIN + 2); return e.lines > 4 && e.h > 0.3 * VH; });
  expect(without.length, 'untiered, every one of the longest 20 blows the budget').toBe(20);
});

test('askSizeProps sets the tier and never touches the text', () => {
  const p = askSizeProps('Buy the turkey: ' + 'x'.repeat(225));
  expect(p['data-ask-tier']).toBe(3);
  const el = { style: { calls: [], setProperty(...a) { this.calls.push(a); }, removeProperty() {} } };
  p.ref(el);
  expect(el.style.calls).toEqual([['font-size', TOK.type.count + 'px', 'important']]);
  expect(askSizeProps('Add a date?')['data-ask-tier']).toBe(0);
});
