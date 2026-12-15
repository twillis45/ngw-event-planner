// The headline's size is one continuous fit (src/askSize.js), not steps: monotone non-increasing in the label's length at a fixed
// column, never below the count-role floor or above today's size, and one more character never moves it by more than 1/n of itself
// (and so never by a visible jump). Reads EVERY playbook task label (the data folder holds 937; the owner counted 858).
import { it as test, expect } from 'vitest';
import TOK from '../src/neuTokens.json';
import { askFitSize, ASK_FLOOR } from '../src/askSize.js';

const files = import.meta.glob('../../src/lib/playbooks/data/*.js', { eager: true });
const LABELS = Object.values(files).flatMap((m) => ((m.default && m.default.tasks) || []).map((t) => t.label)).filter((l) => typeof l === 'string');
const COLUMNS = [{ name: '390', width: 350, vh: 844, ceil: 36 }, { name: '360', width: 320, vh: 740, ceil: 36 }, { name: '820', width: 640, vh: 1180, ceil: 46 }, { name: '1440', width: 570, vh: 900, ceil: 46 }, { name: '1280', width: 570, vh: 720, ceil: 46 }];

test('the floor is the count role (20px) and there are labels to read', () => {
  expect(ASK_FLOOR).toBe(TOK.type.count); expect(ASK_FLOOR).toBe(20);
  expect(LABELS.length).toBeGreaterThanOrEqual(858);
});

for (const c of COLUMNS) {
  test(`at ${c.name} wide the size never grows with length, stays in [20, today's], and a character moves it at most 1/n`, () => {
    let prev = Infinity;
    for (let n = 1; n <= 450; n++) {
      const s = askFitSize({ n, ...c });
      expect(s, 'n=' + n).toBeLessThanOrEqual(prev + 1e-9); expect(s).toBeGreaterThanOrEqual(ASK_FLOOR); expect(s).toBeLessThanOrEqual(c.ceil);
      if (n > 1 && prev > ASK_FLOOR && prev < Infinity) expect((prev - s) / prev, 'one character at n=' + n).toBeLessThanOrEqual(1 / n + 1e-9);
      prev = s;
    }
  });
  test(`at ${c.name} wide every label gets a size, monotone by length`, () => {
    const by = [...LABELS].sort((a, b) => a.length - b.length); let prev = Infinity;
    for (const l of by) { const s = askFitSize({ n: l.length, ...c }); expect(Number.isFinite(s)).toBe(true); expect(s).toBeLessThanOrEqual(prev + 1e-9); prev = s; }
  });
}

test('a label that fits at today’s size keeps it: 41 characters at 1440 is not cut', () => {
  const c = COLUMNS.find((x) => x.name === '1440');
  expect(askFitSize({ n: 41, ...c })).toBe(c.ceil);
  expect(askFitSize({ n: 91, ...c })).toBe(c.ceil);
});

test('with less room above the bar the size only ever goes down', () => {
  const c = COLUMNS[0];
  for (const n of [60, 120, 242, 442]) expect(askFitSize({ n, ...c, avail: 150 })).toBeLessThanOrEqual(askFitSize({ n, ...c }));
});
