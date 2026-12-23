// ─── A SHORT TABLET'S RAIL KEEPS SEARCH AND THE FOOT IN VIEW (owner 12/4/2026 UX_12 "the iPad keeps its sidebar Search row"; UX_13 lists 1180x820) ───
// Commit 3e5b1c5fe (12/18) made the whole rail scroll under 900px of height, so at 1180x820 Search sat at 1158, below the fold (scrollHeight 1256 vs clientHeight 764).
// The fix lives in the same media band: from 600px to 899px of height Search and the foot are pinned to the rail's bottom (sticky, opaque, token offsets), and the
// keys scroll under them. Below 600px the pinned pair would leave too little room for the keys, so the rail scrolls as one there. The cutoff itself stays at 899
// (e2e/railKeysReachable.spec.mjs requires the whole rail to scroll under 900). This test reads the stylesheet; the pixels are measured by e2e/planListsMatch.spec.mjs
// (Search and the foot in view) and e2e/railKeysReachable.spec.mjs (no key stays behind the pinned pair).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { declarations, literals } from '../scripts/neuLiteralCensus.mjs';
import TOKENS from '../src/neuTokens.json';

const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-panel-top.css'), 'utf8');
const decls = declarations(CSS);
const BAND = /^@media \(min-height:\s*600px\) and \(max-height:\s*899px\)$/;
const inBand = decls.filter((d) => BAND.test(d.ctx.split(' >> ')[0]));
const val = (sel, prop) => { const d = inBand.find((x) => x.prop === prop && x.ctx.split(' >> ').pop().replace(/^(\[data-neu\])+/, '').endsWith(sel)); return d && d.value; };
const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');
const PREFIX = '[data-shell="side"][data-rail="1"] > .srail';

