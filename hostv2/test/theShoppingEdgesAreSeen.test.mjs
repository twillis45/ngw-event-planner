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
    it(`${theme} focus clears 3:1 on the page and on a well`, () => {
      // what is seen: the ring's 1px outer edge where the theme has one (light; owner 12/28/2026, focusRingEdge.js), else the ring
      const { focusEdge } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
      for (const g of ['page', 'well']) expect(ratio(TOK[theme][focusEdge?.[theme] || 'focus'], TOK[theme][g])).toBeGreaterThanOrEqual(3);
    });
  }
  it('every focus ring and selected edge rule in neu-shop.css uses var(--neu-c-focus) and no other color', () => {
    const bad = [];
    const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{'));
    for (const [sel, body] of rules) {
      if (!body) continue;
      const seeing = /:focus|aria-(checked|pressed|selected)|\.(on|sel|picked|is-on)\b/.test(sel);
      for (const decl of body.split(';')) {
        const edge = /^\s*outline\s*:/.test(decl) || /inset 0 0 0 \d+px/.test(decl) || (seeing && /^\s*border(-color)?\s*:/.test(decl));
        if (edge && !/var\(--neu-c-focus\)/.test(decl) && !/(none|transparent)/.test(decl)) bad.push(sel.trim() + ' { ' + decl.trim());
        if (/(outline|border|box-shadow)/.test(decl) && /--neu-c-accent(-ink)?\)/.test(decl)) bad.push(sel.trim() + ' { ' + decl.trim());
      }
    }
    expect(bad).toEqual([]);
  });
  it('the calm button focus ring in neu.css is the focus token, not the accent light', () => {
    const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
    const m = NEU.match(/\.neu-calm-go:focus-visible\{[^}]*\}/);
    expect(m, '.neu-calm-go:focus-visible rule exists').toBeTruthy();
    expect(m[0]).toMatch(/var\(--neu-c-focus\)/);
    expect(m[0]).not.toMatch(/--neu-c-accent/);
  });
});
