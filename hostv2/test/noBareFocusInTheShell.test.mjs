// A BARE .focus() SCROLLS THE PAGE (owner 12/15 and 12/16/2026: "some tiles when pressed scroll to top of the plan tile list").
// el.focus() scrolls every scrollable ancestor to bring el into view; focus restored to the tile that opened a sheet pulled the tile list back to
// that tile. Focus that is a restore, a courtesy or a trap goes through focusKeepScroll (src/focusKeepScroll.js). A bare focus() is right only
// when the point is to show the user a field (a new input, an error). This census counts the bare ones per file in hostv2/src: a count can only
// fall (lower the baseline in the same commit), and a file that gains one fails here by name. Comment lines do not count.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const SRC = new URL('../src/', import.meta.url).pathname;
const BASE = JSON.parse(fs.readFileSync(new URL('./noBareFocusInTheShell.baseline.json', import.meta.url), 'utf8'));
export const census = (dir = SRC) => {
  const out = {};
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(jsx?|mjs)$/.test(f.name) && f.name !== 'focusKeepScroll.js') {
      let n = 0;
      for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
        const t = line.trim(); if (/^(\/\/|\*|\/\*|\{\/\*)/.test(t)) continue;
        const code = line.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '');
        for (const m of code.matchAll(/\.focus\(([^)]*)\)/g)) if (!/preventScroll/.test(m[1])) n++;
      }
      if (n) out[path.relative(SRC, p)] = n;
    } } };
  walk(dir); return out;
};
describe('bare focus() calls in hostv2/src', () => {
  const now = census();
  it('no file gains one', () => {
    const grew = Object.entries(now).filter(([f, n]) => n > (BASE[f] || 0)).map(([f, n]) => `${f}: ${n} bare focus() calls, baseline ${BASE[f] || 0}. Use focusKeepScroll (src/focusKeepScroll.js), or baseline it only if it must show a field`);
    expect(grew).toEqual([]);
  });
  it('the baseline is lowered when a count falls', () => {
    const fell = Object.entries(BASE).filter(([f, n]) => (now[f] || 0) < n).map(([f, n]) => `${f}: ${now[f] || 0} now, baseline ${n}; lower it`);
    expect(fell).toEqual([]);
  });
});
