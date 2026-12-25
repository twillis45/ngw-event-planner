// THE DARK MONEY BANDS READ 3:1 AGAINST THE WELL (non-text marks, WCAG 1.4.11). a6bf7a532 dimmed the dark well's ink
// share 72/52 -> 40/24 and left 4 of 5 bands under 3:1 (moneyGraph spec check 7). The same relationship, from the tokens:
// a band is the ink mixed into the page at inkFrom + (inkTo - inkFrom) * k (neu-money.css), and the deepest band (k = 1)
// is the weakest. Measured against the page and against the well's own fill, so neither reading can slip under.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (ink, page, pct) => ink.map((v, i) => Math.round(v * pct / 100 + page[i] * (1 - pct / 100)));

describe('dark Money bands against the well (12/25/2026)', () => {
  const D = TOK.color.dark, W = TOK.well.dark;
  const ink = hex(D.ink), page = hex(D.page), well = hex(D.well);
  for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    it(`the band at k=${k} clears 3:1 on the page and on the well`, () => {
      const band = mix(ink, page, W.inkFrom + (W.inkTo - W.inkFrom) * k);
      expect(ratio(band, page)).toBeGreaterThanOrEqual(3);
      expect(ratio(band, well)).toBeGreaterThanOrEqual(3);
    });
  }
  it('still dimmer than the 72/52 slab the owner asked to dim (12/24), and still deepest at the bottom', () => {
    expect(W.inkFrom).toBeLessThan(72); expect(W.inkTo).toBeLessThan(52); expect(W.inkFrom).toBeGreaterThan(W.inkTo);
  });
});
