// ─── ONE SELECTED IDIOM, AND NO WELL IN A WELL (owner 12/24/2026 "do the fixes"; Opus + Fable neumorphism reviews; Glow A) ───
// The reviews found five selected looks: the rail's ring, the big list's ring + press, the small bar, a tab's press, and a raised cap
// (neu-guests.css, neu-day.css) that the !important recipe overrode with a SUNKEN key inside a SUNKEN track (a well in a well).
// The rule, in numbers a script can check:
//   1 a key that sits in a carved TRACK is selected by the same ring (--neu-sel-glow) on a flat face: --neu-sel-track = var(--neu-sel-glow), no press
//   2 the track keys are named once (neu-selected.css), are a subset of the BIG list (one source), and no other sheet writes a box-shadow for them
//   3 the small recipe (press + 3px bar) stays the ONLY other one, and is said to be so in the file
//   4 a Guests row under a reply filter is RAISED (the legend says "Raised = coming") and the group around it is not a second well in the room's well
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { rules } from '../scripts/selectedCensus.mjs';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const sel = read('neu-selected.css');
const BIG = sel.match(/\[data-neu\] :is\((.*?)\)\{ --neu-sel: var\(--neu-sel-big\); \}/);
const TRACK = sel.match(/\[data-neu\] :is\((.*?)\)\{ --neu-sel: var\(--neu-sel-track\); \}/);
const split = (s) => s.split(',').map((x) => x.trim());
const KEYS = ['.neu-g-seg > button', '.neu-af-seg > button', '.neu-bd-segb', '[data-neu-day-preview] > .picker > button', '.gk.gk-v2 .seg > button', '.neu-wv'];   // .neu-wv: Money's "The well / Line by line" tabs (owner 12/24/2026 "Go with recommendations on all five", item 4)

describe('a key in a carved track is selected by the ring on a flat face', () => {
  it('--neu-sel-track is the ring token itself (no third look), declared beside --neu-sel-big', () => {
    expect(sel).toContain('[data-neu]{ --neu-sel-track: var(--neu-sel-glow); }');
  });
  it('the track keys are named in ONE rule and every one is also in the BIG list (a ring control, one source)', () => {
    expect(BIG, 'the BIG rule').toBeTruthy(); expect(TRACK, 'the TRACK rule').toBeTruthy();
    const track = split(TRACK[1]), big = split(BIG[1]);
    for (const k of KEYS) { expect(track, 'track ' + k).toContain(k); expect(big, 'big ' + k).toContain(k); }
    expect(track.filter((k) => !big.includes(k)), 'a track key that is not a BIG key').toEqual([]);
  });
  it('the TRACK rule comes after the BIG rule (same specificity, later wins)', () => {
    expect(sel.indexOf('--neu-sel: var(--neu-sel-track)')).toBeGreaterThan(sel.indexOf('--neu-sel: var(--neu-sel-big)'));
  });
  it('no other sheet writes a box-shadow for a selected track key (the recipe owns it under ?neu=1; the classic skin keeps its own; a hand-rolled raised/pressed cap is the well in a well)', () => {
    const frag = [/\.neu-g-seg button/, /\.neu-af-seg button/, /\.neu-bd-segb/, /\.picker \.chip/, /\.gk\.gk-v2 \.seg button/, /\.neu-wv/];
    const bad = rules().filter((r) => r.file !== 'neu-selected.css' && r.neuScoped && frag.some((f) => f.test(r.sel)) && /(^|;|\s)box-shadow\s*:/.test(r.decls)).map((r) => r.file + ':' + r.line + ' ' + r.sel);
    expect(bad).toEqual([]);
  });
});

describe('Money\'s "The well / Line by line" tabs are a track like the others, not an exempt tab (owner 12/24/2026, item 4)', () => {
  const exc = JSON.parse(fs.readFileSync(path.join(__dirname, 'selectedExceptions.json'), 'utf8')).exceptions;
  const spec = fs.readFileSync(path.join(__dirname, '..', 'e2e', 'everySelectedIsOneRecipe.spec.mjs'), 'utf8');
  it('the role=tab exception says it does NOT cover .neu-wv (field "unless"), and the browser spec honors that field', () => {
    const tab = exc.find((e) => e.selector === '[role="tab"]');
    expect(tab, 'the role=tab entry').toBeTruthy();
    expect(tab.unless, 'unless').toBe('.neu-wv');
    expect(spec).toMatch(/x\.unless/);
  });
  it('the other exceptions are untouched (the bottom tab bar keeps its own)', () => {
    expect(exc.map((e) => e.selector)).toEqual(['[role="tab"]', '.shell-tab', '[role="switch"]', '[role="checkbox"]', '[data-sel-own]']);
  });
  it('no sheet gives .neu-wv a raised or pressed cap of its own (neu-money.css drew a raise-sm that the recipe overrides)', () => {
    const bad = rules().filter((r) => r.file !== 'neu-selected.css' && /\.neu-wv/.test(r.sel) && /(^|;|\s)box-shadow\s*:/.test(r.decls)).map((r) => r.file + ':' + r.line);
    expect(bad).toEqual([]);
  });
});

describe('the ring is the one look, small keys too (owner 12/28/2026, replacing "small = 3px bar")', () => {
  it('neu-selected.css assigns --neu-sel exactly three times (every button, the named keys, the track keys), each to the ring, never a bar', () => {
    const assigns = (sel.match(/--neu-sel:\s*[^;}]+/g) || []).map((a) => a.replace(/\s+/g, ''));
    expect(assigns).toEqual(['--neu-sel:var(--neu-sel-big)', '--neu-sel:var(--neu-sel-big)', '--neu-sel:var(--neu-sel-track)']);
    expect(sel).not.toMatch(/neu-sz-railMark|neu-c-bar\)/);
  });
});

describe('Guests rows under a reply filter: raised, in one well', () => {
  const css = read('neu-guest-rows.css');
  it('a coming row is raised from the existing raise token, a no-reply row is pressed in by the press token (the raise follows the reply)', () => {
    expect(css).toMatch(/\.neu-g-room\.is-rows \.row\.guest:has\(\.tok\.r-yes\)\{[^}]*box-shadow:var\(--neu-key-raised, var\(--neu-raise-sm\)\)/);
    expect(css).toMatch(/\.neu-g-room\.is-rows \.row\.guest:has\(\.tok\.r-pending\)\{[^}]*box-shadow:var\(--neu-press\)/);
  });
  it('the group inside the room is flat (the room is the one well)', () => {
    expect(css).toMatch(/\.neu-g-room\.is-rows \.grp\{[^}]*box-shadow:none/);
  });
});
