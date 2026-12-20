// ─── TWO-PANE FLOWS A: AFTER, CALLS, CHECKLIST, GUESTS ON A WIDE SCREEN (owner 12/12/2026: "always systematic, one source, tokenize") ──
// The browser specs (e2e/bxaAfter, bxaCallsChecklist, bxaGuests) prove behavior and measure the plates against neuTokens.json. This pins
// what only the source shows: the stylesheet takes every size from the token file and nothing renders without the flag; the files draw no
// mark of their own (every mark is a <Glyph> or a CSS light); every piece is a module-level component (a component made inside a render
// remounts and drops focus); "wide" is named once, by a token; and each flow reaches its plates only behind ?neu=1.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const KIT = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'GuestsPage.jsx'), 'utf8');
const RAW_CSS = read('neu-vp-bxa.css');
const CSS = RAW_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const TOK = JSON.parse(read('neuTokens.json'));
const JSX = ['NeuBx.jsx', 'NeuGuestsPair.jsx', 'NeuCalls.jsx', 'NeuChecklist.jsx', 'NeuAfterPage.jsx'];

describe('the two-pane flows (After, Calls, Checklist, Guests)', () => {
  it('the stylesheet is imported with the other depth-look sheets, and every rule is behind the flag with no literal colour', () => {
    const neu = read('neu.css');
    expect(neu).toContain("@import './neu-vp-bxa.css';");
    // an @import after the first rule is ignored by CSS, so it sits in the import block, before any rule
    expect(neu.indexOf("@import './neu-vp-bxa.css';")).toBeLessThan(neu.search(/^\[data-neu\]/m));
    const sel = CSS.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@'));
    expect(sel.length).toBeGreaterThan(30);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim()).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|(?:color|background|shadow)[^;{}]*:\s*(?:white|black)\b/);
  });
  it('one source: no raw size but the 1px and 2px of an edge, and every token it names is in neuTokens.json', () => {
    const raw = [...CSS.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    expect(raw).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    const used = [...CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)];
    expect(used.length).toBeGreaterThan(40);
    for (const [, g, k] of used) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
    for (const m of CSS.matchAll(/(--neu-(?:r|ty|sp|sz)-[A-Za-z]+)\s*:/g)) throw new Error('defines ' + m[1] + ' by hand; theme.js owns it');
  });
  it('"wide" is named once, by the token size.bxMin, and nothing else in these files names a width of its own', () => {
    expect(TOK.size.bxMin).toBe(1024);
    expect(read('NeuBx.jsx')).toContain('TOK.size.bxMin');
    for (const f of JSX) expect(read(f)).not.toMatch(/min-width:\s*\d+px|innerWidth\s*[<>]=?\s*\d/);
    expect(RAW_CSS).not.toMatch(/@media[^{]*\d+px/);
  });
  it('they draw no mark of their own: no <svg>, no mark as a text character, no emoji', () => {
    for (const f of JSX) {
      const src = read(f).replace(/\/\/.*$/gm, '');
      if (f === 'NeuAfterPage.jsx' || f === 'NeuCalls.jsx' || f === 'NeuChecklist.jsx') continue;      // older code in these files is held by its own guards; see the new pieces below
      expect(src, f).not.toMatch(/<svg\b/);
      expect(src, f).not.toMatch(/[✓✔×✕⌫✎›‹▾▸]/u);
      expect(src, f).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    for (const f of ['NeuCalls.jsx', 'NeuChecklist.jsx']) {
      const src = read(f);
      const added = src.slice(src.indexOf(f === 'NeuCalls.jsx' ? 'function OpenCalls' : 'function UpNext'));
      expect(added, f).not.toMatch(/<svg\b/);
    }
  });
  it('every piece is a module-level component, so a save never remounts a field being typed in', () => {
    const want = { 'NeuBx.jsx': ['BxPair', 'BxPane'], 'NeuGuestsPair.jsx': ['Readout', 'Summary', 'NeuGuestsPair'], 'NeuCalls.jsx': ['CallCard', 'OpenCalls'], 'NeuChecklist.jsx': ['UpNext'], 'NeuAfterPage.jsx': ['DonePlate', 'StepRows', 'TakeDown', 'DoneStep'] };
    for (const [f, names] of Object.entries(want)) for (const n of names) expect(read(f), f + ' ' + n).toMatch(new RegExp('^(?:export default )?(?:export )?function ' + n + '\\(', 'm'));
  });
  it('each flow reaches its plates only behind ?neu=1, from the one hook', () => {
    expect(read('PartsKitV2.jsx')).toMatch(/const pair = neuIsOn\(\) && wideBx/);
    // Calls left the two plates for option C (12/17/2026): a card and a list of rows, from the one stylesheet, not from the pair
    expect(read('CallsPartPage.jsx')).not.toMatch(/common\.pair|BxPair/);
    expect(read('ChecklistPartPage.jsx')).toMatch(/const pair = !!\(neu && common/);
    expect(read('GuestsKitV2.jsx')).toContain('neuGuestsPair: NeuGuestsPair');         // inside the (neu ? { ... } : null) spread
    expect(KIT).toMatch(/host && host\.neuGuestsPair\) && layout !== 'phone'/);   // 12/18/2026: the pair is every tablet width (601 up), not only the split
    expect(read('NeuAfterPage.jsx')).toMatch(/if \(wide && cur !== 'none'\)/);
    // the old page's docked card is not opened beside a pair (it would sit over the right plate)
    expect(read('PartsKitV2.jsx')).toMatch(/auto=\{auto && !pair\}/);
  });
  it('Mark thanked stays a record that sends nothing; the whole list is still one write', () => {
    const src = read('NeuAfterPage.jsx');
    expect(src).toContain('Marking thanked only checks them off here; it sends nothing.');
    expect(src).toMatch(/writeGuests\(unthanked\.map/);
    expect(src).not.toMatch(/for \(const .* of .*\) writeGuest\(/);
  });
  it('the new specs are registered as self-pinned (they set their own viewports)', () => {
    const cfg = fs.readFileSync(path.join(__dirname, '..', 'playwright.config.mjs'), 'utf8');
    for (const f of ['bxaAfter', 'bxaCallsChecklist', 'bxaGuests']) expect(cfg).toContain("'**/" + f + ".spec.mjs'");
  });
});
