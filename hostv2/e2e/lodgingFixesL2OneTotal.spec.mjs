// L2 (lodging audit 2026-12-14, G5): ONE LODGING TOTAL on the booked stage. Seed: typed $3,200, 8 guests, a picked
// listing priced $2,180. The stage shows the typed total, $400 each and the per-night from the typed total; the
// listing's $2,180 is not shown as the stay's cost. Typed share only: nothing is collected or charged.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit, bodyText } from './lodgingFixesSeed.mjs';

test('L2 booked stage: $3,200 for the stay, $400 each, a night from the typed total, never $2,180', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  const total = page.locator('[data-stay-total]');
  await expect(total).toHaveText(/\$3,200 for the stay/);
  await expect(page.locator('[data-stay-each]')).toHaveText(/\$400 each · 8 people/);
  await expect(page.locator('[data-stay-night]')).toHaveText(/\$1,067 a night · 3 nights/);
  expect(await bodyText(page)).not.toMatch(/\$2,180/);
  // nothing here collects money
  expect(await page.getByRole('button', { name: /\b(pay|charge|collect|request payment)\b/i }).count()).toBe(0);
});
