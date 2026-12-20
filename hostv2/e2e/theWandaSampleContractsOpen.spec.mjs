// The Wanda sample's two signed contracts each carry a real file, so the card's "Open the contract" works and the
// sample plan does not claim a contract is on file when none is stored (one file per signed vendor, served by the build).
import { test, expect, settled, sheetSettled, openVendorCards } from './fixtures.mjs';

test('every signed Wanda contract opens a file the build serves', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.goto('?elegant=1');
  await settled(page);
  await openVendorCards(page, { settle: 600 });
  await sheetSettled(page);
  const cards = page.locator('.sheet .vcard');
  const n = await cards.count();
  let checked = 0;
  for (let i = 0; i < n; i++) {
    const card = cards.nth(i);
    await card.click({ timeout: 5000 }).catch(() => {});
    const link = page.locator('.sheet a.vd-link', { hasText: 'Open the contract' });
    for (let j = 0; j < await link.count(); j++) {
      const href = await link.nth(j).getAttribute('href');
      const res = await page.request.get(new URL(href, page.url()).toString());
      expect(res.status(), href).toBe(200);
      expect((await res.body()).slice(0, 4).toString(), href).toBe('%PDF');
      checked++;
    }
  }
  expect(checked, 'at least the VFW Hall and the DJ open a contract').toBeGreaterThanOrEqual(2);
});
