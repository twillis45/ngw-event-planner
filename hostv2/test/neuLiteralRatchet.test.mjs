// ─── NO NEW BARE LITERALS IN neu-*.css (a ratchet, same house style as singleSourceRatchets) ───
// A declaration that is not a --custom-property definition may not carry a bare px/rem/ms, hex color, or z-index number
// (0 and the 1px hairline are allowed). Today's literals are the KNOWN list, test/neuLiteralKnown.json; a new one fails by name,
// and a known entry whose literal is gone fails as STALE, so the list only shrinks. Paying one down:
//   node scripts/neuLiteralCensus.mjs --write
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { census, allEntries, declarations, literals, KNOWN } from '../scripts/neuLiteralCensus.mjs';

const known = new Set(JSON.parse(fs.readFileSync(KNOWN, 'utf8')).entries);
const now = new Set(allEntries(census()));

describe('neu-*.css: bare literals are grandfathered, never growing', () => {
  it('(premise) the scanner finds the literals it should, and skips the ones it should not', () => {
    const d = (css) => declarations(css).flatMap(literals);
    expect(d('.a{padding:12px 0;color:#abc;z-index:5;transition:all 200ms}')).toEqual(['12px', '#abc', '5', '200ms']);
    expect(d('.a{padding:0 1px;--x:12px;color:var(--c);z-index:0;margin:-3px}')).toEqual(['-3px']);
    expect(d('@media (min-width:600px){.a{top:1.5rem}} /* .b{top:9px} */')).toEqual(['1.5rem']);
    expect(known.size).toBeGreaterThan(100);
  });
  it('no new bare literal', () => {
    expect([...now].filter((e) => !known.has(e)), 'use a token (neuTokens.json / theme.js) with var(), or, for a reviewed exception, node scripts/neuLiteralCensus.mjs --write --force').toEqual([]);
  });
  it('no stale entry: a known literal that is gone leaves the list', () => {
    expect([...known].filter((e) => !now.has(e)), 'run: node scripts/neuLiteralCensus.mjs --write').toEqual([]);
  });
});
