import { test, expect, settled, openSectionByName, toFoodSheet } from './fixtures.mjs';

// ─── A BRUNCH IS ITS OWN PLAN (owner, 12/12/2026) ──────────────────────────
// "There is not Brunch event and playbook." Brunch was an alias of Dinner
// Party. Typed the way a host types it, in the depth look (?neu=1): the
// occasion "What I heard" names is Brunch, and the food list is a brunch one
// (eggs, a spiral ham, fruit, coffee, juice and sparkling for mimosas), not a
// dinner's short rib. The page clock is pinned to Sunday 12/13/2026 so "on a
// Saturday" is 12/19/2026 whenever CI runs. Pinned to 390px, the flagship.
const TEXT = 'brunch for 10 on a Saturday';
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));

test('typed in one sentence, a brunch is a Brunch with a brunch food list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-13T12:00:00'));
  await page.addInitScript(() => { sessionStorage.setItem('ngw-neu-calm-seen', '1'); });
  await page.goto('./?neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(TEXT);

  // What I heard: the occasion row reads Brunch.
  const heard = page.locator('[aria-labelledby="heard-h"], section:has(#heard-h)').first();
  await expect(heard).toContainText('Brunch', { timeout: 15000 });
  await expect(heard).not.toContainText('Dinner Party');

  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  const ev = await savedEvent(page);
  expect(ev.type).toBe('Brunch');
  expect(ev.guestEstimate).toBe(10);

  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  await openSectionByName(page, /Food, drinks & supplies|Food/);
  const food = await toFoodSheet(page);
  await expect(food).toContainText(/Eggs/, { timeout: 15000 });
  await expect(food).toContainText(/Spiral ham/);
  await expect(food).toContainText(/Ground coffee/);
  await expect(food).toContainText(/Sparkling wine/);
  await expect(food).not.toContainText(/short rib/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
