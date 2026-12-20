// ─── THE DESKTOP ARRIVAL AND EXIT ARE ONE RULE, FROM THE TOKENS (owner 12/17/2026: "screen transition on desktop a little jarring ... any click of tiles") ──
// With the rail up, a page that arrives fades in and a page that leaves fades out, on the motion tokens (--ms-base, --ms-fast, --ease-out). This reads
// source only (the browser half is e2e/deskArrivalIsOneFade.spec.mjs). Four claims, each red when its fault comes back:
//   1. the rule block in neu-nav.css and the gk-push keyframe in guestsKitSkin.css hold no literal time and no literal curve;
//   2. no keyframe of the rule moves anything (no translate, no scale): opacity only; and the push's start offset is a variable the rail zeroes;
//   3. the two places that write `--from-y` (PartsKitV2, HostShellV2) and the exit (navTransition) all ask ONE reader, src/deskArrival.js;
//   4. the shared keyframe reads its start opacity from `--from-o`, so the rail can end the .4 start without a new animation name.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const NAV = read('neu-nav.css');
const MARK = 'ONE DESKTOP ARRIVAL AND EXIT';
const RULE = strip(NAV.slice(NAV.lastIndexOf('/*', NAV.indexOf(MARK))));   // from the comment that names it, so strip() sees it whole
const PUSH = (() => { const css = strip(read('guestsKitSkin.css')); const i = css.indexOf('@keyframes gk-push'); return css.slice(i, css.indexOf('}', css.indexOf('}', i) + 1) + 1); })();
const keyframes = (css) => [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => [m[1], m[2]]);

describe('the desktop arrival and exit are one rule on the tokens', () => {
  it('the rule is there, and names the rail layout', () => {
    expect(NAV).toContain(MARK);
    expect(RULE).toContain('.stagewrap[data-rail="1"]');
  });
  it('holds no literal time and no literal curve', () => {
    for (const [name, css0] of [['neu-nav.css rule', RULE], ['guestsKitSkin.css gk-push', PUSH]]) {
      const css = css0.replace(/var\([^)]*\)/g, 'var()').replace(/animation-duration:\s*0s/g, '');   // a token reference is not a literal; "no time at all" is the root group's own 0
      expect(css.match(/\b\d*\.?\d+m?s\b/g) || [], name + ': a literal duration').toEqual([]);
      expect(css.match(/cubic-bezier\(|\bease-in-out\b|\bease-out\b|\bease-in\b|\bease\b|linear\(/g) || [], name + ': a literal curve').toEqual([]);
    }
    for (const v of ['var(--ms-base)', 'var(--ms-fast)', 'var(--ease-out)']) expect(RULE, v).toContain(v);
  });
  it('arrival is longer than the exit, which is about 70 to 85% of it (UX_12 section 7)', () => {
    const theme = read('theme.js');
    const ms = (n, d) => Number((new RegExp("set\\('--ms-" + n + "', \\(durations\\." + n + " \\|\\| (\\d+)\\)").exec(theme) || [])[1] || d);
    const arrive = ms('base'); const exit = ms('fast');
    expect(exit).toBeLessThan(arrive);
    expect(exit / arrive, 'exit as a share of arrival').toBeGreaterThanOrEqual(0.5);
    expect(exit / arrive).toBeLessThanOrEqual(0.85);
  });
  it('moves nothing: opacity only, and the push starts from a variable the rail zeroes', () => {
    for (const [name, body] of keyframes(RULE)) {
      expect(body, name).not.toMatch(/translate|scale|rotate|left|top|width|height/);
      expect(body, name).toContain('opacity');
    }
    expect(PUSH).toContain('translateX(var(--gk-push-x, 24%))');
    expect(RULE).toMatch(/--gk-push-x:\s*0%/);
  });
  it('the shared keyframe reads its start opacity from --from-o, and the rail sets it to 1 on the panels only', () => {
    expect(read('styles.css')).toMatch(/@keyframes sheetrise\{from\{[^}]*opacity:var\(--from-o,\s*\.4\)/);
    expect(RULE).toMatch(/\.sheet, \.stagewrap\[data-rail="1"\] \.gk-part\{[^}]*--from-o:\s*1/);
  });
  it('both writers of --from-y and the exit ask the one reader', () => {
    expect(read('deskArrival.js')).toMatch(/export const onRail/);
    for (const f of ['PartsKitV2.jsx', 'HostShellV2.jsx']) {
      const s = read(f);
      expect(s, f + ' imports the reader').toContain("from './deskArrival.js'");
      expect(s, f + ' ends the origin on the rail').toMatch(/let fromY = rail \? 0 : 24;/);
      expect(s, f + ' writes no duration on the rail').toMatch(/if \(rail\) el\.style\.removeProperty\('--sheet-ms'\)/);
    }
    expect(read('navTransition.js')).toContain("from './deskArrival.js'");
  });
});
