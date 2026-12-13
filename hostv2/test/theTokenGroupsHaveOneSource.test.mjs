// ─── RADIUS, TYPE, SPACE AND SIZE TOKENS HAVE ONE SOURCE (owner 12/12/2026: "always systematic, one source, tokenize") ──
// neuTokens.json holds them; theme.js sets --neu-r-*, --neu-t-*, --neu-sp-* and --neu-sz-* from it in one loop. A stylesheet
// that defines one by hand puts a second value on the same name, and the hand-set one wins on every element under [data-neu]
// (neu-states.css held --neu-r-key 18, --neu-r-card 24, --neu-r-row 16 against the file's 16, 26 and 14). USING a token is
// fine everywhere; DEFINING one is theme.js's alone.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const TOK = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8'));

describe('radius, type, space and size tokens', () => {
  it('no stylesheet defines one by hand', () => {
    const hand = [];
    for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of css.matchAll(/(--neu-(?:r|ty|sp|sz)-[A-Za-z]+)\s*:/g)) hand.push(f + ' ' + m[1]);
    }
    expect(hand).toEqual([]);
  });
  it('every one the stylesheets use is in the file, so theme.js sets it', () => {
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    const missing = [];
    for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.css'))) {
      const css = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, g, k] of css.matchAll(/var\(--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) if (!(k in (TOK[group[g]] || {}))) missing.push(f + ' --neu-' + g + '-' + k);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
