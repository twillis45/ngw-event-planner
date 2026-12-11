// A trip is one tap on the first occasion list. It was only reachable through
// "See every occasion" or by typing, so a host without a keyboard could not
// pick one (owner, 12/11/2026). Made-up text; no real names.
import { test, expect } from '@playwright/test';
import { settled } from './fixtures.mjs';

test('Group Trip and Couples Trip are chips on the first occasion list, and a tap picks one', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByRole('heading', { name: 'What are we planning?' })).toBeVisible({ timeout: 20000 });
  await settled(page);
  await page.fill('#smart-text-input', 'a weekend in Napa Oct 10-13');
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /Occasion/ }).click();
  const browser = page.locator('.typebrowser');
  await expect(browser.getByRole('button', { name: 'Group Trip', exact: true })).toBeVisible();
  await browser.getByRole('button', { name: 'Couples Trip', exact: true }).click();
  await expect(page.getByRole('button', { name: /Occasion/ })).toContainText('Couples Trip');
});
