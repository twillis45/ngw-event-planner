// ─── EVERY GLYPH TONE CLEARS 3:1 ON EVERY GROUND, IN BOTH THEMES (12/7/2026) ──
//
// UX_12: a graphic that carries meaning holds 3:1 against its background at
// every stop, "checked by a test, not by eye". Text holds 4.5:1
// (statusInkClearsItsTint); a drawn mark holds 3:1 (WCAG 1.4.11).
//
// A glyph never picks a color of its own. It takes one of the tones in
// GLYPH_TONES (glyphs.jsx), and styles.css maps each tone to its token once:
//   structural --muted   done --ok   attention --warn   selected/maybe --steel-soft   declined --danger
// Never bare --steel: it runs about 2.9:1 on the dark ground.
//
// This resolves the tokens theme.js really writes (test/support/tokens.mjs) and
// measures each tone against the grounds a glyph sits on, bare and under every
// stop of --canvas-glow (the glow stays put while content scrolls, so any row
// can sit under its top stop). It also pins the stylesheet to the table, so a
// tone cannot be renamed in one place and drift in the other.
//
// LATE VS THE NORMAL DOT (calendar, W1). Before W1 the month marked a late day
// with an amber dot beside muted dots. Both are text-grade inks, dark in light
// and light in dark, so the pair is 1.39:1 in light and 1.17:1 in dark: no
// color change can separate them, and no neutral can sit 3:1 from amber AND 3:1
// from the dark page (the band is empty). So late is carried by SHAPE: a ring
// where a normal day has a dot (tone warn, hollow). This file measures the pair
// and holds the ring itself to 3:1 on every ground it sits on.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, over, ratio, resolve } from './support/tokens.mjs';
import { GLYPH_TONES } from '../src/glyphs.jsx';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CSS = fs.readFileSync(path.join(HERE, '../src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const FLOOR = 3;
const GLOWED = ['--bg', '--sheet-ground'];
const OPAQUE = ['--card', '--bg-band'];
const grounds = (t) => {
  const glow = (t['--canvas-glow'].match(/rgba?\([^)]+\)/g) || []).map(parse);
  return [
    ...GLOWED.flatMap((g) => {
      const base = parse(t[g]);
      return [{ name: g, rgb: base }, ...glow.map((s, i) => ({ name: `${g} + glow stop ${i}`, rgb: over(s, base) }))];
    }),
    ...OPAQUE.map((g) => ({ name: g, rgb: parse(t[g]) })),
    // A picked calendar day: --steel-tint laid on the page (.cal-cell.is-picked).
    { name: 'picked cell (--steel-tint on --bg)', rgb: over(parse(t['--steel-tint']), parse(t['--bg'])) },
  ];
};
const r2 = (n) => Math.round(n * 100) / 100;

describe('the tone table is the stylesheet', () => {
  it('names the five tones the owner ruled', () => {
    expect(GLYPH_TONES).toEqual({ muted: '--muted', ok: '--ok', warn: '--warn', steel: '--steel-soft', danger: '--danger' });
  });
  it('styles.css paints each tone with its token, and nothing else', () => {
    const painted = Object.fromEntries([...CSS.matchAll(/\.gl\[data-tone="([\w-]+)"\]\s*\{\s*color\s*:\s*var\((--[\w-]+)\)\s*;?\s*\}/g)].map((m) => [m[1], m[2]]));
    expect(painted).toEqual(GLYPH_TONES);
  });
});

for (const theme of ['light', 'dark']) {
  describe(`glyph tones, ${theme}`, () => {
    it(`every tone clears ${FLOOR}:1 on every ground, at every glow stop`, async () => {
      const t = await resolve(theme);
      const fails = [];
      for (const [tone, token] of Object.entries(GLYPH_TONES)) {
        for (const g of grounds(t)) {
          const r = ratio(over(parse(t[token]), g.rgb), g.rgb);
          if (r < FLOOR) fails.push(`${tone} (${token}) on ${g.name}: ${r2(r)}`);
        }
      }
      expect(fails).toEqual([]);
    });

    it('measures late against the normal dot, and holds the late ring to 3:1', async () => {
      const t = await resolve(theme);
      const late = parse(t[GLYPH_TONES.warn]);
      const dot = parse(t[GLYPH_TONES.muted]);
      const pair = r2(ratio(late, dot));
      process.stdout.write(`[glyph tones] ${theme}: late (warn) vs normal dot (muted) ${pair}:1; late ring on the page ${r2(ratio(late, parse(t['--bg'])))}:1, on a picked day ${r2(ratio(late, over(parse(t['--steel-tint']), parse(t['--bg']))))}:1\n`);
      // Why shape and not color: the tones cannot be told apart, so this is the number that says the ring is needed.
      expect(pair, 'if the palette ever separates them, the ring may become a dot again').toBeLessThan(FLOOR);
      for (const g of grounds(t)) expect(ratio(over(late, g.rgb), g.rgb), `late ring on ${g.name}`).toBeGreaterThanOrEqual(FLOOR);
    });
  });
}
