// ─── PLACES WAITING TO BE ADDED BELONG TO ONE EVENT (audit DL5, 12/29/2026) ──
// The stay cockpit has its own event picker. What it held for one event (places read and waiting, a typed venue) survived the
// switch, and "Add to the shortlist" then wrote it to the other event. Made-up plans only.
import { test, expect } from './fixtures.mjs';

const LINKS = ['20421338', '20421339', '20421340'].map((n) => 'https://www.airbnb.com/rooms/' + n).join('\n');
const UNFURL = { ok: true, title: 'Home in Santa Fe · 4 bedrooms', price: 2180, facts: { bedrooms: 4 }, sleeps: 10 };
const SECOND = 'e2e-second-stay';
const events = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')));

test('switching event leaves nothing staged and writes nothing to the other event', async ({ page }) => {
  await page.route('**/api/lodging/unfurl**', (route) => route.fulfill({ json: UNFURL }));
  await page.goto('./?demo=lodging');
  await page.getByRole('button', { name: /Load the Santa Fe example/i }).click();
  await expect(page.locator('.lc-h1')).toBeVisible();
  await page.evaluate((id) => {
    const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([...all, { ...all[0], id, name: 'Second stay', lodgingOptions: [] }]));
  }, SECOND);
  await page.reload();
  await page.locator('textarea').fill(LINKS);
  await page.getByRole('button', { name: /Read what I pasted/i }).click();
  const add = page.getByRole('button', { name: /Add 3 to the shortlist/i });
  await expect(add).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Second stay', exact: true }).click();
  await expect(add).toHaveCount(0);
  await expect(page.locator('.lc-staged')).toHaveCount(0);
  expect((await events(page)).map((e) => (e.lodgingOptions || []).length)).toEqual([0, 0]);
});
