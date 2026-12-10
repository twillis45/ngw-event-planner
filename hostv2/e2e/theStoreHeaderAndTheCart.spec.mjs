// ─── THE STORE HEADER AND THE CART, BEHIND ?neu=1 (SH1, owner mockups 12/10/2026) ─
// With one store picked, the list says which store and how far along the run is
// ("Grocery 1 of 4"); the pinned bar adds "In the cart $X est." beside the
// approved "paid / still estimated" line. Both are the depth look only: without
// ?neu=1 the list has neither, and its pinned bar is unchanged. Own viewport,
// 390x844. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

test.use({ viewport: { width: 390, height: 844 } });

const PLAN = { id: 'store-head', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  sourcing: 'butcher' };

const boot = async (page, query) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};
// Picks the store with the most lines (not "All stores"), and returns its name.
const atBiggestStore = async (sheet) => {
  await sheet.locator('[data-store-pick] .store-line').click();
  const rows = sheet.locator('.store-menu [role="menuitemradio"]');
  const n = await rows.count();
  let best = { i: -1, n: -1, name: '' };
  for (let i = 1; i < n; i += 1) {
    const c = Number(await rows.nth(i).locator('.sm-n').innerText());
    if (c > best.n) best = { i, n: c, name: (await rows.nth(i).locator('.sm-l').innerText()).trim() };
  }
  await rows.nth(best.i).click();
  return best;
};

test('?neu=1: one store picked names the store and counts the run; ticking a line moves the count', async ({ page }) => {
  const sheet = await boot(page, '&neu=1');
  await expect(sheet.locator('[data-store-head]')).toHaveCount(0); // all stores: no header
  const store = await atBiggestStore(sheet);
  const head = sheet.locator('[data-store-head]');
  await expect(head).toBeVisible();
  await expect(head.locator('.nsh-name')).toHaveText(store.name);
  const m = Number(((await head.locator('.nsh-count').innerText()).match(/^0 of (\d+)$/) || [])[1]);
  expect(m, 'nothing is bought yet, so it reads 0 of M').toBeGreaterThan(1);
  // The header counts the rows the run shows.
  expect(await sheet.locator('[data-food-row]').count()).toBe(m);
  // The pinned bar has no cart line while nothing is bought.
  await expect(page.locator('[data-shop-cart]')).toHaveCount(0);
  await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
  await expect(head.locator('.nsh-count')).toHaveText(`1 of ${m}`);
  const cart = page.locator('[data-shop-cart]');
  await expect(cart).toBeVisible();
  await expect(cart).toHaveText(/^In the cart \$\d[\d,]*( est\.)?$/);
  // The approved bar copy is still there, beside it.
  await expect(page.locator('[data-shop-bar] .ft-a')).toBeVisible();
});

test('without ?neu=1 the list has no store header and no cart line, and the bar copy is the approved one', async ({ page }) => {
  const sheet = await boot(page, '');
  await atBiggestStore(sheet);
  await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
  await expect(page.locator('[data-shop-bar] .ft-a')).toBeVisible();
  await expect(page.locator('[data-store-head]')).toHaveCount(0);
  await expect(page.locator('[data-shop-cart]')).toHaveCount(0);
  await expect(page.locator('[data-shop-bar] .ft-a')).toHaveText(/(paid|estimated|nothing priced yet)/);
});
