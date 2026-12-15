// Independent score 12/15/2026, item 3: typed money is checked. Group seed: $3,200 for 8 = $400 each.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const stored = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {}).lodging || {});
const typeDep = async (page, v) => { const f = page.locator('#lc-dep-each'); await f.fill(v); await f.blur(); await page.waitForTimeout(250); };

test('R3 deposit: junk and more-than-the-stay are refused with a line and not saved; more than a share warns and saves', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  for (const v of ['-5', '1e3', 'abc']) {
    await typeDep(page, v);
    await expect(page.locator('[data-dep-error]')).toContainText(/dollars/i);
    expect((await stored(page)).depositEach || '').toBe('');
  }
  await typeDep(page, '9000');
  await expect(page.locator('[data-dep-error]')).toContainText(/more than the whole stay/i);
  expect((await stored(page)).depositEach || '').toBe('');
  await typeDep(page, '900');
  await expect(page.locator('[data-dep-warn]')).toContainText(/more than each person.s share/i);
  await expect(page.locator('[data-dep-error]')).toHaveCount(0);
  expect((await stored(page)).depositEach).toBe(900);
});

test('R3 pay-by: a past day is refused and not saved; a later day is saved', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await page.locator('#lc-pay-by').fill('2020-01-01');
  await expect(page.locator('[data-payby-error]')).toContainText(/passed/i);
  expect((await stored(page)).payBy || '').toBe('');
  await page.locator('#lc-pay-by').fill('2030-01-01');
  await expect(page.locator('[data-payby-error]')).toHaveCount(0);
  expect((await stored(page)).payBy).toBe('2030-01-01');
});

test('R3 a refused deposit goes back to the value still saved, and the line says which', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  await typeDep(page, '250');
  await typeDep(page, 'abc');
  await expect(page.locator('#lc-dep-each')).toHaveValue('250');
  await expect(page.locator('[data-dep-error]')).toContainText(/Still using \$250/);
  expect((await stored(page)).depositEach).toBe(250);
});
