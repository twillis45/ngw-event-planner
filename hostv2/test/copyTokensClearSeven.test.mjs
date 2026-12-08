// ─── GRAY COPY READS AT 7:1 (owner, 12/5/2026: "Steel is still the accent. But
// need more copy contrast for readability."; option B chosen from the renders) ─
//
// Measured on main by walking 2,834 visible text nodes on ten screens, light
// and dark, 390 and 1194: every gray copy token cleared the 4.5:1 floor, and
// 815 of 1,734 gray copy nodes sat under 7:1. The class is the TOKENS, not the
// sizes: the row subtitles ("Safety — plan this first") and helper lines are
// 13–15px and read --muted at 6.45–7.5:1, and the kit's guide line reads its
// --ink-2 mix at 6.97 in light. So the rule is by role:
//
//   - copy tokens (--ink-soft, --muted, --faint, --carbon-muted, the kit's
//     --ink-2) clear 7:1 on every plain ground they sit on;
//   - and 4.5:1 under the canvas glow's top stop over the page;
//   - --muted sits a real luminance step (>= 1.10) from --ink-soft, so the two
//     gray tiers stay two tiers (lightModeClearsAA holds the same pair);
//   - steel stays the accent: --steel and --cta-grad are pinned to what they
//     were, so a contrast change cannot move them.
//
// This runs applyStudioMatte against a stub document (statusInkClearsItsTint's
// method) and measures what it writes. The delivery check is the e2e
// copyReadsAtSevenToOne.spec.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse, over, lum, ratio, resolve } from './support/tokens.mjs';
const r2 = (n) => Math.round(n * 100) / 100;

// The kit's second ink is a mix of --ink into --bg (guestsKitSkin.css); read
// its share from the one line that defines it.
const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = fs.readFileSync(path.join(HERE, '../src/guestsKitSkin.css'), 'utf8');
const INK2 = KIT.match(/--ink-2:\s*color-mix\(in srgb, var\(--ink\) (\d+)%, var\(--bg\)\)/);
const ink2 = (t) => {
  const p = Number(INK2[1]) / 100;
  const [a, b] = [parse(t['--ink']), parse(t['--bg'])];
  return [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(1);
};

// The kit's raised row (--raised-2) is the panel mixed toward the ink: a
// plain ground the e2e found --muted on (6.81:1 at B's render value in dark).
const RAISED = KIT.match(/--raised-2:\s*color-mix\(in srgb, var\(--card\) (\d+)%, var\(--ink\)\)/);
const raised2 = (t) => {
  const p = Number(RAISED[1]) / 100;
  const [a, b] = [parse(t['--card']), parse(t['--ink'])];
  return [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(1);
};

const TARGET = 7;
const FLOOR = 4.5;
// Plain grounds each copy token sits on (measured: --card, --bg/--sheet-ground,
// the band, and The Day's --carbon for --carbon-muted).
const GROUNDS = { '--ink-soft': ['--bg', '--card', '--bg-band'], '--muted': ['--bg', '--card', '--bg-band'], '--faint': ['--bg', '--card'], '--carbon-muted': ['--carbon', '--card'] };

for (const theme of ['light', 'dark']) {
  describe(`gray copy, ${theme}`, () => {
    it('every copy token clears 7:1 on every plain ground it sits on', async () => {
      const t = await resolve(theme);
      const under = [];
      for (const [tok, gs] of Object.entries(GROUNDS)) for (const g of gs) {
        const bg = parse(t[g]);
        const r = ratio(over(parse(t[tok]), bg), bg);
        if (r < TARGET) under.push(`${tok} on ${g}: ${r2(r)}`);
      }
      const row = raised2(t);
      for (const tok of ['--ink-soft', '--muted']) { // the kit's --ink-3 is --muted
        const r = ratio(over(parse(t[tok]), row), row);
        if (r < TARGET) under.push(`${tok} on the kit's --raised-2: ${r2(r)}`);
      }
      const bg = parse(t['--bg']);
      const k = ratio(ink2(t), bg);
      if (k < TARGET) under.push(`kit --ink-2 on --bg: ${r2(k)}`);
      expect(under).toEqual([]);
    });

    it('and 4.5:1 under the glow\'s top stop over the page', async () => {
      const t = await resolve(theme);
      const top = parse(t['--canvas-glow'].match(/rgba?\([^)]+\)/)[0]);
      const bg = over(top, parse(t['--bg']));
      const under = ['--ink-soft', '--muted', '--faint'].map((tok) => [tok, ratio(over(parse(t[tok]), bg), bg)])
        .concat([['kit --ink-2', ratio(ink2(t), bg)]])
        .filter(([, r]) => r < FLOOR).map(([tok, r]) => `${tok}: ${r2(r)}`);
      expect(under).toEqual([]);
    });

    it('the gray tiers stay a real step apart, below --ink', async () => {
      const t = await resolve(theme);
      const [soft, muted, ink] = ['--ink-soft', '--muted', '--ink'].map((k) => lum(parse(t[k])));
      const [hi, lo] = [soft, muted].sort((a, b) => b - a);
      expect(r2((hi + 0.05) / (lo + 0.05))).toBeGreaterThanOrEqual(1.10);
      // --ink outranks both, in its own direction.
      if (theme === 'dark') expect(ink).toBeGreaterThan(Math.max(soft, muted, lum(ink2(t))));
      else expect(ink).toBeLessThan(Math.min(soft, muted, lum(ink2(t))));
    });

    it('steel stays the accent: --steel and --cta-grad do not move', async () => {
      const t = await resolve(theme);
      const { light, dark } = await import('@app/theme/palette');
      const b = theme === 'light' ? light : dark;
      expect(t['--steel']).toBe(b.steelBlue);
      expect(t['--cta-grad']).toBe(`linear-gradient(180deg, ${b.steelBlueCtaLight} 0%, ${b.steelBlueGradientTop} 52%, ${b.steelBlueCtaDeep} 100%)`);
    });
  });
}
