// ─── ROUND FOUR, PHONE: A LONG PLAN NAME (?neu=1; independent measure of 36f63adc5, owner 12/12/2026) ─────────────────────────────
// A 78-character name (phoneSweepKit LONG). Measured on the built app:
//   - After's title held it in 7 lines at 360 (9 at 195): it is two lines at most, the whole name still in the page for a screen reader
//   - Your plan's subtitle (the name and the date) ran under the Search key: it ends before the key
//   - Next step's header gave the name 17px at 195 (ellipsized to "R…"): it gets the row, up to two lines, and the header leaves the screen to
//     the step (its foot in the top 40% of a 195x422 screen)
// Rectangles, never a look. Made-up plans only (@example.com, 555 numbers).
import { test, expect, dateIn } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';
import { AHEAD, LONG } from './phoneSweepKit.mjs';

const SMALL = [{ width: 360, height: 740 }, { width: 195, height: 422 }];
const nameBox = (page) => page.locator('.tt-name').first().evaluate((e) => {
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
  return { w: Math.round(r.width), h: Math.round(r.height), lines: Math.round(r.height / lh), text: e.textContent.trim() };
});
const searchKey = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Search/.test(x.getAttribute('aria-label') || x.textContent.trim()) && x.getClientRects().length); return b && b.getBoundingClientRect().toJSON(); });

for (const vp of SMALL) {
  test('After’s title holds a long name in two lines at most at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD({ name: LONG, date: dateIn(-2) }) });
    await page.waitForTimeout(700);
    const n = await nameBox(page);
    console.log('AFTER NAME ' + vp.width + ' ' + JSON.stringify({ ...n, text: n.text.length }));
    expect(n.text, 'the whole name stays in the page').toBe(LONG);
    expect(n.lines, 'lines of the name').toBeLessThanOrEqual(2);
  });

  test('Your plan’s subtitle ends before the Search key at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD({ name: LONG }) });
    await page.locator('[data-neu-calm-go]').click();
    await page.locator('[data-shell-tab="plan"]').click();
    await page.waitForTimeout(800);
    const sub = await page.locator('.board[data-shell-view="plan"] .yp-sub').first().evaluate((e) => {
      // the text's own extent, line by line: the block's padding is not text
      const g = document.createRange(); g.selectNodeContents(e); const rs = [...g.getClientRects()];
      return { right: Math.max(...rs.map((r) => r.right)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)), lines: rs.map((r) => [Math.round(r.top), Math.round(r.right)]) };
    });
    const s = await searchKey(page);
    console.log('PLAN SUB ' + vp.width + ' ' + JSON.stringify(sub) + ' search ' + JSON.stringify([Math.round(s.left), Math.round(s.top), Math.round(s.bottom)]));
    const crossing = sub.lines.filter(([top, right]) => right > s.left && top < s.bottom);
    expect(crossing, 'subtitle lines that run under the Search key').toEqual([]);
  });

  test('Next step’s header gives a long name its row and leaves the screen to the step at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD({ name: LONG }) });
    await page.locator('[data-neu-calm-go]').click();
    await page.waitForTimeout(800);
    const n = await nameBox(page);
    const head = await page.locator('.board[data-shell-view="next"] .tt-head').first().evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
    const s = await searchKey(page);
    console.log('NEXT NAME ' + vp.width + ' ' + JSON.stringify({ ...n, text: n.text.length }) + ' head foot ' + head + ' of ' + vp.height + ' search left ' + Math.round(s.left));
    expect(n.text).toBe(LONG);
    expect(n.lines, 'lines of the name').toBeLessThanOrEqual(2);
    expect(n.w, 'the name takes the row up to the Search key (less its caret and gap)').toBeGreaterThanOrEqual((s.left - 20) * 0.6);
    expect(head, 'the header’s foot is in the top 40% of the screen').toBeLessThanOrEqual(vp.height * 0.4);
  });
}
