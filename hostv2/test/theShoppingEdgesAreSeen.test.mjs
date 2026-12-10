// A focus ring or selected edge in the shopping look must be SEEN: it uses accentInk, never accent
// (accent is the light: LEDs and glow; light accent is 3.0:1 on the plate). Owner, 12/10/2026.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8')).color;
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-shop.css'), 'utf8');
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('shopping focus and selected edges are seen in both themes', () => {
  for (const theme of ['dark', 'light']) {
    it(`${theme} accentInk clears 3:1 on the page and on a well`, () => {
      for (const g of ['page', 'well']) expect(ratio(TOK[theme].accentInk, TOK[theme][g])).toBeGreaterThanOrEqual(3);
    });
  }
  it('no outline, border or ring rule in neu-shop.css uses the bare accent light', () => {
    const bad = [];
    for (const rule of CSS.split('}')) {
      for (const decl of rule.split(';')) {
        if (/(outline|border|ring|box-shadow)/.test(decl) && /--neu-c-accent\)/.test(decl)) bad.push(decl.trim());
      }
    }
    expect(bad).toEqual([]);
  });
});
