// L8 (owner Q1B, 12/14/2026): Bachelor Party, Bachelorette Party and Reunion ask ONCE "Is anyone traveling in?"; a typed
// town answers it (yes); yes opens the lodging stack, no keeps the plan local with no cockpit and no dead end.
import { test, expect } from './fixtures.mjs';

const TYPES = [
  ['Bachelor Party', 'Bachelor weekend in Nashville March 6-9 for 8', 'Bachelor weekend March 6-9 for 8'],
  ['Bachelorette Party', 'Bachelorette weekend in Austin April 2-4 for 9', 'Bachelorette weekend April 2-4 for 9'],
  ['Reunion', 'Family reunion in Asheville Aug 3 to Aug 7 for 12', 'Family reunion Aug 3 to Aug 7 for 12'],
];
const open = async (page, text) => {
  if (!(await page.getByPlaceholder(/crab feast/i).count())) {
    await page.goto('./?elegant=1&neu=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  }
  await page.getByPlaceholder(/crab feast/i).first().fill(text);
  await page.locator('[data-heard-row="travel"]').waitFor({ timeout: 15000 });
  return page.locator('[data-heard-row="travel"]');
};

for (const [type, withTown, without] of TYPES) {
  test(`L8 ${type}: a typed town is the answer, no town asks once`, async ({ page }) => {
    const yes = await open(page, withTown);
    await expect(yes).toContainText(/Destination event/);
    await expect(yes).not.toContainText(/anyone traveling/i);
    const ask = await open(page, without);
    await expect(ask).toContainText('Is anyone traveling in?');
  });
}

test('L8 yes opens the lodging stack; no stays local with no cockpit dead end', async ({ page }) => {
  test.setTimeout(120000);
  const row = await open(page, TYPES[0][2]);
  await row.click();                       // the one tri-state tap: unanswered -> yes
  await expect(row).toContainText(/Destination event/);
  await row.click();                       // yes -> no
  await expect(row).toContainText(/Local event/);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  expect(ev.isDestination).toBe(false);
  // reached by address anyway, a local plan never shows the dead end and does not ask again
  await page.goto('./?demo=lodging&neu=1');
  await page.locator('[data-travel-question]').waitFor({ timeout: 20000 });
  const text = await page.evaluate(() => document.body.innerText);
  expect(text).not.toMatch(/Not a destination event/);
  expect(text).not.toMatch(/Is anyone traveling in\?/);
});

test('L8 yes on the stay page opens the cockpit', async ({ page }) => {
  test.setTimeout(120000);
  const row = await open(page, TYPES[2][2]);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  await page.goto('./?demo=lodging&neu=1');
  await page.locator('[data-travel-question]').waitFor({ timeout: 20000 });
  await expect(page.locator('[data-travel-question]')).toHaveText('Is anyone traveling in?');
  await page.getByRole('button', { name: /^Yes, people are traveling in$/ }).click();
  await expect(page.locator('[data-travel-question]')).toHaveCount(0);
  await expect(page.locator('.lc-h1').first()).toBeVisible();
  await expect(page.locator('.lc-h1').first()).not.toHaveText('Is anyone traveling in?');
});
