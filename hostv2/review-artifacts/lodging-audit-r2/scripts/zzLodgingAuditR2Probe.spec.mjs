import { test, expect, settled, openSectionByName, openPartMore } from './fixtures.mjs';
import fs from 'node:fs';
const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
const lastEv = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
const btns = (page) => page.evaluate(() => [...document.querySelectorAll('button,a[href],[role=button]')].filter((b) => b.getBoundingClientRect().width).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const mkEvent = async (page, text, travel) => {
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(text); await page.waitForTimeout(1200);
  if (travel) { await page.getByText('Travel', { exact: true }).filter({ visible: true }).first().click(); await page.waitForTimeout(600); }
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
};
const enter = async (page) => { await page.goto('./?elegant=1&neu=1'); await settled(page); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {}); await page.waitForTimeout(500); };
test('probe flip 3: old door, no to yes, on a plain bachelor plan', async ({ page }) => {
  test.setTimeout(200000);
  const out = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  const w = () => fs.writeFileSync(`${ROOT}/data/r2-probe-flip3.json`, JSON.stringify(out, null, 1));
  // seed a bachelor plan exactly as creation saves it (no isDestination), via real creation
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill('Bachelor weekend in Nashville March 6-9 for 8'); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 10000 }); await page.waitForTimeout(3500);
  out.evBefore = await lastEv(page).then((e) => e && { isDestination: e.isDestination, type: e.type }); w();
  await page.goto('./?elegant=1&shell=old&parts=old'); await settled(page); await page.waitForTimeout(800);
  await page.getByText(/Space, seats/).filter({ visible: true }).first().click({ timeout: 6000 }); await page.waitForTimeout(900);
  const row = page.locator('.line', { hasText: 'Destination event' }).getByRole('button').first();
  out.toggleBefore = await row.innerText(); await row.click(); await page.waitForTimeout(800); out.toggleAfter = await row.innerText();
  out.evAfter = await lastEv(page).then((e) => e && { isDestination: e.isDestination }); w();
  out.toastText = await page.evaluate(() => (document.body.innerText.match(/[^\n]*destination event[^\n]*/gi) || []).slice(0, 4));
  await page.screenshot({ path: `${ROOT}/r2probe-30-old-door-toggle-on.png` });
  await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1800); out.lodgingAfter = (await page.evaluate(() => document.body.innerText)).slice(0, 400);
  await page.screenshot({ path: `${ROOT}/r2probe-31-lodging-after-old-door-flip.png` }); w();
});
