// ─── THE AIRLINE LOGO TILE IN DARK (owner 12/14/2026: "in dark the airline logos have gradient fill of white; either make it a solid fill with edge or get rid of the fill") ───
// Ruling taken (not the owner's second option): a SOLID white fill with a 1px edge. The logos are owner-supplied, full color, and many have dark glyphs, so taking the white ground
// away would leave them unreadable on the dark page. Cause measured first: `.neu-fl-mark.has-logo` sets a white background and inherits `box-shadow:var(--neu-carve)` from `.neu-fl-mark`;
// in dark the carve's two inset shadows paint a lit-to-dark gradient over that white. Written FIRST and watched fail on the unfixed code (12/14/2026).
// The tile class is shared by every surface that names an airline, so it is measured on four: a Compare row, the side panel, "What choosing changes", and a Drafts row.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, KEPT4, withOptions, DESKTOP } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

const SURFACES = {
  'a Compare row': { open: (page, theme) => boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }), scope: '[data-fare-row]' },
  'the side panel': { open: (page, theme) => boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }), scope: '[data-flights-panel]' },
  'What choosing changes': { open: (page, theme) => boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }), scope: '.neu-fl-changes' },
  'a Drafts row': { open: async (page, theme) => { const fl = await boot(page, { ...DESKTOP, theme }); await pasteDrafts(page, fl); return fl; }, scope: '[data-paste-draft]' },
};
// the tile, as drawn: its fill, its shadow layers, its edge, its size, and whether the logo inside is still full color
const readTiles = (page, scope) => page.evaluate((scope) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const groundOf = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); let base = { r: 30, g: 32, b: 36, a: 1 };
    for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 }; } return base; };
  const ratio = (fg, bg) => { const a = lum(fg); const b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const root = document.querySelector(scope); if (!root) return null;
  return [...root.querySelectorAll('.neu-fl-mark.has-logo')].map((t) => { const cs = getComputedStyle(t); const r = t.getBoundingClientRect(); const img = t.querySelector('img'); const ic = img && getComputedStyle(img);
    const edge = parse(cs.borderTopColor); const ground = groundOf(t.parentElement);
    return { logo: t.getAttribute('data-mark-logo'), wide: t.classList.contains('is-wide'), bg: cs.backgroundColor, bgImage: cs.backgroundImage, shadow: cs.boxShadow, inset: /inset/.test(cs.boxShadow), borderW: cs.borderTopWidth, borderStyle: cs.borderTopStyle,
      edgeRatio: edge && cs.borderTopWidth !== '0px' ? Math.round(ratio(edge, ground) * 100) / 100 : 0, w: r.width, h: r.height, filter: ic ? ic.filter : null, imgW: img ? img.getBoundingClientRect().width : 0, imgH: img ? img.getBoundingClientRect().height : 0 }; });
}, scope);

for (const [name, s] of Object.entries(SURFACES)) {
  test('dark: the logo tile on ' + name + ' is a flat white fill, no inset shadow, a 1px edge that reads at 3:1, the logo untouched', async ({ page }) => {
    await s.open(page, 'dark');
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    const tiles = await readTiles(page, s.scope); expect(tiles && tiles.length, 'tiles on ' + name).toBeGreaterThan(0);
    for (const t of tiles) {
      expect(t.bg, t.logo + ' fill').toBe('rgb(255, 255, 255)');
      expect(t.bgImage, t.logo + ' has no gradient').toBe('none');
      expect(t.inset, t.logo + ' has no inset shadow layer: ' + t.shadow).toBe(false);
      expect(t.borderW, t.logo + ' edge width').toBe('1px'); expect(t.borderStyle).toBe('solid');
      expect(t.edgeRatio, t.logo + ' edge against its ground').toBeGreaterThanOrEqual(3);
      expect(t.filter, t.logo + ' keeps its full color').toBe('none');
      expect(t.h, t.logo + ' tile height').toBe(32); expect(t.w, t.logo + ' tile width').toBe(t.wide ? 64 : 32);
      expect(t.imgH, 'the logo keeps its 26px of room').toBe(26);
    }
  });
  test('light: the logo tile on ' + name + ' is exactly what it was (white, the carve shadow, no edge)', async ({ page }) => {
    await s.open(page, 'light');
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light');
    const tiles = await readTiles(page, s.scope); expect(tiles && tiles.length).toBeGreaterThan(0);
    for (const t of tiles) {
      expect(t.bg).toBe('rgb(255, 255, 255)'); expect(t.bgImage).toBe('none'); expect(t.inset, 'the light carve is still there').toBe(true); expect(t.borderW).toBe('0px');
      expect(t.h).toBe(32); expect(t.w).toBe(t.wide ? 64 : 32); expect(t.imgH).toBe(26);
    }
  });
}
