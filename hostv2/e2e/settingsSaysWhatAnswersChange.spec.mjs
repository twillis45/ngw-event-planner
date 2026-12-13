// The two "How you plan" answers say what they change, under the options (owner 12/13/2026).
import { test, expect } from '@playwright/test';
test('picking an answer shows what it changes, and clearing removes the line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?neu=1'); await page.waitForTimeout(1500);
  await page.getByText('Explore a sample first').first().click(); await page.waitForTimeout(2000);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  await page.locator('[data-settings-key]:visible').first().click(); await page.waitForTimeout(1000);
  await page.locator('[data-set-key="plan"]').click(); await page.waitForTimeout(600);   // the depth look's Settings is a set of keys; the two questions live under "How you plan"
  await expect(page.locator('[data-pacing-line]')).toHaveCount(0);
  await page.getByText('This is my first time hosting something like this').click();
  await expect(page.locator('[data-pacing-line="experience"]')).toContainText('safety stays first');
  await page.getByText('I have people helping me').click();
  const cap = page.locator('[data-pacing-line="capacity"]');
  await expect(cap).toBeVisible();
  await expect(cap).toContainText(/helper/i);
  await page.getByText('This is my first time hosting something like this').click();
  await expect(page.locator('[data-pacing-line="experience"]')).toHaveCount(0);
});
