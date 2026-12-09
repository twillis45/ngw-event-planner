// ─── THE DEPTH LOOK, PHASE 4: THE SECTIONS (owner 12/9/2026) ─────────────────
// Guests & invite, Food and the trip wear the surface system behind ?neu=1.
// neu-sections.css must reach each section's real surfaces, build every shadow
// from the tokens (never a color literal), and the lodging cockpit, which is its
// own page outside the shell's [data-neu] root, must carry the flag itself.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve(__dirname, '../src');
const raw = fs.readFileSync(path.join(src, 'neu-sections.css'), 'utf8');
const css = raw.replace(/\/\*[\s\S]*?\*\//g, '');
const has = (sel) => css.includes(sel);

describe('neu-sections.css covers the three sections', () => {
  it('guests & invite: the kit list, its rows, the one button, and the invite sheet', () => {
    for (const sel of [
      '[data-neu] .gk.gk-v2 .grp', '[data-neu] .gk.gk-v2 .row.guest', '[data-neu] .gk.gk-v2 .primary',
      '[data-neu] .gk.gk-v2 .seg button[aria-pressed="true"]', '[data-neu] .gk.gk-v2 .gk-sheet',
      '[data-neu] .gk.gk-v2 .lk-tile', '[data-neu] .ivd-pv', '[data-neu] .ivd-col.on', '[data-neu] .ivd-foot .cta',
    ]) expect(has(sel), sel).toBe(true);
  });
  it('food: open rows raised, bought pressed in, the stepper keys, the total carved', () => {
    for (const sel of [
      '[data-neu] .frow.food-row{', '[data-neu] .frow.food-row.got', '[data-neu] .fo-stepper',
      '[data-neu] .fo-stepper button', '[data-neu] .ftotal-r[data-shop-bar]',
    ]) expect(has(sel), sel).toBe(true);
  });
  it('the trip: days, rides, stays and the lodging cockpit', () => {
    for (const sel of [
      '[data-neu] .trip-card', '[data-neu] .meal-seg[aria-checked="true"]',
      '[data-neu] .frow:has(> .tag[class*="ride-"])', '[data-neu] .stay-row',
      '[data-neu] .lc-step.is-done', '[data-neu] .lc-step.is-on', '[data-neu] .lc-field',
    ]) expect(has(sel), sel).toBe(true);
  });
});

describe('neu-sections.css builds depth from tokens only', () => {
  it('has no color literals: no #hex, rgb(, hsl(', () => {
    expect(css.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
    expect(css.match(/\b(rgba?|hsla?)\(/g)).toBeNull();
  });
  it('keeps the invite card itself untouched: no rule styles .lk-card or .pvframe', () => {
    expect(/\.lk-card|\.pvframe/.test(css)).toBe(false);
  });
  it('lights at most one thing per section (the lit ring appears only on the one action)', () => {
    const lit = css.split('}').filter((r) => r.includes('--neu-lit-ring')).map((r) => r.split('{')[0].trim());
    expect(lit.every((s) => /\.primary|\.ivd-foot \.cta|\.lc-step\.is-on/.test(s))).toBe(true);
  });
});

describe('the lodging cockpit, its own page, carries the flag on its frame', () => {
  it('reads ?neu=1 and sets data-neu on the frame', () => {
    const jsx = fs.readFileSync(path.join(src, 'LodgingCockpit.jsx'), 'utf8');
    expect(jsx).toMatch(/import '\.\/neu\.css';/);
    expect(jsx).toMatch(/neuOn\(window\.location\.search\)/);
    expect(jsx).toMatch(/data-neu=\{neuFrame\(\)\}/);
  });
});
