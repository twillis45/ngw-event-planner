// L11 (owner Q3A follow-on, 12/14/2026): booking details TYPED ONLY. Check-in, check-out, address, arrival notes show on
// the booked stage; the address is the hero's "Where it happens" and is in the guest note. Clearing it takes it back.
import { test, expect, settled } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const ADDR = '412 Lakeshore Dr';

test('L11 typed details show on the stage, in the note, and the address is where the hero says it happens', async ({ page }) => {
  test.setTimeout(120000);
  await bootCockpit(page, groupBooked());
  await expect(page.locator('[data-arrival-summary]')).toHaveCount(0);   // nothing typed, nothing shown or invented
  await page.locator('#lc-checkin').fill('16:00');
  await page.locator('#lc-checkout').fill('11:00');
  await page.locator('#lc-arrival-notes').fill('Gate code 4411 at the side door');
  await page.locator('#lc-arrival-notes').blur();
  await page.locator('#lc-stay-address').fill(ADDR);
  await page.locator('#lc-stay-address').blur();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);
  expect(saved.venueAddress).toBe(ADDR);   // the plan's place, written by the cockpit
  await expect(page.locator('[data-arrival-summary]')).toContainText(/In 4:00 PM · out 11:00 AM · 412 Lakeshore Dr/);
  const note = await page.locator('.lc-draft').first().innerText();
  expect(note).toMatch(/412 Lakeshore Dr/);
  expect(note).toMatch(/Check-in is at 4:00 PM; check-out by 11:00 AM/);
  expect(note).toMatch(/Gate code 4411/);
  // the hero
  await page.getByRole('button', { name: /The rest of the plan/ }).first().click();
  await page.locator('.hero.elegant, [data-neu-calm-go], .srail-row, [data-vp]').first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  expect(text).toMatch(/Where you.re going\s*handled/i);   // the plan's place is settled by the typed address
});

test('L11 red-proof twin: clearing the address removes it from the stage and the note', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await page.locator('#lc-stay-address').fill(ADDR);
  await page.locator('#lc-stay-address').blur();
  await expect(page.locator('[data-arrival-summary]')).toContainText(ADDR);
  await page.locator('#lc-stay-address').fill('');
  await page.locator('#lc-stay-address').blur();
  await expect(page.locator('[data-arrival-summary]')).toHaveCount(0);
  expect(await page.locator('.lc-draft').first().innerText()).not.toMatch(/Lakeshore/);
});
