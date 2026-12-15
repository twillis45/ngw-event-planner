// L10 (owner Q3A, 12/14/2026): an occasion note and a request line the host can copy. A request, not guaranteed; the
// copy control copies exactly the shown text; nothing is sent.
import { test, expect } from './fixtures.mjs';
import { groupBooked, coupleBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const WANT = 'We’re celebrating our anniversary: if possible, a late check-out or a quiet room. Thank you.';
const stubClipboard = (page) => page.addInitScript(() => {
  window.__copied = [];
  const c = { writeText: (t) => { window.__copied.push(String(t)); return Promise.resolve(); } };
  Object.defineProperty(navigator, 'clipboard', { value: c, configurable: true });
});
const withNote = (ev) => ({ ...ev, lodging: { ...ev.lodging, occasion: 'our anniversary' } });

test('L10 a couple: the occasion shows open, the line names it, says not guaranteed, and copies exactly', async ({ page }) => {
  await stubClipboard(page);
  await bootCockpit(page, withNote(coupleBooked()));
  const det = page.locator('[data-occasion]');
  expect(await det.evaluate((d) => d.open)).toBe(true);
  await expect(page.locator('[data-occasion-text]')).toHaveText(WANT);
  await expect(page.locator('[data-occasion-caveat]')).toContainText(/not guaranteed/i);
  await page.getByRole('button', { name: /^Copy the wording$/ }).click();
  expect(await page.evaluate(() => window.__copied)).toEqual([WANT]);
  // nothing is sent anywhere
  expect(await page.getByRole('button', { name: /\bsend\b/i }).count()).toBe(0);
});

test('L10 a group trip: the occasion is folded away by default', async ({ page }) => {
  await bootCockpit(page, withNote(groupBooked()));
  expect(await page.locator('[data-occasion]').evaluate((d) => d.open)).toBe(false);
});

test('L10 typing the note makes the line; blanking it removes the line (red-proof twin)', async ({ page }) => {
  await bootCockpit(page, coupleBooked());
  await expect(page.locator('[data-occasion-text]')).toHaveCount(0);
  await page.locator('#lc-occasion').fill('our honeymoon');
  await expect(page.locator('[data-occasion-text]')).toContainText('We’re celebrating our honeymoon');
  await page.locator('#lc-occasion').fill('');
  await expect(page.locator('[data-occasion-text]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Copy the wording$/ })).toHaveCount(0);
});
