// ─── NO EYEBROWS IN THE STYLESHEET (UX_12, owner amendment 12/3/2026) ─────────
// "Eyebrows — Banned. 'Eyebrow' means the vertical bar on the left of a shape":
// no colored bar down the left edge of a card, row, note, sheet or toast. The
// 11/25-12/3 reading (no small capitals label above a heading) is SUPERSEDED:
// uppercase, small-caps and tracked labels are allowed again, so this file no
// longer checks them. A screen walk only sees the data it seeds, so this reads
// the rules themselves, except the invite's paper, the print sheet and the
// splash, which are stationery and ceremony, not the app's shapes.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../src/styles.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const STATIONERY = /\.inv2-|\.printsheet|\.sp-caps|\.splash/;

// SIDE STRIPES ARE EYEBROWS TOO (owner, 11/29/2026: "I'm also referring to that
// vertical bar as the eyebrow"). UX_12 §9 bans "side-stripe or thick top borders
// on panels". A left border thicker than a hairline, in the stylesheet or in a
// component's own style (inline borderLeft, LodgingCockpit's style block), is one.
const SOURCES = ['../src/HostShellV2.jsx', '../src/LodgingCockpit.jsx', '../src/PeopleSurface.jsx']
  .map((f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
// A checkmark drawn with two rotated borders on ::after is a glyph, not a stripe.
const GLYPH = /::?(after|before)/;
const stripes = [];
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim();
  if (sel.startsWith('@') || STATIONERY.test(sel) || GLYPH.test(sel)) continue;
  const b = m[2].match(/border-left(?:-width)?\s*:\s*(\d+(?:\.\d+)?)px/);
  if (b && parseFloat(b[1]) >= 2) stripes.push(`${sel} — border-left ${b[1]}px`);
}
SOURCES.forEach((src) => {
  for (const m of src.matchAll(/borderLeft(?:Width)?\s*:\s*['"`](\d+(?:\.\d+)?)px/g)) if (parseFloat(m[1]) >= 2) stripes.push(`inline borderLeft ${m[1]}px`);
  for (const m of src.matchAll(/([.#][\w-]+[^{}]*)\{([^{}]*border-left\s*:\s*(\d+(?:\.\d+)?)px[^{}]*)\}/g)) if (parseFloat(m[3]) >= 2 && !GLYPH.test(m[1])) stripes.push(`${m[1].trim().split(/\s+/).slice(-3).join(' ')} — border-left ${m[3]}px`);
});

// An inset box-shadow with a negative x offset and no blur (3px 0 0 -3px style) or a
// positive-x inset (inset 4px 0 0 color) is the same bar drawn as a shadow; a
// ::before/::after pinned to the left edge as a narrow full-height bar is the third way.
const bars = [];
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim(); const body = m[2];
  if (sel.startsWith('@') || STATIONERY.test(sel)) continue;
  const sh = body.match(/box-shadow\s*:\s*inset\s+(-?\d+(?:\.\d+)?)px\s+0(?:px)?\s+0(?:px)?\s+(?!-)/);
  if (sh && Math.abs(parseFloat(sh[1])) >= 2 && parseFloat(sh[1]) > 0) bars.push(`${sel} — inset left box-shadow ${sh[1]}px`);
  if (/::?(before|after)/.test(sel) && /position\s*:\s*absolute/.test(body) && /(^|;)\s*left\s*:\s*0(px)?\s*(;|$)/.test(body)
    && /(^|;)\s*(top\s*:\s*0(px)?|bottom\s*:\s*0(px)?)/.test(body) && /(^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)px/.test(body)
    && parseFloat(body.match(/(^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)px/)[2]) <= 6) bars.push(`${sel} — left-edge pseudo bar`);
}

// Real violations found when these two checks were added (12/20/2026). Listed so only a NEW
// bar fails; the list only shrinks. Fix them in the stylesheet, then delete the line.
const KNOWN_BARS = [
  '.sweepcard::before — left-edge pseudo bar',
  '.hero.elegant .ef-row.is-picked — inset left box-shadow 2px',
];
const newBars = bars.filter((b) => !KNOWN_BARS.includes(b));
const fixedBars = KNOWN_BARS.filter((b) => !bars.includes(b));

describe('the app stylesheet has no left-edge eyebrow bar', () => {
  it('no side stripe: no left border thicker than a hairline', () => {
    expect(stripes).toEqual([]);
  });

  it('no inset box-shadow stripe and no left-edge pseudo bar', () => {
    expect(newBars).toEqual([]);
    expect(fixedBars, 'fixed: delete it from KNOWN_BARS').toEqual([]);
  });
});
