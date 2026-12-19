// THE DARK THEME IS MOLDED LIKE LIGHT (owner-approved after renders, candidate three, 12/19/2026).
// Three dark-only changes: the bottom lip is a shade line (shDeep), a raised tile's rim uses the softer edgeHi
// (a carved well keeps edge), and the dark highlight brightens (shLight, shLight2). Light must not move.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');

describe('the dark theme is molded like light', () => {
  it('the dark bottom lip is a shade line, not a lit one', () => {
    expect(TOK.rim.dark.bottom).toEqual([[1, 'shDeep']]);
    expect(TOK.color.dark.shDeep).toBe('#0F1012');
    expect(TOK.rim.$comment).not.toMatch(/in `edgeHi`/);
    expect(TOK.rim.$comment).toContain('shDeep');
  });
  it('the dark highlight is brighter', () => {
    expect(TOK.color.dark.shLight).toBe('#383C43');
    expect(TOK.color.dark.shLight2).toBe('#3B3F46');
  });
  it('a raised tile\'s rim-edge uses edgeHi in dark and edge in light; a carved well keeps edge', () => {
    expect(THEME).toContain("fan(1, isLight ? NEU.edge : NEU.edgeHi), bottom]");
    expect(TOK.rim.dark.carve).toEqual([[-1, 'edge']]);
    expect(TOK.rim.light.carve).toEqual([[1, 'edge']]);
  });
  it('light is unchanged: every light token and rim is the value it had', () => {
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
});
