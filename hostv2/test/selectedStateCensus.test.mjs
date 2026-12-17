// ─── EVERY SELECTED CONTROL IS BUILT BY ONE RECIPE: THE STATIC CENSUS (owner 12/16/2026) ───
// The recipe is src/neu-selected.css (--neu-sel). A selected-state CSS rule written by hand anywhere else is grandfathered in
// test/selectedBaseline.json, per file, and the number can only fall: a new hand-rolled rule (say `.mini[aria-pressed=true]{background:x}`)
// fails here, naming the file. Paying one down: node scripts/selectedCensus.mjs --write (it refuses to raise a count).
// Browser half: e2e/everySelectedIsOneRecipe.spec.mjs. Red-proof: add the line above to any src/*.css and watch this fail.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { rules, classify, counts, handRolled, parseCss, BASELINE, EXCEPTIONS, RECIPE_FILE, SRC } from '../scripts/selectedCensus.mjs';
import path from 'node:path';

const cls = classify(rules());
const now = handRolled(cls);
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));

describe('selected state: one recipe, hand-rolled rules only fall', () => {
  it('(premise) the recipe exists, is imported, and the census finds rules to count', () => {
    expect(fs.existsSync(path.join(SRC, RECIPE_FILE))).toBe(true);
    expect(fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8')).toContain("@import './neu-selected.css'");
    expect(fs.readFileSync(path.join(SRC, RECIPE_FILE), 'utf8')).toContain('--neu-sel');
    expect(cls.length).toBeGreaterThan(100);
    expect(Object.values(base).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
  it('(premise) every exception names a selector and a reason', () => {
    for (const e of JSON.parse(fs.readFileSync(EXCEPTIONS, 'utf8')).exceptions) { expect(e.selector, JSON.stringify(e)).toBeTruthy(); expect((e.reason || '').length, e.selector).toBeGreaterThan(20); }
  });
  it('no file writes more hand-rolled selected rules than today, and no new file starts', () => {
    const over = Object.entries(now).filter(([f, n]) => n > (base[f] || 0)).map(([f, n]) => f + ' ' + (base[f] || 0) + ' -> ' + n);
    expect(over, 'home: src/neu-selected.css (--neu-sel); route the control through it instead of styling its own selected state').toEqual([]);
  });
});

// THE CENSUS'S EDGES (owner 12/16/2026): it must not count what is not a selected state, and must still catch a real hand-rolled rule.
// Fed CSS text through the same parser as the real files, so each case below is the rule a future author could write.
const counted = (css) => classify(parseCss('neu-probe.css', css), []).length;
describe('selected state census: what it counts and what it does not', () => {
  it('still counts a real hand-rolled selected rule (red-proof: these are the shapes the census exists to catch)', () => {
    expect(counted('.mini[aria-pressed="true"]{background:#f00}')).toBe(1);
    expect(counted('[data-neu] .opt.on{background:red}')).toBe(1);
    expect(counted('[data-neu] .opt.on{box-shadow:var(--neu-press)}')).toBe(1);
    expect(counted('[data-neu] .opt.on::after{background:var(--neu-c-accent)}')).toBe(1);
    // a :not() beside the real hook does not hide it
    expect(counted('[data-neu] .opt:not(.dim).sel{background:red}')).toBe(1);
    expect(counted('[data-neu] .opt:not(.on)[aria-pressed="true"]{background:red}')).toBe(1);
  });
  it('does not count a rule for the UNSELECTED state: a hook inside :not() (.srail-row:not(.on):active is a press, not a selection)', () => {
    expect(counted('[data-neu] .srail-row:not(.on):active{box-shadow:var(--neu-press) !important}')).toBe(0);
    expect(counted('[data-neu] .row:not(.on, [data-yp-sel], :has(.x.on)) .i{color:red}')).toBe(0);
  });
  it('does not count a status light: the bead paint on an element that merely carries .on (.seat.on::after, .neu-fl-dot.is-on)', () => {
    const bead = '{ background-color:var(--neu-dot-done) !important; background-image:var(--neu-dot-bead) !important; box-shadow:var(--neu-dot-done-shadow) !important; }';
    expect(counted('[data-neu] .gk.gk-v2 .seats .seat.on::after' + bead)).toBe(0);
    expect(counted('[data-neu] .neu-fl-dot.is-on' + bead)).toBe(0);
    expect(counted('[data-neu] .vcard.open .vc-statuspick button.vc-pill:has(~ button.vc-pill[aria-pressed="true"])::before' + bead)).toBe(0);
    // the same selector painting a fill is a selected look and counts
    expect(counted('[data-neu] .seat.on::after{background-color:var(--neu-dot-done)}')).toBe(1);
  });
  it('the four rules the dot and motion work added are in the source and are not counted', () => {
    const all = Object.fromEntries(fs.readdirSync(SRC).filter((f) => /^neu-(dot|states)\.css$/.test(f)).map((f) => [f, cls.filter((r) => r.file === f).map((r) => r.sel).join('\n')]));
    const src = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
    for (const [f, sel] of [['neu-dot.css', '.seat.on::after'], ['neu-dot.css', '.neu-fl-dot.is-on'], ['neu-dot.css', 'button.vc-pill:has(~ button.vc-pill[aria-pressed="true"])::before'], ['neu-states.css', '.srail-row:not(.on):active']]) {
      expect(src(f), f + ' has ' + sel).toContain(sel);
      expect(all[f], f + ' counts ' + sel).not.toContain(sel);
    }
  });
});

