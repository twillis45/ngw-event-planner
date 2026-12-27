// A STATUS LIGHT IS THE ONE DOT (owner 12/15/2026: "some amber dots don't match across app. make sure we are tokenizing and dots are consistent.").
// A rule that gives an element the flat status glow (or paints the LED on a lit key) draws a light; src/neu-dot.css must paint that same element from
// the dot recipe. e2e/everyDotIsTheOneDot.spec.mjs measures the lights a run reaches; this reads every rule, so a light on a
// screen no run opens is checked too (12/27/2026: the lit keys' LEDs and the hiring lights stayed flat until that run first reached their pages).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const bare = (s) => s.trim().replace(/^(\[data-neu\])+\s*/, '').replace(/\s+/g, ' ').trim();
const split = (list) => { const out = []; let depth = 0, cur = ''; for (const c of list) { if (c === '(') depth++; if (c === ')') depth--; if (c === ',' && !depth) { out.push(cur); cur = ''; } else cur += c; } return [...out, cur].map(bare).filter(Boolean); };
const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sels: split(m[1]), body: m[2] }));

const painted = {};
// neu-dot may paint a light only while it is lit: the same selector narrowed by one of these still covers it.
const NARROW = /:not\(:disabled\)|:not\(\.is-off\)/g;
const wide = (s) => s.replace(NARROW, '');
for (const r of rules(read('neu-dot.css'))) { const tone = /background-color:\s*var\(--neu-dot-([a-z]+)\)/.exec(r.body); if (tone) for (const s of r.sels) { painted[s] = tone[1]; painted[wide(s)] = painted[wide(s)] || tone[1]; } }

// Not dots: shapes that wear the glow but are not a small round status light.
const NOT_DOTS = new Set([
  '.vcard.open .neu-vc-bar > span',              // a progress bar
  '.neu-iv-dot.is-on',                            // the invite's page marker, a 22px pill
  '.vd-reply-row input[type="checkbox"]:checked', // a checkbox
  '.neu-bd-knob',                                  // the budget dial's grip: its color follows the dial's lean (neu-money.css)
  '.neu-rail-b.is-done .neu-rail-dot::before',     // the calendar rail's bead: structure (e2e/dotSurfaces.mjs says the same)
]);

// A light another selector already paints, on the same element, in the tone its data says. Naming it again made neu-dot outrank that tone
// (the owed vendor's pill turned green); e2e/everyLightKeepsItsTone reads the painted tone.
const COVERED = {
  '.vcard.open .vc-sub .vc-pill.good::before': 'button.vc-pill[data-vstate="done"]::before',
  '.vcard.open .vc-sub .vc-pill.mid::before': '.vcard .vc-sub .vc-pill.mid::before',
};
const lights = [];
for (const f of fs.readdirSync(SRC).filter((n) => /^neu.*\.css$/.test(n) && n !== 'neu-dot.css')) {
  for (const r of rules(read(f))) {
    const glow = /box-shadow:\s*var\(--neu-glow-(now|done)\)/.exec(r.body);
    const lit = /width:\s*var\(--neu-led-size/.test(r.body) && /background:\s*var\(--neu-c-accent\)/.test(r.body);
    if (!glow && !lit) continue;
    for (const s of r.sels) if (!NOT_DOTS.has(s)) lights.push({ f, s, tone: glow ? glow[1] : 'now' });
  }
}

describe('every status light is painted by the dot recipe', () => {
  it('finds the lights it is meant to read', () => { expect(lights.length).toBeGreaterThan(20); });
  it('each one is painted by neu-dot.css (which says its state)', () => {
    expect(lights.filter((l) => !painted[COVERED[l.s] || l.s] && !painted[wide(l.s)]).map((l) => `${l.f}: ${l.s} (${l.tone}, neu-dot: ${painted[wide(l.s)] || 'none'})`)).toEqual([]);
  });
  it('a light that has an unlit look keeps it: the recipe is !important, so it leaves the unlit state out', () => {
    const sels = rules(read('neu-dot.css')).flatMap((r) => r.sels);
    const unlit = fs.readdirSync(SRC).filter((n) => /^neu.*\.css$/.test(n) && n !== 'neu-dot.css').flatMap((f) => rules(read(f)).flatMap((r) => r.sels));
    const clobbered = unlit.flatMap((u) => {
      if (/:disabled::before$/.test(u)) return sels.includes(u.replace(':disabled::before', '::before')) ? [u] : [];
      if (/\.is-off$/.test(u)) return sels.includes(u.replace('.is-off', '')) ? [u] : [];
      return [];
    });
    expect(clobbered).toEqual([]);
  });
});
