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
// A selector is read as compounds joined by combinators. Every compound that names a sheet class (`.sheet`, `.sheet-scrim`, `.sheet-grabber`, with any tag or
// class beside it: `div.sheet`, `.x.sheet`) must be the docked card itself, i.e. joined to the flag compound by `>` and carrying the card's own mark
// (`.sheet[aria-modal="false"]`; the scrim rule excludes the item sheet's scrim) , or sit beneath such a card compound earlier in the same selector.
const SHEET_CLASS = /\.sheet(?:-scrim|-grabber)?(?![-\w])/;
const isCard = (c) => (/\.sheet(?![-\w])/.test(c) && /\[aria-modal="false"\]/.test(c)) || (/\.sheet-scrim(?![-\w])/.test(c) && /:not\(\.neu-item-scrim\)/.test(c));
const offenders = (sel) => {
  const parts = sel.split(/ (>) | /).filter(Boolean);   // compounds and the `>` between them
  const flagAt = parts.findIndex((c) => c.includes('data-parts-beside'));
  let underCard = false;
  for (let k = flagAt + 1; k < parts.length; k++) {
    const c = parts[k];
    if (c === '>') continue;
    if (!SHEET_CLASS.test(c)) continue;
    const direct = parts[k - 1] === '>' && k - 2 === flagAt;
    if (isCard(c) && (direct || underCard)) { underCard = true; continue; }
    if (underCard) continue;
    return true;
  }
  return false;
};

describe('a docked card rule names the card with `>`', () => {
  it('(premise) the stylesheets carry docked-card rules to read', () => {
    expect(selectors.length).toBeGreaterThan(5);
    expect(selectors.some(({ s }) => /data-parts-beside[^ ]* > \.sheet\[aria-modal="false"\]/.test(s))).toBe(true);
  });
  it('every sheet-class compound after the flag is the docked card (`>` and its own mark) or sits beneath it', () => {
    const bad = selectors.filter(({ s: sel }) => offenders(sel)).map(({ f, s: sel }) => f + ': ' + sel);
    expect(bad).toEqual([]);
  });
});
