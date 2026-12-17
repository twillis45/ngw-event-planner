// ─── SEARCH FINDS WHAT THE TILES NAME (owner 12/17/2026, P4-2, finding #205: one search index) ───────────────
// "venue" returned "Nothing matches" while a tile was named Venue. Search now reads the tiles' own names (src/searchIndex.js), the
// parts' names (partTitle) and the saved place. Real search, real tap: type a word, land on the part. At 390 and 1440, dark and light.
// Measured in the page, not looked at: the theme really applied (data-theme and the page's background), every result row at least 44px
// tall, every text/background pair in the search sheet at least 4.5:1, no sideways scroll. Renders: review-artifacts/p2-3-p4-2/.
import { test, expect, settled, goToStage, partTitle, sheetSettled } from './fixtures.mjs';
import { newPage, seedPlan } from './focusLandingKit.mjs';
import path from 'path';

const SHOTS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'review-artifacts', 'p2-3-p4-2');
const CLOCK = '2026-12-17T10:00:00';
const EV = {
  id: 'search-tiles', name: 'Maya’s 30th', type: 'Birthday Party', createdAt: '2026-11-20', date: '2027-03-20', startTime: '18:00', startTimeSource: 'host',
  venue: 'Lakeside Pavilion', venueAddress: '12 Shore Rd, Annapolis, MD 21401', venueConfirmed: true,
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', guests: [{ id: 'g1', name: 'Wanda Quillfeather', rsvp: 'Yes', email: 'w@example.com' }],
  vendors: [], budget: [], timeline: [], totalBudget: 1800, foodChoices: {},
};
const VPS = [{ name: '390', w: 390, h: 844, touch: true, mobile: true }, { name: '1440', w: 1440, h: 900 }];

const openSearch = async (page, vp) => {
  if (vp.w < 700) { await goToStage(page, 'Your plan'); await page.locator('[data-phone-search]').click(); }
  else await page.keyboard.press('Control+k');
  await expect(page.locator('.palette')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Search places and plans' })).toBeFocused();
};
const typeQ = async (page, q) => { await page.getByRole('combobox', { name: 'Search places and plans' }).fill(q); await page.waitForTimeout(150); };

const measure = (page) => page.evaluate(() => {
  const panel = document.querySelector('.palette');
  const rgb = (s) => { const m = String(s).match(/[\d.]+/g) || []; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] }; };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const behind = (el) => { const stack = []; for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.a > 0) stack.push(c); if (c.a >= 1) break; } let base = { r: 255, g: 255, b: 255, a: 1 }; for (const c of stack.reverse()) base = over(c, base); return base; };
  const out = { theme: document.documentElement.getAttribute('data-theme'), bodyBg: getComputedStyle(document.body).backgroundColor, overflowX: document.documentElement.scrollWidth - innerWidth, short: [], low: [] };
  for (const b of panel.querySelectorAll('.palette-row, .palette-done')) {
    // The neu pop-up's Done is a 40px disc whose ::after reaches 2px past it (neu-pop.css): the tap area is the disc plus that reach.
    const a = getComputedStyle(b, '::after'), reach = a.position === 'absolute' ? Math.max(0, -parseFloat(a.top) || 0) : 0;
    const r = b.getBoundingClientRect(), h = r.height + 2 * reach, w = r.width + 2 * reach;
    if (r.width && r.height && (h < 43.5 || w < 43.5)) out.short.push((b.className || b.tagName) + ' ' + Math.round(w) + 'x' + Math.round(h));
  }
  for (const el of panel.querySelectorAll('*')) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const k = ratio(over(rgb(cs.color), behind(el)), behind(el));
    if (k < 4.5) out.low.push(own.slice(0, 40) + ' ' + k.toFixed(2));
  }
  return out;
});
const lightness = (rgbStr) => { const m = String(rgbStr).match(/[\d.]+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };

for (const vp of VPS) {
  test(`${vp.name}: typing "venue" finds Venue and opens it; a saved place name, "food" and a part's own name find theirs; nonsense finds nothing`, async ({ browser }) => {
    const { ctx, page } = await newPage(browser, vp);
    await seedPlan(page, EV, CLOCK, 'dark');
    await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1');
    await settled(page);
    await openSearch(page, vp);
    const rows = page.locator('[data-palette-group="places"] .palette-row');
    // "venue": the tile named Venue.
    await typeQ(page, 'venue');
    await expect(rows.first()).toContainText('Venue');
    // The saved place name finds the same row, and the row says which place.
    await typeQ(page, 'lakeside');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Venue');
    await expect(rows.first()).toContainText('Lakeside Pavilion');
    await typeQ(page, 'shore rd');
    await expect(rows).toHaveCount(1);
    // "food" and its old words find Food, drinks & supplies.
    for (const q of ['food', 'spread']) { await typeQ(page, q); await expect(page.locator('.palette-row', { hasText: 'Food, drinks & supplies' })).toHaveCount(1); }
    // A part's own name finds the door that holds it ("Where it happens" is the place part's name).
    await typeQ(page, 'where it happens');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Venue');
    // Nothing the plan does not hold: no guest names, no invented word. The empty wording is unchanged.
    for (const q of ['quillfeather', 'zzzqx']) { await typeQ(page, q); await expect(page.locator('.palette-empty')).toHaveText(`Nothing matches “${q}”.`); }
    // Tap the Venue result: it lands on the Venue part.
    await typeQ(page, 'venue');
    await rows.first().click();
    await sheetSettled(page);
    await expect(partTitle(page)).toHaveText('Venue', { timeout: 10_000 });
    await ctx.close();
  });
  for (const theme of ['dark', 'light']) {
    test(`${vp.name} ${theme}: the search sheet is measured and photographed`, async ({ browser }) => {
      const { ctx, page } = await newPage(browser, vp);
      await seedPlan(page, EV, CLOCK, theme);
      await page.goto(`?elegant=1&neu=1&theme=${theme}&noanalytics=1`);
      await settled(page);
      await openSearch(page, vp);
      await typeQ(page, 'venue');
      await page.waitForTimeout(500);
      const m = await measure(page);
      // The theme really applied: the attribute and the page's own ground agree with it.
      expect(m.theme).toBe(theme);
      expect(lightness(m.bodyBg) > 0.5).toBe(theme === 'light');
      expect(m.short).toEqual([]);
      expect(m.low).toEqual([]);
      expect(m.overflowX).toBeLessThanOrEqual(0);
      await page.screenshot({ path: path.join(SHOTS, `search-venue-${vp.name}-${theme}.png`) });
      await typeQ(page, '');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(SHOTS, `search-empty-field-${vp.name}-${theme}.png`) });
      await ctx.close();
    });
  }
}
