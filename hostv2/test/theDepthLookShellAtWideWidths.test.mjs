// ─── THE SHELL AT IPAD AND DESKTOP WIDTHS: the rules the build can't see (owner 12/12/2026: "everything systematic, ONE SOURCE, TOKENIZED") ──
// The browser spec (e2e/theShellAtIpadAndDesktopWidths) measures sizes at each board's viewport. This pins what only the source shows:
// the stylesheet is imported where the build keeps it, nothing renders without the flag, every size comes from the token file and
// every colour from a --neu-c-* token; the rail draws no mark of its own and is reached only behind ?neu=1.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const CSS = read('neu-vp-shell.css').replace(/\/\*[\s\S]*?\*\//g, '');
const RAIL = read('NeuShellRail.jsx');
const CALM = read('NeuCalmEntry.jsx');
const HOST = read('HostShellV2.jsx');
const TOK = JSON.parse(read('neuTokens.json'));

// every selector of every rule, media blocks flattened
const selectors = () => CSS.replace(/@media[^{]*\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@'));

describe('the shell at iPad and desktop widths, in the depth look', () => {
  it('the stylesheet is imported with the others, because an @import after any rule is dropped by the build', () => {
    const neu = read('neu.css');
    expect(neu).toContain("@import './neu-vp-shell.css';");
    const lastImport = neu.lastIndexOf('@import');
    const firstRule = neu.search(/^[^@/\s][^{]*\{/m);
    expect(lastImport, 'every @import precedes the first rule').toBeLessThan(firstRule);
  });
  it('nothing renders without the flag, and no colour is written by hand', () => {
    const sel = selectors();
    expect(sel.length).toBeGreaterThan(40);
    for (const s of sel) for (const part of s.split(/,(?![^(]*\))/)) expect(part.trim(), part).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
  it('one source: no raw size but the 1px and 2px of an edge, and every token it names is in neuTokens.json', () => {
    // the breakpoints in @media conditions are the one place a width is written as a number: they are where a layout changes, not a size
    const raw = [...CSS.replace(/@media[^{]*\{/g, '').matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['0', '1', '2'].includes(n));   // 0px is no size at all (the safe-area fallback)
    expect(raw).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    const named = [...CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z0-9]+)/g)];
    expect(named.length).toBeGreaterThan(60);
    for (const [, g, k] of named) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
    // the file never defines a token var of its own
    expect(CSS).not.toMatch(/--neu-(r|ty|sp|sz)-[A-Za-z0-9]+\s*:/);
  });
  it('every board width has its own calm-entry size, in the one token file', () => {
    for (const k of ['D', 'IL', 'IP', 'W']) {
      for (const n of ['calmRing', 'calmWell', 'calmDot', 'calmKey']) expect(TOK.size, n + k).toHaveProperty(n + k);
      for (const n of ['calmNum', 'calmName', 'calmDate', 'calmAsk']) expect(TOK.type, n + k).toHaveProperty(n + k);
      expect(TOK.space, 'calmGap' + k).toHaveProperty('calmGap' + k);
    }
  });
  it('the rail and the calm entry draw no mark of their own: no <svg>, no mark as a text character, no emoji', () => {
    for (const src of [RAIL, CALM]) {
      expect(src).not.toMatch(/<svg\b/);
      expect(src).not.toMatch(/[✓✔×✕⌫✎›‹▾▸↵]/u);
      expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    expect(RAIL).toContain('name="plus"');
    expect(CALM).toContain('name="enter"');
  });
  it('the rail is a module-level component and reads the plan’s own dates', () => {
    expect(RAIL).toMatch(/^export default function NeuShellRail\(/m);
    expect(RAIL).toContain("from '@app/lib/planCalendar'");
    expect(RAIL).not.toMatch(/(?:const|let)\s+[A-Z]\w*\s*=\s*\(?[^=]*=>\s*\(?\s*</);
  });
  it('it is reached only behind ?neu=1', () => {
    expect(HOST).toMatch(/\{neuMode && planView === 'next' && \(shellSide \|\| \(shellTabs && bp !== 'mobile'\)\) && <NeuShellRail /);
    // owner 12/26/2026 ("Approve the quiet iPad version"): the depth look no longer keeps the dock upright; one shell choice for both looks
    expect(HOST).toContain('const shellKind = shellNew ? shellFor(navMode) : null;');
  });
});
