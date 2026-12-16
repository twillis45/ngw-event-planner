// ─── EVERY SELECTED CONTROL IS BUILT BY ONE RECIPE: THE STATIC CENSUS (owner 12/16/2026) ───
// The recipe is src/neu-selected.css (--neu-sel). A selected-state CSS rule written by hand anywhere else is grandfathered in
// test/selectedBaseline.json, per file, and the number can only fall: a new hand-rolled rule (say `.mini[aria-pressed=true]{background:x}`)
// fails here, naming the file. Paying one down: node scripts/selectedCensus.mjs --write (it refuses to raise a count).
// Browser half: e2e/everySelectedIsOneRecipe.spec.mjs. Red-proof: add the line above to any src/*.css and watch this fail.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { rules, classify, counts, handRolled, BASELINE, EXCEPTIONS, RECIPE_FILE, SRC } from '../scripts/selectedCensus.mjs';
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
