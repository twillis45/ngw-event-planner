// ─── EVERY BAR IS THE ACCENT, FROM ONE TOKEN (owner 12/15/2026: "I want those through the app same color as the accent ... tokenized and quick and easy to update") ───
// A selection or current BAR (the rail's 3px bar, the progress strip's current segment, the pager pill, a selected tab's underline, a selected row's left line)
// paints var(--neu-c-bar) and nothing else: no hex, no focus, no accent-ink, no status color. theme.js sets --neu-c-bar from neuTokens.bar.color, which names the accent.
// Text that must clear 4.5:1 on the light plate (accentInk) and focus rings (focus) are not bars and keep their own tokens.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const T = JSON.parse(read('neuTokens.json'));
const THEME = read('theme.js');
const CSS_FILES = fs.readdirSync(SRC).filter((f) => f.endsWith('.css'));

// Every bar the depth look draws: [file, selector fragment that must appear in the rule, the property that carries the bar's color].
export const BARS = [
  // the rail's tiles and rows are BIG controls now: they wear the glow (--neu-sel-glow, which reads --neu-c-bar), not a bar (test/selectedGlowIsToken.test.mjs)
  ['neu-vp-shell.css', '.neu-calm-dot.is-now', 'background'],
  ['neu-dn.css', '.neu-dn-seg[data-state="now"]', 'background'],
  ['neu-invite.css', '.neu-iv-dot.is-on', 'background'],
  ['neu-flights.css', '.neu-fl-tab[aria-pressed="true"]', 'border-bottom-color'],
];

// strip comments, then split into [selector, body] for flat rules (a media block's inner rules are found by the same scan)
const rulesOf = (css) => { const out = []; const s = css.replace(/\/\*[\s\S]*?\*\//g, ''); const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(s))) out.push([m[1].trim(), m[2]]); return out; };
const decl = (body, prop) => { const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([^;]+)', 'i').exec(body); return m ? m[1].trim() : null; };
const BAR_OK = /var\(--neu-c-bar\)/;

describe('the bar is one token', () => {
  it('neuTokens.bar names the accent, and theme.js sets --neu-c-bar from it', () => {
    expect(T.bar.color).toBe('accent');
    expect(THEME).toContain("set('--neu-c-bar', NEU[NEU_TOKENS.bar.color]);");
  });
  it('changing the accent in a fixture moves the bar in both themes', () => {
    const resolve = (tokens, theme) => tokens.color[theme][tokens.bar.color];
    const fixture = JSON.parse(JSON.stringify(T));
    for (const theme of ['light', 'dark']) { expect(resolve(T, theme)).toBe(T.color[theme].accent); fixture.color[theme].accent = '#FF00AA'; expect(resolve(fixture, theme)).toBe('#FF00AA'); }
  });
});

describe('every inventoried bar reads var(--neu-c-bar)', () => {
  for (const [file, frag, prop] of BARS) it(`${file}: ${frag} (${prop})`, () => {
    const hits = rulesOf(read(file)).filter(([sel, body]) => sel.includes(frag) && decl(body, prop) !== null);
    expect(hits.length, `a rule for ${frag} sets ${prop}`).toBeGreaterThan(0);
    for (const [, body] of hits) expect(decl(body, prop)).toMatch(BAR_OK);
  });
});

// The general net: any rule that draws a left line or a rail-style bar by shape must use the bar token, whatever its selector, so a bar added tomorrow is caught.
// Legacy (not the depth look) rules are named with their reason; nothing else is exempt.
const LEGACY = new Set([
  'shoppingList.css|.food-row.selected',        // the app without ?neu=1; the depth look overrides it in neu-shop.css
  'styles.css|.hero.elegant .ef-row.is-picked', // the app without ?neu=1 (steel-soft)
  'styles.css|.sweepcard::before',              // a warning card's edge (--warn), not a selection
]);
const isBarShape = (sel, body) => {
  const bg = decl(body, 'background'); const bs = decl(body, 'box-shadow'); const bl = decl(body, 'border-left');
  if (/::before|::after/.test(sel) && /position\s*:\s*absolute/.test(body) && /left\s*:\s*0\b/.test(body) && /width\s*:\s*(var\(--neu-sz-railMark\)|[2-4]px)/.test(body) && bg !== null) return 'background';
  if (bs && /(^|,)\s*inset\s+-?[1-9]\d*px\s+0\s+0\s+(?!0)/.test(bs) && /selected|\.on\b|is-on|is-cur|is-picked|aria-(current|selected|pressed)/.test(sel)) return 'box-shadow';
  if (bl && /\b[2-9]px\b/.test(bl) && /selected|\.on\b|is-on|is-cur|is-picked|aria-(current|selected|pressed)/.test(sel)) return 'border-left';
  return null;
};
describe('no rule draws a selection bar in any other color', () => {
  it('every left bar by shape reads the bar token (legacy rules are named)', () => {
    const bad = [];
    for (const f of CSS_FILES) for (const [sel, body] of rulesOf(read(f))) { const prop = isBarShape(sel, body); if (!prop) continue;
      const key = f + '|' + sel.replace(/(\[data-neu\])+/g, '').trim().split(',')[0].trim().replace(/^.*?(\.[a-z])/, '$1');
      if ([...LEGACY].some((l) => key.startsWith(l.split('|')[0] + '|') && sel.includes(l.split('|')[1]))) continue;
      if (!BAR_OK.test(decl(body, prop))) bad.push(f + ': ' + sel.slice(-70) + ' -> ' + decl(body, prop)); }
    expect(bad).toEqual([]);
  });
  it('no bar rule is set to a literal hex, focus or accent-ink', () => {
    for (const [file, frag, prop] of BARS) for (const [sel, body] of rulesOf(read(file))) { if (!sel.includes(frag)) continue; const v = decl(body, prop); if (v === null) continue;
      expect(v, `${file} ${frag}`).not.toMatch(/#[0-9a-f]{3,8}\b|--neu-c-focus|--neu-c-accent-ink|--neu-c-accent\b|--neu-status|--neu-now/i); }
  });
  it('no inline style in a .jsx draws a left bar', () => {
    const bad = [];
    for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.jsx'))) { const s = read(f);
      for (const m of s.matchAll(/borderLeft\s*:\s*[^,}]*|boxShadow\s*:\s*['"`]inset\s+[1-9]\d*px\s+0\s+0\s+[^'"`]*/g)) if (!BAR_OK.test(m[0])) bad.push(f + ': ' + m[0].slice(0, 80)); }
    expect(bad).toEqual([]);
  });
});
