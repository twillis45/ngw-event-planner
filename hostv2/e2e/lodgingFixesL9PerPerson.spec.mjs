// L9 (owner Q2A, 12/14/2026): per-person cost, TYPED ONLY. $3,200 / 8 guests, a $100 deposit and a pay-by date show the
// share, the deposit and the date on the booked stage and in the guest note; nothing collects, charges or sends payment.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit, bodyText, dateIn } from './lodgingFixesSeed.mjs';

const WITH = () => { const g = groupBooked(); return { ...g, lodging: { ...g.lodging, depositEach: 100, payBy: dateIn(45) } }; };

test('L9 typed deposit and pay-by date appear with the $400 share, and nothing takes payment', async ({ page }) => {
  await bootCockpit(page, WITH());
  await expect(page.locator('[data-stay-each]')).toHaveText(/\$400 each · 8 people/);
  await expect(page.locator('[data-stay-deposit]')).toHaveText(/\$100 deposit each · due /);
  await expect(page.locator('#lc-dep-each')).toHaveValue('100');
  await expect(page.locator('#lc-pay-by')).toHaveValue(dateIn(45));
  await expect(page.locator('[data-stay-collect]')).toContainText(/your own payment app/);
  // no control that pays, charges, collects or requests payment, and no link out to a payment service
  expect(await page.getByRole('button', { name: /\b(pay|charge|collect|request)\b/i }).count()).toBe(0);
  expect(await page.locator('a[href*="venmo" i], a[href*="paypal" i], a[href*="cash.app" i], a[href*="zelle" i]').count()).toBe(0);
  const t = await bodyText(page);
  expect(t).not.toMatch(/venmo|paypal|cash app|zelle|apple pay/i);
  expect(t).not.toMatch(/tracks? who paid|paid up/i);
});

test('L9 typing the deposit saves it and shows the line', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await expect(page.locator('[data-stay-deposit]')).toHaveCount(0);
  await page.locator('#lc-dep-each').fill('150');
  await page.locator('#lc-pay-by').fill(dateIn(50));
  await expect(page.locator('[data-stay-deposit]')).toHaveText(/\$150 deposit each · due /);
});

test('L9 red-proof twin: with nothing typed there is no deposit line and no invented date', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await expect(page.locator('[data-stay-each]')).toHaveText(/\$400 each/);
  await expect(page.locator('[data-stay-deposit]')).toHaveCount(0);
});
