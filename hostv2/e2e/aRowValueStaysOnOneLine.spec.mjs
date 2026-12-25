// A ROW'S RIGHT-HAND VALUE STAYS ON ONE LINE (owner phone shot, Android Chrome ~412 wide, light): on the Food page
// "The list" showed Supplies' count as "0 of" over "8" and "How it's sourced" showed "Grocery · one-stop" on two lines,
// because the shared kit row (.gk .row .val) let the value shrink so the long left description could keep its width.
// The value now keeps its own width and the description wraps instead. Measured: every value in a kit row paints on one
// line (one distinct line top across its text rects) at 360, 390 and 412, light and dark, and the page does not scroll sideways.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'row-val-one-line', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, w, theme) => {
  await page.setViewportSize({ width: w, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&theme=' + theme);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
};

// distinct line tops of a value's text: 1 = one line
const lineCount = (loc) => loc.evaluate((el) => {
  const r = document.createRange(); r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))).size;
});

for (const theme of ['light', 'dark']) {
  for (const w of [360, 390, 412]) {
    test(`kit row values are one line at ${w}, ${theme}`, async ({ page }) => {
      await boot(page, w, theme);
      const vals = page.locator('[data-parts-kit="food"] .row .val');
      const n = await vals.count();
      expect(n).toBeGreaterThan(3); // sourcing + the list's groups
      const texts = [];
      for (let i = 0; i < n; i++) {
        const v = vals.nth(i);
        texts.push((await v.innerText()).trim());
        expect(await lineCount(v), `value "${texts[i]}" wraps at ${w}`).toBe(1);
      }
      expect(texts.some((t) => /^0 of \d+$/.test(t)) && texts.some((t) => /one-stop/.test(t))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }
}
