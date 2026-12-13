// ─── AFTER IN THE DEPTH LOOK: the rules the build can't see (owner 12/12/2026: "always systematic, one source, tokenize") ──
// The browser spec (e2e/afterInTheDepthLook) proves behavior and measures sizes. This pins what only the source shows:
// the stylesheet takes every size from the token file and nothing renders without the flag; the page draws no mark of its
// own (every mark is a <Glyph>), keeps each step a module-level component (a component made inside a render remounts and
// drops focus: #417), and is reached only behind ?neu=1.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const CSS = read('neu-after.css').replace(/\/\*[\s\S]*?\*\//g, '');
const PAGE = read('NeuAfterPage.jsx');
const RUN = read('NeuThanksRun.jsx');
const STAGE = read('AfterPage.jsx');
const TOK = JSON.parse(read('neuTokens.json'));

describe('After in the depth look', () => {
  it('the stylesheet is imported, behind the flag, with no literal colour', () => {
    expect(read('neu.css')).toContain("@import './neu-after.css';");
    const sel = CSS.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@'));
    expect(sel.length).toBeGreaterThan(20);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim()).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
  it('one source: no raw size but the 1px and 2px of an edge, and every token it names is in neuTokens.json', () => {
    const raw = [...CSS.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    // 15px is the lit CTA's label and 20px the done plate's headline: type sizes the canvas draws once, not shared by another screen.
    expect(raw.filter((n) => !['15', '20'].includes(n))).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    for (const [, g, k] of CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
  });
  it('the page draws no mark of its own: no <svg>, no mark as a text character, no emoji', () => {
    for (const src of [PAGE, RUN]) {
      expect(src).not.toMatch(/<svg\b/);
      expect(src).not.toMatch(/[✓✔×✕⌫✎›‹▾▸]/u);
      expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    for (const name of ['tick', 'gift', 'caret']) expect(PAGE).toContain('name="' + name + '"');
  });
  it('every step is a module-level component, so a save never remounts the field being typed in', () => {
    for (const fn of ['TurnoutStep', 'ThanksStep', 'RecapStep', 'LessonStep', 'DoneStep', 'GiftFields', 'Token', 'MoneyRow', 'Hero']) expect(PAGE).toMatch(new RegExp('^function ' + fn + '\\(', 'm'));
    const body = PAGE.slice(PAGE.indexOf('export default function NeuAfterPage'));
    expect(body).not.toMatch(/(?:const|let)\s+[A-Z]\w*\s*=\s*\(?[^=]*=>\s*\(?\s*</);
  });
  it('it is reached only behind ?neu=1, with the page’s own writers and rows', () => {
    expect(STAGE).toMatch(/p\.partsNew && neuOn\(/);
    expect(STAGE).toContain('<NeuAfterPage {...p} recordTurnout={recordTurnout} saveLesson={saveLesson} moneyRows={moneyRowsFor(p)}');
  });
});
