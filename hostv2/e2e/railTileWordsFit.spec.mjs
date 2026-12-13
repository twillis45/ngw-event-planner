import { test, expect } from '@playwright/test';
test('rail tile words are not clipped', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('?neu=1'); await page.waitForTimeout(1500);
  await page.getByText('Explore a sample first').first().click(); await page.waitForTimeout(2000);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  const r = await page.$$eval('.srail-row .neu-yp-key', (els) => els.map((e) => ({ t: e.textContent, clipped: e.scrollWidth > e.clientWidth + 1 })));
  console.log('TILES', JSON.stringify(r));
  expect(r.length).toBeGreaterThan(6);
  expect(r.filter((x) => x.clipped)).toEqual([]);
});
