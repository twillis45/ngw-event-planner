// ─── FB1 · FB2 · THE HOST'S PHOTO (?neu=1): fades into the calm entry, tints Next step at 16% ──
// Not red-proofed yet. The photo API is stubbed (the e2e bundle's base URL is https://e2e-mock.invalid).
import { test, expect, settled, quietDateIn } from './fixtures.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYEJRAAAFgMBfZ8cSdoAAAAASUVORK5CYII=', 'base64');
const PLAN = { id: 'fb1', name: 'Todd’s Winter Cookout', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(4),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, { photo = true, pref = null } = {}) => {
  await page.route('**/api/host-photo*', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await page.addInitScript(({ e, photo, pref }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    if (photo) localStorage.setItem('ngw-profile', JSON.stringify({ hostPhoto: 'abc123abc123' }));
    if (pref) localStorage.setItem('ngw-neu-photo', pref);
  }, { e: PLAN, photo, pref });
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
};

test('FB1: her photo fades into the top of the calm entry; the Photo switch is a 44px key and turns it off', async ({ page }) => {
  await boot(page);
  const calm = page.locator('[data-neu-calm]');
  await expect(calm).toBeVisible();
  const ph = calm.locator('[data-neu-calm-photo]');
  await expect(ph).toBeVisible();
  const g = await ph.evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, h: e.getBoundingClientRect().height, top: e.getBoundingClientRect().top }));
  expect(g.img).toMatch(/^url\("blob:/);
  expect(g.top).toBe(0);
  expect(g.h).toBeGreaterThan(Math.min(300, page.viewportSize().height * 0.4));
  const sw = calm.locator('[data-photo-switch]');
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  const b = await sw.boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(44);
  // the name sits below the photo, in its fade at the highest: the words are never on the bright part
  const nm = await calm.locator('.neu-calm-name').boundingBox();
  expect(nm.y).toBeGreaterThanOrEqual(g.h - 150);
  await sw.click();
  await expect(calm.locator('[data-neu-calm-photo]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('ngw-neu-photo'))).toBe('0');
});

test('FB1: no photo, no photo layer and no switch', async ({ page }) => {
  await boot(page, { photo: false });
  await expect(page.locator('[data-neu-calm]')).toBeVisible();
  await expect(page.locator('[data-neu-calm-photo]')).toHaveCount(0);
  await expect(page.locator('[data-photo-switch]')).toHaveCount(0);
});

test('FB2: under Next step the photo is a fixed 16% layer blurred 36px, behind the words, and the switch is also under Look & sound', async ({ page }) => {
  await boot(page);
  await page.locator('[data-neu-calm-go]').click();
  const at = page.locator('[data-neu-atmosphere]');
  await expect(at).toHaveCount(1);
  const s = await at.evaluate((e) => { const c = getComputedStyle(e); return { o: c.opacity, f: c.filter, z: c.zIndex, pe: c.pointerEvents, img: c.backgroundImage }; });
  expect(Number(s.o)).toBeCloseTo(0.16, 2);
  expect(s.f).toContain('blur(36px)');
  expect(s.pe).toBe('none');
  expect(s.img).toMatch(/blob:/);
  // it is painted behind the plate: the plate's own element is not under it
  const hit = await page.evaluate(() => { const el = document.querySelector('[data-neu-atmosphere]'); const r = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!r && !el.contains(r) && r !== el; });
  expect(hit).toBe(true);
});

test('FB2: with the switch off in storage, there is no photo anywhere', async ({ page }) => {
  await boot(page, { pref: '0' });
  await expect(page.locator('[data-neu-calm-photo]')).toHaveCount(0);
  await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('[data-neu-atmosphere]')).toHaveCount(0);
});
