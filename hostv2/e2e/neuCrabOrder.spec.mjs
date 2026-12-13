// ─── CR1 · THE CRAB ORDER AS SOCKETS (?neu=1) ────────────────────────────────
// Not red-proofed yet. The app's own sample crab feast; every request that is not a GET is aborted.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// The desktop, wide, tall iPad and landscape layouts have no door to the crab sheet in their rail or index (found here, not fixed here), so those projects skip.
const NO_DOOR = ['landscape', 'tablet-land', 'tablet-tall', 'desktop', 'wide'];
const boot = async (page, lines = []) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript(({ id, lines }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify({ guestEstimate: 30, kidsCount: 5, crabPlan: { crabEatingHeadcount: 18, lines } }));
  }, { id: 'my-crab-feast', lines });
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /crab order/i);
  return page.getByRole('dialog', { name: /crab order/i });
};

test('CR1: no order yet: the need as one figure, one carved socket per crab, the sum, one plate with one lit key that adds the starting order', async ({ page }, info) => {
  test.skip(NO_DOOR.includes(info.project.name), 'no door to the crab sheet in this layout');
  const sheet = await boot(page);
  const c = sheet.locator('[data-neu-crab]');
  await expect(c).toBeVisible();
  const need = Number((await c.locator('[data-crab-figure]').innerText()).match(/^0 of (\d+)$/)[1]);
  expect(need).toBeGreaterThan(40);
  expect(await c.locator('.neu-crab-s').count()).toBe(need);
  expect(await c.locator('.neu-crab-s.is-lit').count()).toBe(0);
  await expect(c.locator('[data-crab-sum]')).toContainText('= about ' + need + ' crabs');
  await expect(c.locator('[data-crab-start]')).toContainText('A starting point');
  await expect(c.locator('[data-crab-fine]')).toContainText('No crab order yet');
  // the sockets are 16px and the grid fits the sheet (no sideways scroll)
  const g = await c.locator('[data-crab-sockets]').evaluate((e) => { const s = e.querySelector('.neu-crab-s').getBoundingClientRect(); const r = e.getBoundingClientRect(); return { w: s.width, h: s.height, over: e.scrollWidth - e.clientWidth, right: r.right, vw: innerWidth }; });
  expect(g.w).toBe(16); expect(g.h).toBe(16); expect(g.over).toBeLessThanOrEqual(0); expect(g.right).toBeLessThanOrEqual(g.vw);
  const key = c.locator('[data-crab-add]');
  expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await key.click();
  // the order is real now: the figure counts what it covers and the plate is gone
  await expect(sheet.locator('[data-crab-start]')).toHaveCount(0);
  const lit = Number((await sheet.locator('[data-crab-figure]').innerText()).match(/^(\d+) of/)[1]);
  expect(lit).toBeGreaterThan(0);
  expect(await sheet.locator('.neu-crab-s.is-lit').count()).toBe(Math.min(lit, need));
});

test('CR1: with a half bushel in the order the lit sockets are what it covers', async ({ page }, info) => {
  test.skip(NO_DOOR.includes(info.project.name), 'no door to the crab sheet in this layout');
  const sheet = await boot(page, [{ id: 'cl-h', size: 'large', unit: 'half_bushel', quantity: 1, estimatedCountPerUnit: 36, pricePerUnit: 199 }]);
  await expect(sheet.locator('[data-crab-figure]')).toHaveText(/^36 of \d+$/);
  expect(await sheet.locator('.neu-crab-s.is-lit').count()).toBe(36);
  await expect(sheet.locator('[data-crab-start]')).toHaveCount(0);
});
