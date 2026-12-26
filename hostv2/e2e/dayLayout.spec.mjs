// ─── THE LIVE DAY'S LAYOUT (owner 12/26/2026: "yes, build them in that order with pictures first"; "go with recommendations") ──────────
// At every width the host has: the moment's name is read in full, Done is always under the finger (at load and after the confirmation
// arrives), the next two moments and ONE "The whole day" row follow, the row opens every moment with its name whole, and the screen
// carries no "Start to finish" card and no day-wide "behind" count. Upright the screen stacks; on its side the two stand beside.
import fs from 'node:fs';
import { test, expect, settled, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SIZES = [
  { n: 'phone', width: 390, height: 844, side: 'under' },
  { n: 'small phone', width: 375, height: 667, side: 'under' },
  { n: 'phone on its side', width: 860, height: 430, side: 'short' },
  { n: 'iPad upright', width: 820, height: 1180, side: 'under' },
  { n: '13-inch upright', width: 1024, height: 1366, side: 'under' },
  { n: 'iPad on its side', width: 1194, height: 834, side: 'beside' },
  { n: 'laptop', width: 1440, height: 900, side: 'beside' },
];
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
// under the finger: inside the window, and the point at its middle is it
const reachable = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return r.top >= 0 && r.bottom <= innerHeight && !!at && (at === el || el.contains(at)); });
const cut = (loc) => loc.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.slice(0, 30)));

for (const vp of SIZES) {
  test('the live day, ' + vp.n + ' ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await bootDay(page, vp);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await settled(page);
    const done = page.locator('[data-neu-live-done]');
    const name = page.locator('[data-neu-live-day] .neu-dial-t');
    await expect(name).toContainText('First plates off the grill');
    expect(await cut(page.locator('[data-neu-dial-name] > span')), 'the name is whole').toEqual([]);
    expect(await reachable(name), 'the name is on the first screen').toBe(true);
    expect(await reachable(done), 'Done is under the finger').toBe(true);
    const n = await box(name); const d = await box(done);
    expect(n.b <= d.y || n.r <= d.x || d.r <= n.x, 'Done does not lie on the name').toBe(true);
    // the key lies on nothing: no other control's middle is under it
    expect(await page.evaluate(() => [...document.querySelectorAll('[data-neu-live-day] button, [data-neu-live-day] [role="button"]')].filter((el) => { const r = el.getBoundingClientRect();
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && !!at.closest('[data-neu-live-done]') && !el.matches('[data-neu-live-done]'); }).length), 'Done covers no control').toBe(0);
    await expect(page.locator('[data-neu-live-next]')).toHaveCount(2);
    await expect(page.locator('[data-neu-day-whole]')).toHaveCount(1);
    await expect(page.locator('[data-neu-day-path], [data-day-path], [data-neu-live-behind]')).toHaveCount(0);
    const side = await box(page.locator('[data-neu-live-side]')); const now = await box(page.locator('[data-neu-live-now]'));
    if (vp.side === 'beside') expect(side.x, 'beside the moment').toBeGreaterThanOrEqual(now.r);
    else if (vp.side === 'under') expect(side.y, 'under the moment').toBeGreaterThanOrEqual(now.b);
    else expect(side.x, 'a short screen: the next two beside the face').toBeGreaterThanOrEqual(now.r);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off the side').toBe(true);
    // the confirmation never lies on the key
    await done.click();
    await expect(page.locator('.toast-undo')).toBeVisible();
    await page.waitForTimeout(TOK.input.repeatTapMs);
    expect(await reachable(done), 'Done is still under the finger with the confirmation up').toBe(true);
    // ONE ROW OPENS THE WHOLE DAY
    await page.locator('[data-neu-day-whole]').click();
    const sheet = page.locator('[data-neu-whole-sheet]');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-neu-vpd-row]')).toHaveCount(17);
    expect(await sheet.locator('.neu-vpd-row-t').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).length), 'names wrap').toBe(0);
    expect(await reachable(sheet.locator('[data-neu-whole-close]')), 'Close is under the finger').toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await page.locator('[data-neu-day-whole]').click();
    await page.locator('[data-neu-vpd-row="r11"]').click();
    await expect(sheet).toHaveCount(0);
    await expect(name).toContainText('Spades table');
  });
}
