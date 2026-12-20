// Owner 12/19/2026: "tokenize and be systematic". neu-panel-top.css and neu-vp-bxb.css (the panel-top, gutter and plate-width rules and the Seats floor) read tokens
// (--neu-sp-*, --neu-sz-*, --neu-ty-*, --neu-r-*, --neu-c-*, neuTokens.json via theme.js): a rule that needs a number adds ONE token, it does not write px, rem, em, ms, s, a hex
// or rgb color, a viewport length or a z-index into the sheet. Breakpoint @media conditions and comments are not scanned. The literals the two sheets already held
// (clip-hiding 1px, outline widths, the screen-name type, the stage's viewport math) are the baseline in cssLiteralBaseline.json: a line may not gain a literal and no new line may
// carry one. Remove a literal and the baseline entry goes stale: the test says so, regenerate with CSS_LITERAL_BASELINE=write.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const FILES = ['neu-panel-top.css', 'neu-vp-bxb.css'];
const BASE = path.join(__dirname, 'cssLiteralBaseline.json');
const LIT = /#[0-9a-fA-F]{3,8}\b|(?<![\w.-])-?\d*\.?\d+(?:px|rem|em|ms|s|vh|vw)\b|z-index\s*:\s*\d+|\b(?:rgba?|hsla?)\(/g;
const scan = (file) => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '{');
  const out = {};
  for (const line of css.split('\n')) { const n = (line.match(LIT) || []).length; if (n) { const k = line.trim().replace(/\s+/g, ' '); out[k] = (out[k] || 0) + n; } }
  return out;
};
describe('the panel-top and Seats-floor sheets read tokens, not literals', () => {
  if (process.env.CSS_LITERAL_BASELINE === 'write') {
    it('writes the baseline', () => { fs.writeFileSync(BASE, JSON.stringify(Object.fromEntries(FILES.map((f) => [f, scan(f)])), null, 1) + '\n'); });
    return;
  }
  const base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
  for (const f of FILES) {
    it(`${f} gains no literal`, () => {
      const now = scan(f); const gained = [];
      for (const [k, n] of Object.entries(now)) if (n > (base[f][k] || 0)) gained.push(`${k.slice(0, 160)}  (${n} literal${n > 1 ? 's' : ''}, baseline ${base[f][k] || 0})`);
      expect(gained, 'a number goes in neuTokens.json (wired through theme.js) and the rule reads var(--neu-…)').toEqual([]);
    });
    it(`${f} has no stale baseline line`, () => {
      const now = scan(f); const stale = Object.keys(base[f]).filter((k) => !(k in now) || now[k] < base[f][k]);
      expect(stale, 'a literal was removed: regenerate the baseline (CSS_LITERAL_BASELINE=write)').toEqual([]);
    });
  }
});
