// THE DARK THEME IS MOLDED LIKE LIGHT (owner-approved after renders, candidate three, 12/19/2026).
// Three dark-only changes: the bottom lip is a shade line (shDeep), a raised tile's rim uses the softer edgeHi
// (a carved well keeps edge), and the dark highlight brightens (shLight, shLight2). Light must not move.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');

const CSSROOT = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
describe('12/24/2026 dark depth rework (Opus + Fable neumorphism reviews)', () => {
  it('the neutral lip band is as wide as the dark shade line, read from the one token (light keeps the status lip width)', () => {
    expect(THEME).toContain("set('--neu-lip-neutral-w'"); expect(THEME).toContain('R.bottom.map(([d]) => d)');
    expect(CSSROOT('neu-states.css')).toContain('inset 0 calc(-1 * var(--neu-lip-neutral-w, var(--neu-lip-w, 3px)))');
    expect(TOK.rim.light.bottom, 'light has no bottom entry, so it keeps --neu-lip-w').toBeUndefined();
  });
  it('the highlight is top and left only: every raised rim fan offset is non-negative (no lit line on the bottom or right)', () => {
    for (const [ux, uy] of TOK.rim.fan) { expect(ux).toBeGreaterThanOrEqual(0); expect(uy).toBeGreaterThanOrEqual(0); }
    expect(THEME).toContain('fan(1, isLight ? NEU.edge : NEU.edgeSoft)');
  });
  it('the dark Money well is dimmer than before (72/52 -> 52/38) and no brighter than light\'s own ink share; light unchanged (88/62)', () => {
    expect(TOK.well.dark.inkFrom).toBeLessThan(72); expect(TOK.well.dark.inkTo).toBeLessThan(52);
    expect(TOK.well.dark.inkFrom).toBeGreaterThan(TOK.well.dark.inkTo);
    expect(TOK.well.light).toMatchObject({ inkFrom: 88, inkTo: 62 });
    expect(TOK.band, 'no second band token: the well tokens are the one source').toBeUndefined();
  });
});

describe('the dark theme is molded like light', () => {
  it('the dark bottom lip is a shade line, not a lit one', () => {
    expect(TOK.rim.dark.bottom).toEqual([[1, 'well'], [2, 'shDeep']]);   // + the 1px catch line listed first (on top) so the lip is not one dark run with the cast shadow: owner 12/24/2026 'do the fixes' (F5), test/glowFixesF4F5.test.mjs   // 1 -> 2 px: owner 12/24/2026 (Fable review: a 2px dark bottom lip on dark tiles; Opus: the 1px lip merged into the cast shadow)
    expect(TOK.color.dark.shDeep).toBe('#0F1012');
    expect(TOK.rim.$comment).not.toMatch(/in `edgeHi`/);
    expect(TOK.rim.$comment).toContain('shDeep');
    expect(TOK.rim.$comment).toContain('reverses 12/15');
  });
  it('the dark highlight is brighter', () => {
    expect(TOK.color.dark.shLight).toBe('#31353B');
    expect(TOK.color.dark.shLight2).toBe('#34383F');
    // the --neu-d-* copies come from the same dark palette, so they carry the new highlight in BOTH themes. `.content.welcome` is pinned to them (so the welcome screen gets the brighter highlight in light mode too); `.reveal-stage` follows the theme (--neu-t-*) and does not.
    expect(THEME).toContain("set('--neu-d-sh-light', NEU_DARK.shLight);");
    expect(THEME).toContain("set('--neu-d-sh-light2', NEU_DARK.shLight2);");
    expect(THEME).toContain("set('--neu-d-edge-soft', NEU_DARK.edgeSoft);");
    expect(CSS).toMatch(/\.reveal-stage, \[data-neu\] \.content\.welcome\{[^}]*--neu-c-sh-light: var\(--neu-d-sh-light\)[^}]*--neu-c-sh-light2: var\(--neu-d-sh-light2\)/);
  });
  it('a raised tile\'s rim-edge uses edgeSoft in dark (between edgeHi and edge) and edge in light; a carved well keeps edge', () => {
    expect(TOK.color.dark.edgeSoft).toBe('#4D5159');
    expect(TOK.color.dark.edgeHi).toBe('#3A3E45'); expect(TOK.color.dark.edge).toBe('#686D75');
    expect(THEME).toContain("fan(1, isLight ? NEU.edge : NEU.edgeSoft), bottom]");
    expect(TOK.rim.dark.carve).toEqual([[-1, 'edge']]);
    expect(TOK.rim.light.carve).toEqual([[1, 'edge']]);
  });
  it('light renders unchanged: every light value and rim is what it was (edgeSoft is dark-only; light has no such key)', () => {
    expect(TOK.rim.light).toEqual({ raise: [[-1, 'edge'], [1, 'edgeHi']], carve: [[1, 'edge']] });
    expect(TOK.rim.fan).toEqual([[1, 0], [0.866, 0.5], [0.5, 0.866], [0, 1]]);
    expect(TOK.color.light).toEqual({
      page: '#E6E9ED', well: '#DFE2E7', night: '#FFFFFF', shDark: '#C3C9D3', shLight: '#FFFFFF', shDeep: '#BFC6D0', shLight2: '#FFFFFF',
      edge: '#787E87', edgeHi: '#FFFFFF', spec: '#FFFFFF', line: '#D3D7DD', ink: '#16181C', ink2: '#2E3238', muted: '#4E545C', faint: '#555B64',
      dim: '#555B64', accent: '#4DA3FF', accentRgb: '77,163,255', ok: '#1B7047', warn: '#2E3238', warnLight: '#F0A12E', warnRing: '#B06400',
      danger: '#B3261E', dotWell: '#C6CBD2', dotEdge: '#A9AFB8', shHero: '#B9C0CB', hint: '#555B64', warnRgb: '240,161,46', okRgb: '31,122,76',
      dangerRgb: '179,38,30', keyTop: '#F4F6F8', keyBottom: '#DADDE2', inkHi: '#16181C', segOpen: '#BCC2CA', segDone: '#4E545C', dotDeep: '#C9CED5',
      glassRgb: '22,24,28', mistRgb: '110,118,130', accentInk: '#1762B7', selectedInk: '#1D68BE', focus: '#1762B7', shLightIn: '#FFFFFF',
    });
  });
  it('the reveal stage follows the theme (so only the welcome screen is dark-pinned in light mode)', () => {
    const REVEAL = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-reveal.css'), 'utf8');
    expect(REVEAL).toMatch(/\.reveal-stage\.reveal-stage\{[^}]*--neu-c-sh-light: var\(--neu-t-sh-light\)/);
  });
});
