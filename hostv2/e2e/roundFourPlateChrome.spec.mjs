// ─── ROUND FOUR, PHONE: SPLIT, SETTINGS AND HELP WEAR THE PLATE CHROME (?neu=1; independent measure of 36f63adc5, owner 12/12/2026) ──
// Every part page in the depth look leaves by one raised back key at the top left ("‹ Your plan", .navbar > .backbtn) and has no grabber and
// no Done. Split the costs, You & settings and Feeling stuck? still opened as the flat sheet: a grabber, "‹ Sections", a title and a Done key.
// They now wear the part's chrome: one back key, no grabber, no Done, no "‹ Sections"; the back key closes the sheet. And Split said its
// instruction twice ("Add who’s in and what each person paid." then "Add who’s splitting and what each person paid."): once now.
// Counts and hit tests, never a look. Made-up plans only (@example.com, 555 numbers).
import { test, expect, unfoldYourPlanMore } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';
import { AHEAD } from './phoneSweepKit.mjs';

const PHONE = { width: 390, height: 844 };
const OPEN = {
  split: async (page) => { await page.locator('[data-shell-tab="plan"]').click(); await page.locator('[data-yp-section="split"]').first().click(); },
  settings: async (page) => { await page.locator('[data-shell-tab="plan"]').click(); await unfoldYourPlanMore(page); await page.locator('[data-yp-section="settings"]').first().click(); },
  help: async (page) => { await page.locator('[data-shell-tab="plan"]').click(); await unfoldYourPlanMore(page); await page.locator('[data-yp-section="help"]').first().click(); },
};
const chrome = (page) => page.evaluate(() => {
  const s = [...document.querySelectorAll('.sheet')].find((x) => x.getClientRects().length);
  if (!s) return null;
  const vis = (sel) => [...s.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none').length;
  const b = s.querySelector('.navbar .backbtn'); const r = b && b.getBoundingClientRect();
  return { title: (s.querySelector('#sheet-title') || {}).textContent, back: vis('.navbar .backbtn'), grabber: vis('.sheet-grabber'), done: vis('.sheet-done'), sections: vis('.sheet-back'), backBox: r && [Math.round(r.width), Math.round(r.height)] };
});

for (const k of Object.keys(OPEN)) test(k + ' wears the plate chrome on a phone: one back key, no grabber, no Done', async ({ page }) => {
  await boot(page, { vp: PHONE, plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await page.waitForTimeout(500);
  await OPEN[k](page);
  await page.waitForTimeout(900);
  const c = await chrome(page);
  console.log('CHROME ' + k + ' ' + JSON.stringify(c));
  expect(c, 'a sheet is open').not.toBeNull();
  expect([c.back, c.grabber, c.done, c.sections], 'back key, grabber, Done, ‹ Sections').toEqual([1, 0, 0, 0]);
  expect(c.backBox[1], 'the back key is a 44px target').toBeGreaterThanOrEqual(44);
  await page.locator('.sheet .navbar .backbtn').first().click();
  await expect(page.locator('.sheet:visible')).toHaveCount(0, { timeout: 5000 });
});

test('Split says its instruction once', async ({ page }) => {
  await boot(page, { vp: PHONE, plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await OPEN.split(page);
  await page.waitForTimeout(900);
  const txt = await page.locator('[data-cost-split]').innerText();
  const n = (txt.match(/what each person paid/g) || []).length;
  console.log('SPLIT says "what each person paid" ' + n + ' times');
  expect(n).toBe(1);
  await expect(page.locator('[data-cost-split]')).toContainText('no money moves through the app');
});
