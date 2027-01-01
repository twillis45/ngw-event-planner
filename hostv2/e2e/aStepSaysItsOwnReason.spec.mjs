// 3.s3 (audit batch 9): a new over-budget plan asked "Add your address." with "Expected costs are $1,504 over your
// budget." directly under it. The line under a step is that step's own.
import { test, expect, settled } from './fixtures.mjs';

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`the address step gives no budget reason at ${w}`, async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('fresh')) { localStorage.clear(); sessionStorage.setItem('fresh', '1'); } });
    await page.setViewportSize({ width: w, height: h });
    await page.goto('./?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill('Dinner party at my house on Saturday March 6, 2027 for 30 guests, budget $50');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 20000 });
    await page.getByRole('button', { name: /^Open your plan$/ }).click({ timeout: 20000 });
    await settled(page);
    await expect(page.locator('h2.ask:visible')).toHaveText('Add your address.');
    await expect(page.locator('p.verdict').filter({ hasText: /over your budget|on track/i })).toHaveCount(0);
  });
}
