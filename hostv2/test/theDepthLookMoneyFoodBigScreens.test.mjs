// ─── MONEY AND FOOD ON A TABLET AND A LAPTOP: the rules the build can't see (owner 12/12/2026: "always systematic, one source, tokenize") ──
// The browser spec (e2e/moneyAndFoodOnABigScreen) measures the screens against the boards. This pins what only the source shows: the
// stylesheet takes every size from the token file, draws no literal colour, renders nothing without the flag and is imported once
// from neu.css; the pieces draw no mark of their own (every mark is a <Glyph>), are module-level components, and the two part pages
// reach them only behind ?neu=1 and past the phone.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const CSS = read('neu-vp-money.css').replace(/\/\*[\s\S]*?\*\//g, '');
const PARTS = read('NeuVpParts.jsx');
const KIT = read('PartsKitV2.jsx');
const TOK = JSON.parse(read('neuTokens.json'));

describe('money and food on a tablet and a laptop', () => {
  it('the stylesheet is imported once, behind the flag, with no literal colour', () => {
    expect(read('neu.css').match(/@import '\.\/neu-vp-money\.css';/g)).toHaveLength(1);
    const sel = CSS.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@') && !/^\d+%$/.test(s));
    expect(sel.length).toBeGreaterThan(20);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim(), part).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it('one source: no raw size but the 1px and 2px of an edge (and the breakpoints), every token it names is in neuTokens.json', () => {
    const noMedia = CSS.replace(/@media[^{]*\{/g, '{');                 // a breakpoint is a viewport width, not a control size
    const raw = [...noMedia.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    expect(raw).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    for (const [, g, k] of CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) expect(TOK[group[g]], g + '-' + k).toHaveProperty('' + k);
  });
  it('the pieces draw no mark of their own: no <svg>, no mark as a text character, no emoji; each is a module-level component', () => {
    expect(PARTS).not.toMatch(/<svg\b/);
    expect(PARTS).not.toMatch(/[✓✔×✕⌫✎›‹▾▸]/u);
    expect(PARTS).not.toMatch(/\p{Extended_Pictographic}/u);
    for (const name of ['tick', 'chevron', 'ring']) expect(PARTS).toContain('name="' + name + '"');
    for (const fn of ['NeuStepCard', 'NeuStartToFinish', 'NeuListWell', 'NeuBringing', 'NeuWellLegend']) expect(PARTS).toMatch(new RegExp('^export function ' + fn + '\\(', 'm'));
    expect(PARTS).not.toMatch(/(?:const|let)\s+[A-Z]\w*\s*=\s*\(?[^=]*=>\s*\(?\s*</);
  });
  it('the part pages reach them only behind ?neu=1 and past the phone', () => {
    expect(KIT).toMatch(/const wide = neu && layout !== 'phone' && !q && !mDone && !!mb && well;/);
    expect(KIT).toMatch(/const wide = neuIsOn\(\) && layout !== 'phone' && !s\.qs\.length && !doneCopy && !noKitchen && !!stepGo;/);
  });
});
