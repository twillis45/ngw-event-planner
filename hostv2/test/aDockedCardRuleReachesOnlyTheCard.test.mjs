// ─── A DOCKED CARD'S RULES REACH THE CARD, NOT EVERY SHEET UNDER IT (12/24/2026) ──
// With a card docked beside a part page (data-parts-beside), the card is the stagewrap's own `.sheet`: it takes the column
// geometry (left, right:0, width:auto, the plate margins, no scrim, no grabber). Those rules were written as a descendant
// (`[data-parts-beside] .sheet`), so a MODAL sheet opened from inside the page column (the paste-a-reply sheet, a shop
// line) took the card's `left` inside its narrow parent and drew 0 to 8px wide (hiringDepositConfirmedPaste HR10, tablet-land
// and tablet-tall, measured 12/24/2026 at ad45bfaaa: sheet rect width 0, left 657px inside a 262px page column).
// A rule for the docked card names it with the child combinator AND the card's own flag: `[data-parts-beside] > .sheet[aria-modal="false"]`
// (HostShellV2 sets aria-modal false only on the docked card). NeuItemSheet is drawn from the stage (createPortal into .stagewrap),
// so it too is a direct child of the stagewrap: `>` alone would still reach it.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
// Selectors are read from every stylesheet: a docked-card rule can live in any of them.
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.css'));
const selectors = files.flatMap((f) => {
  const css = strip(fs.readFileSync(path.join(SRC, f), 'utf8'));
  return [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',').map((s) => ({ f, s: s.trim().replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ') })));
}).map((x) => ({ ...x, s: x.s.replace(/:not\(\[data-parts-beside\]\)/g, '') })).filter(({ s }) => s.includes('data-parts-beside'));   // `:not([data-parts-beside])` is the page with nothing docked: it is not a card rule
// a descendant `.sheet`, `.sheet-scrim` or `.sheet-grabber` after the flag (not the child combinator, not `.sheet-body`, which a card's own head rule uses)
const REACHES_ANY_SHEET = /data-parts-beside[^ ]*(?: [^ >]+)* \.sheet(?:-scrim|-grabber)?(?![-\w])/;

describe('a docked card rule names the card with `>`', () => {
  it('(premise) the stylesheets carry docked-card rules to read', () => {
    expect(selectors.length).toBeGreaterThan(5);
    expect(selectors.some(({ s }) => /data-parts-beside[^ ]* > \.sheet\[aria-modal="false"\]/.test(s))).toBe(true);
  });
  it('a child-combinator rule on `.sheet` carries the docked card\'s own flag, so the stage-level modal is not the card', () => {
    const bare = selectors.filter(({ s }) => /data-parts-beside[^ ]* > \.sheet(?!-)(?!\[aria-modal="false"\])/.test(s)).map(({ f, s }) => f + ': ' + s);
    expect(bare).toEqual([]);
  });
  it('no data-parts-beside rule reaches a sheet by the descendant combinator', () => {
    const bad = selectors.filter(({ s }) => REACHES_ANY_SHEET.test(s)).map(({ f, s }) => f + ': ' + s);
    expect(bad).toEqual([]);
  });
});
