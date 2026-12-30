// ─── TWO-PANE FLOWS B IN THE DEPTH LOOK: the rules the build can't see (canvas BX-hiring, BX-risks, BX-seats, BX-space, BX-venue; owner 12/12/2026) ──
// The browser spec (e2e/twoPaneFlowsB) proves the geometry and the behavior. This pins what only the source shows: the stylesheet is imported
// where an @import is read (an @import after a rule is dropped, checked in the built CSS), it takes every size from the token file, nothing renders
// without the flag, the screens draw no mark of their own (every mark is a <Glyph>) and are module-level components, and each page reaches its
// two-pane only through the one wide-screen hook.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS = strip(read('neu-vp-bxb.css'));
const JSX = read('NeuBxB.jsx');
const TOK = JSON.parse(read('neuTokens.json'));

describe('two-pane flows B in the depth look', () => {
  it('the stylesheet is imported before any rule, behind the flag, with no literal colour', () => {
    const neu = read('neu.css');
    expect(neu).toContain("@import './neu-vp-bxb.css';");
    const firstRule = neu.replace(/\/\*[\s\S]*?\*\//g, '').search(/[^@\s][^{;]*\{/);
    expect(neu.replace(/\/\*[\s\S]*?\*\//g, '').indexOf("@import './neu-vp-bxb.css';"), 'an @import after a rule is dropped').toBeLessThan(firstRule);
    const sel = CSS.replace(/@media[^{]*\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@'));
    expect(sel.length).toBeGreaterThan(40);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim(), part).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it('one source: no raw size but the 1px and 2px of an edge, and every token it names is in neuTokens.json', () => {
    const raw = [...CSS.replace(/@media[^{]*\{/g, '').matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    expect(raw).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    for (const [, g, k] of CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
    expect(CSS, 'a token is set by theme.js alone').not.toMatch(/--neu-(?:r|ty|sp|sz)-[A-Za-z]+\s*:/);
  });
  it('the new sizes are tokens, and each one is used', () => {
    for (const k of ['floor', 'puck', 'rowTall']) { expect(TOK.size).toHaveProperty(k); expect(CSS).toContain('--neu-sz-' + k); }
  });
  it('the screens draw no mark of their own: no <svg>, no mark as a text character, no emoji; every mark is a glyph that exists', () => {
    expect(JSX).not.toMatch(/<svg\b/);
    expect(JSX).not.toMatch(/[✓✔×✕⌫✎›‹▾▸−]\s*<|>\s*[✓✔×✕⌫✎›‹▾▸−]/u);
    expect(JSX).not.toMatch(/\p{Extended_Pictographic}/u);
    const glyphs = read('glyphs.jsx');
    for (const name of [...JSX.matchAll(/name="([a-z]+)"/g)].map((m) => m[1])) expect(glyphs, 'glyph ' + name).toMatch(new RegExp('\\b' + name + ':'));
    for (const name of ['star', 'more', 'chevron']) expect(JSX, name).toContain('name="' + name + '"');
  });
  it('every screen is a module-level component, so a tap never remounts the pane it is in', () => {
    for (const fn of ['BxFrame', 'BxPane', 'BxHead', 'BxMore', 'BxRow', 'BxLit', 'RiskCard', 'NeuBxRisks', 'Puck', 'Floor', 'NeuBxSeats', 'NeuBxVenue']) expect(JSX).toMatch(new RegExp('^(?:export )?function ' + fn + '\\(', 'm'));
    const inner = JSX.split('\n').filter((l) => /^\s+(?:const|let)\s+[A-Z]\w*\s*=\s*\(?[^=]*=>\s*\(?\s*</.test(l));
    expect(inner, 'a component defined inside a render').toEqual([]);
  });
  it('each page reaches its two-pane only through the wide-screen hook, and never without ?neu=1', () => {
    expect(JSX).toMatch(/neuIsOn\(\) && window\.matchMedia\(BX_QUERY\)\.matches/);
    for (const [f, comp] of [['RisksPartPage.jsx', 'NeuBxRisks'], ['SeatingPartPage.jsx', 'NeuBxSeats'], ['NeuVenuePage.jsx', 'NeuBxVenue']]) {
      const src = read(f);
      expect(src, f).toContain('useBxWide()');
      expect(src, f).toMatch(new RegExp('bx\\b[^\\n]*' + comp));
    }
    expect(read('SpacePartPage.jsx')).toContain('data-neu-gear-pair');
    expect(read('HostShellV2.jsx')).toMatch(/!\(bxWide && partOf\(sheet\.from\) === 'risks'\)/);
  });
  it('the spec is registered as self-pinned (its own viewports)', () => {
    expect(fs.readFileSync(path.join(__dirname, '..', 'playwright.config.mjs'), 'utf8')).toContain("'**/twoPaneFlowsB.spec.mjs'");
  });
});
