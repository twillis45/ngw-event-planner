// ─── A PAGE'S EXCEPTION IS SAID BY THE PAGE, ONCE, AND THE SHARED RULE READS IT (audit of 12/27/2026, "are the fixes systematic?") ──
// The shared seating script and plate rule named single pages (Venue's class, the guests pair's own attribute) and typed their sizes, so the
// next page like them needed its own exception. The behavior is measured in e2e/aPartPagesTopRowsStandClear.spec.mjs and guestsTablet.spec.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const JS = read('neuScreenName.js').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const CSS = read('neu-panel-top.css');
const fn = (name) => { const a = JS.indexOf('const ' + name + ' = '); expect(a, name + ' is there').toBeGreaterThan(-1); return JS.slice(a, JS.indexOf('\n};', a)); };

describe('a page says its own exception', () => {
  it('the progress line is chosen by shared marks, never by a page\'s class', () => {
    const own = (fn('seatProg') + JS.match(/const KICK = .*/)[0]).match(/\.neu-[a-z-]+/g).filter((c) => !/^\.neu-dt-kick(-t)?$/.test(c));
    expect(own).toEqual([]);
    expect(read('NeuVenuePage.jsx'), 'Venue marks its line: the card under it says the same words').toMatch(/<NeuVenueKick [^>]*\bsaid\b/);
  });
  it('a frame round panes says so with one mark, and the plate rule reads that', () => {
    expect([...CSS.matchAll(/\.view:has\((\[data-[^\]]*\])\)/g)].map((m) => m[1])).toEqual(['[data-neu-panes]']);
    expect(read('NeuGuestsPair.jsx')).toContain('data-neu-panes');
  });
});

describe('the sizes that seat the name\'s rows are tokens or measured', () => {
  it('no typed size in the two seating functions (a 4 compared against is "is it drawn at all")', () => {
    const typed = [];
    for (const name of ['seatDots', 'seatProg']) {
      const body = fn(name).replace(/'[^'\n]*'|"[^"\n]*"/g, "''").replace(/[<>]=? 4\b/g, '');
      typed.push(...(body.match(/\b\d+(\.\d+)?\b/g) || []).filter((n) => !['0', '1', '2'].includes(n)).map((n) => name + ' ' + n));
    }
    expect(typed).toEqual([]);
  });
  it('the row the line takes is measured, not typed', () => {
    for (const r of CSS.split('}').filter((x) => x.includes('data-sn-has-prog'))) expect(r.slice(r.indexOf('{')), 'no px literal').not.toMatch(/\b[1-9]\d*px\b/);
  });
});

// Next step's parts bar is not laid into the plate on a phone turned sideways. A CSS variable cannot carry a selector's condition, so each
// rule writes it; this list is the rules that apply either way. A new Next step rule fails here until it carries the condition or is named.
describe('every Next step rule on the rail says whether a sideways phone takes it', () => {
  const EITHER_WAY = [':is(.keep-ask, .shell-wc, #whats-counted)', ':is(.neu-dn-tiles, .hero > .then-fold, .shell-pane-run, .shell-pane-empty)', '> #neu-vp-rail'];
  it('carries the condition or is named', () => {
    const rules = CSS.split('{').map((s) => s.split('}').pop().trim()).filter((s) => s.includes('[data-rail="1"]') && s.includes('.board[data-shell-view="next"]'));
    expect(rules.length, 'premise').toBeGreaterThanOrEqual(8);
    expect(rules.filter((s) => !s.includes(':not([data-shortside="1"])') && !EITHER_WAY.some((e) => s.includes(e)))).toEqual([]);
  });
});
