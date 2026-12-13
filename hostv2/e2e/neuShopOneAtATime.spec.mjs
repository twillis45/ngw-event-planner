// ─── S1 / S6 · SHOPPING, ONE AT A TIME (?neu=1) ──────────────────────────────
// Not red-proofed yet. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'oaat', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
};
const got = (page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodGot || {}).length);

test('S1: the next line is one round key that buys it; Skip goes to the back; List returns; every line done says the run is done', async ({ page }) => {
  await boot(page);
  await page.locator('[data-oaat-open]').click();
  const o = page.locator('[data-neu-oaat]');
  await expect(o).toBeVisible();
  const vp = page.viewportSize();
  const r = await o.boundingBox();
  expect(Math.round(r.width)).toBe(vp.width); expect(Math.round(r.height)).toBe(vp.height); // it fills the screen, not a transformed ancestor's box
  await expect(o).toContainText('Next in the cart');
  await expect(o).toContainText('Tap when it’s in the cart');
  const key = o.locator('[data-oaat-key]');
  const kb = await key.boundingBox();
  expect(kb.width).toBeGreaterThanOrEqual(200); expect(Math.abs(kb.width - kb.height)).toBeLessThan(2);
  const first = await key.locator('.neu-oaat-name').innerText();
  const then = await o.locator('[data-oaat-then]').innerText();
  expect(then).toMatch(/^then .+/);
  for (const sel of ['[data-oaat-skip]', '[data-oaat-list]']) expect((await o.locator(sel).boundingBox()).height).toBeGreaterThanOrEqual(44);
  // Skip: the one after comes up, the first waits at the back, nothing is bought
  await o.locator('[data-oaat-skip]').click();
  expect(await key.locator('.neu-oaat-name').innerText()).toBe(then.replace(/^then /, ''));
  expect(await got(page)).toBe(0);
  // tap: bought through the list's own write, the count moves
  const before = await o.locator('[data-oaat-count]').innerText();
  await key.click();
  expect(await got(page)).toBe(1);
  expect(await o.locator('[data-oaat-count]').innerText()).not.toBe(before);
  // List closes it
  await o.locator('[data-oaat-list]').click();
  await expect(o).toHaveCount(0);
  await page.locator('[data-oaat-open]').click();
  expect(await page.locator('[data-oaat-key] .neu-oaat-name').innerText()).not.toBe('');
  expect(first).toBeTruthy();
  // buy everything: the run is done
  for (let i = 0; i < 80 && (await page.locator('[data-oaat-key]').count()); i++) await page.locator('[data-oaat-key]').click();
  await expect(page.locator('[data-oaat-done]')).toContainText('is done');
  await expect(page.locator('[data-oaat-open]')).toHaveCount(0);
});