describe('from 600 to 899px tall the rail pins Search and the foot at its bottom', () => {
  it('(premise) the band exists, and the whole-rail scroll under 900 is still there', () => {
    expect(inBand.length, 'a media band min-height 600 and max-height 899 in neu-panel-top.css').toBeGreaterThan(0);
    const whole = decls.find((d) => /^@media \(max-height:\s*899px\)$/.test(d.ctx.split(' >> ')[0]) && d.prop === 'overflow-y' && /\[data-shell="side"\]\[data-rail="1"\] > \.srail$/.test(d.ctx.split(' >> ').pop()));
    expect(whole && whole.value, 'the cutoff stays: the whole rail scrolls under 900px (railKeysReachable)').toMatch(/auto/);
  });
  it('Search and the foot are sticky, opaque with the rail\'s surface token', () => {
    for (const sel of [`${PREFIX} .srail-find`, `${PREFIX} .srail-g:last-child`]) {
      expect(val(sel, 'position'), sel + ' is pinned').toBe('sticky');
      expect(val(sel, 'background'), sel + ' is opaque, the rail\'s own surface').toBe('var(--neu-c-page)');
    }
  });
  it('the foot sits at the rail\'s content edge (sticky offsets already stop at the rail\'s padding); Search sits above the foot by tokens, and neither adds the inset a second time', () => {
    // MEASURED 12/23 (logs-R/mine-legend-cb20ec26b50c.log, 1180x820): rail bottom 792, padding 22, foot bottom 748 = 792 - 22 - 22 with `bottom:var(--neu-sp-sideInY)`: Chrome measures a sticky
    // offset from the scroll container's content edge, so the inset was counted twice and the pinned pair stood 22px taller than scroll-padding-bottom cleared.
    expect(val(`${PREFIX} .srail-g:last-child`, 'bottom')).toBe('0');
    const find = val(`${PREFIX} .srail-find`, 'bottom');
    expect(find, 'Search clears the foot: the foot\'s height + the gap').toBe('calc(var(--neu-rail-foot) + var(--neu-sp-sideGap))');
    expect(val(PREFIX, '--neu-rail-foot'), 'the foot\'s height is two tap rows and one gap, from tokens (measured 98 = 2 x 46 + 6 at base)').toMatch(/var\(--neu-sz-tap\).*var\(--neu-sp-sideGap\)/);
  });
  it('a key scrolled into view (focus, scrollIntoView) clears the pinned pair', () => {
    const sp = val(PREFIX, 'scroll-padding-bottom');
    expect(sp, 'scroll-padding-bottom on the rail').toBeTruthy();
    for (const t of ['--neu-sp-sideInY', '--neu-rail-foot', '--neu-sp-sideGap', '--neu-sz-tap']) expect(sp + ' ' + (val(PREFIX, '--neu-rail-pin') || '')).toContain(t);
  });
  it('the pinned pair paints above the key rows: one layer token, read by both doors, written by theme.js', () => {
    // MEASURED 12/23 (logs-R/after-probe, 1180x820 and four more): without a layer the Calendar and Calls tiles painted over Search (elementFromPoint at its centre was not Search). Nothing in the tree had a z-index token.
    expect(Number.isInteger(TOKENS.layer && TOKENS.layer.railPin) && TOKENS.layer.railPin > 0, 'neuTokens.json layer.railPin is a positive integer').toBe(true);
    expect(THEME, 'theme.js writes --neu-z-<key> from neuTokens.layer').toMatch(/NEU_TOKENS\.layer/);
    for (const sel of [`${PREFIX} .srail-find`, `${PREFIX} .srail-g:last-child`]) expect(val(sel, 'z-index'), sel).toBe('var(--neu-z-railPin)');
  });
  it('every layer the band reads is a name theme.js really writes (both sides of the token, run, not read)', async () => {
    // Opus 12/23: renaming the variable theme.js writes left the CSS reading a name nothing set, and the string checks above stayed green. This runs applyStudioMatte against a stub document and looks the CSS's names up in what it set.
    const props = {};
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };
    globalThis.window = { location: { search: '', href: 'http://x/' }, history: { replaceState: () => {} } };
    globalThis.document = { documentElement: { setAttribute: () => {}, style: { setProperty: (k, v) => { props[k] = v; } } } };
    const { applyStudioMatte } = await import('../src/theme.js');
    const used = [...new Set(inBand.flatMap((d) => [...d.value.matchAll(/var\((--neu-z-[\w-]+)\)/g)].map((m) => m[1])))];
    expect(used, 'the band reads at least one layer').toContain('--neu-z-railPin');
    for (const theme of ['light', 'dark']) {
      for (const k of Object.keys(props)) delete props[k];
      applyStudioMatte(theme);
      for (const name of used) expect(/^[1-9]\d*$/.test(String(props[name])), `${theme}: theme.js sets ${name} to a positive integer (got ${props[name]})`).toBe(true);
    }
  });
  it('the doors have square corners and a page-colored skirt wider than the tile halos, so no seam or notch shows beside them (Opus 12/23)', () => {
    // Tile halos (raiseSm: 4px offset, 9px blur) spill about 7px past the doors into the rail's side padding, and Search's rounded corners left notches. Tokens only.
    const side = (down) => [`0 ${down} 0 0 var(--neu-c-page)`, `var(--neu-sp-gapTight) 0 0 0 var(--neu-c-page)`, `calc(-1 * var(--neu-sp-gapTight)) 0 0 0 var(--neu-c-page)`,
      `var(--neu-sp-gapTight) ${down} 0 0 var(--neu-c-page)`, `calc(-1 * var(--neu-sp-gapTight)) ${down} 0 0 var(--neu-c-page)`];
    for (const [sel, down] of [[`${PREFIX} .srail-find`, 'var(--neu-sp-sideGap)'], [`${PREFIX} .srail-g:last-child`, 'var(--neu-sp-sideInY)']]) {
      expect(val(sel, 'border-radius'), sel + ' square').toBe('0');
      expect(val(sel, 'box-shadow'), sel + ' skirt').toBe(side(down).join(', '));
    }
  });
  it('the cut tile row above Search fades into the rail instead of ending on a hard edge (the fade the plates use)', () => {
    const f = `${PREFIX} .srail-find::before`;
    expect(val(f, 'content')).toBe("''");
    expect(val(f, 'pointer-events')).toBe('none');
    expect(val(f, 'position')).toBe('absolute');
    expect(val(f, 'background')).toBe('linear-gradient(to bottom, transparent, var(--neu-c-page))');
    expect(val(f, 'height')).toBe('var(--neu-sp-pad)');
  });
  it('no bare px / rem / ms / hex / z-index in the band: tokens only', () => {
    expect(inBand.flatMap(literals), 'a literal in the pinned band').toEqual([]);
  });
});
