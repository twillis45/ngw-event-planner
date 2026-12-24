// ─── THE DEPTH LOOK WEARS THE CANVAS'S TOKENS (owner, 12/9/2026 7:32 AM) ─────
// "We must not be using the same tokens for color, shadow, etc." The ?neu=1
// rules mixed their shadows from the app's carbon and lit the one thing with
// the slate steel. The canvas (gen/build.py .rz/.in/.pulse; gen/light.py) is
// one plate color for page and keys, a near-black shadow, a dim highlight, a
// 1px edge and a blue light. theme.js holds those values as --neu-c-*; neu.css
// re-points the app's tokens at them under [data-neu] only.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');
// ONE SOURCE (owner 12/9 9:09 AM, "tokenizing as we build"): the values live in neuTokens.json, which the
// design canvas's generators read too; theme.js only sets them.
const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the depth look wears the canvas tokens', () => {
  it('theme.js holds the canvas values, dark and light', () => {
    expect(TOK.color.dark).toMatchObject({ page: '#1E2024', shDark: '#111215', shLight: '#31353B', edge: '#686D75', accent: '#4DA3FF' });
    expect(TOK.color.light).toMatchObject({ page: '#E6E9ED', shDark: '#C3C9D3', accent: '#4DA3FF', warnLight: '#F0A12E' });
    expect(THEME).toContain("const NEU = NEU_TOKENS.color[isLight ? 'light' : 'dark'];");
    // both themes carry every key, so a token added to one is never missing in the other
    // RECONCILED 12/19: this was already red on neu-preview (light accent pinned #2F86E8 while the token is #4DA3FF; and dark has onAccent, which light never had).
    // Dark-only tokens are named here so a new one is a decision: onAccent (pre-existing), edgeSoft (12/19, the dark raised rim).
    const DARK_ONLY = ['edgeSoft', 'onAccent'];
    expect(Object.keys(TOK.color.light).sort()).toEqual(Object.keys(TOK.color.dark).filter((k) => !DARK_ONLY.includes(k)).sort());
  });
  it('under the flag the app tokens point at the canvas', () => {
    const at = NEU.indexOf("THE CANVAS'S TOKENS, NOT THE APP'S");
    const block = NEU.slice(at, NEU.indexOf('}', at));
    for (const v of ['--bg: var(--neu-c-page)', '--card: var(--neu-c-page)', '--steel: var(--neu-c-accent-ink)', '--cta-grad: var(--neu-c-page)'])
      expect(block).toContain(v);
  });
  it('no depth shadow is mixed from the app carbon or white any more', () => {
    expect(NEU).not.toMatch(/color-mix\([^)]*var\(--key-edge\)/);
    expect(NEU).not.toMatch(/color-mix\(in srgb, var\(--bg\) \d+%, white\)/);
  });
  it('the lights wear the canvas light colors, never the text inks', () => {
    expect(THEME).toContain("set('--neu-c-led-warn', NEU.warnLight)");
    for (const k of ['done', 'needs', 'late']) expect(NEU).toMatch(new RegExp('\\.neu-light\\.is-' + k + '\\{ background:var\\(--neu-(c-led|status)-'));
    expect(NEU).toContain('.neu-dial-dot.is-behind{ background:var(--neu-status-needs)');
  });
  it('the one lit key is the canvas pulse: a blue lip, and a glow under it that breathes (steady under reduced motion)', () => {
    expect(NEU).toContain('inset 0 -2px 0 var(--neu-c-accent-lip, var(--neu-c-accent-40))');
    expect(NEU).toContain('@keyframes neu-lit-glow');
  });
});
