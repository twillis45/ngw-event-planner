// ─── THE PRICE-CHECK LINKS FOLLOW ONE TABLE (P4-1, 12/17/2026; findings #312-#314) ──────────────────────────────────────
// The row of "Check a price" links on a shopping item reads src/lib/retailers.js by the item's KIND: wine and bar lines get Total
// Wine (never Walmart or Amazon), cider and food get Walmart and Target (never Total Wine or Amazon), supplies get Amazon, Walmart and
// Target. A Harris Teeter picked under Prices adds its link. Links only: every href is read as a string; NOTHING is clicked through
// to an external site, nothing is submitted. Make-believe plan, a mocked store.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { retailerSearchUrl } = await loadRootLib('retailers.js');

const STORE = 'Harris Teeter - Old Town Alexandria';
const PLAN = { id: 'links-table', name: 'Our New Year', type: "New Year's Eve Party", createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 25, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 1000,
  venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA', venueZip: '22314' };
const prefix = (id) => retailerSearchUrl(id, '');

const boot = async (page, [w, h] = [390, 844]) => {
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
  await page.route('**/api/shopping/kroger/locations**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ configured: true, locations: [{ locationId: '09700001', name: STORE, address: '1 Demo Way, Alexandria, VA 22314' }] }) }));
  await page.route('**/api/shopping/kroger/search-list', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true, results: [] }) }));
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();
};
const openItem = async (page, sheet, nameRe) => {
  for (const g of ['Food', 'Drinks', 'Dessert', 'Supplies']) {
    const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
    if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
  }
  await sheet.getByRole('button', { name: nameRe }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  await item.locator('[data-store-found]').scrollIntoViewIfNeeded();
  return item;
};
const links = async (item) => item.locator('[data-store-search] a').evaluateAll((as) => as.map((a) => ({ id: a.dataset.retailer, label: a.textContent.trim(), href: a.getAttribute('href') })));
const closeItem = async (page) => { await page.keyboard.press('Escape'); await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0); };

test('wine and bar lines get Total Wine, and a map that carries the place; not Walmart or Amazon', async ({ page }) => {
  const sheet = await boot(page);
  for (const re of [/^Open Sparkling wine for the toast/, /^Open The evening bar/]) {
    const item = await openItem(page, sheet, re);
    const ls = await links(item);
    expect(ls.map((l) => l.id), String(re)).toEqual(['total-wine']);
    expect(ls[0].href.startsWith(prefix('total-wine'))).toBe(true);
    expect(new URL(ls[0].href).protocol).toBe('https:');
    expect(ls[0].href, 'no place is invented into a URL that cannot carry one').not.toMatch(/22314|Alexandria/);
    const note = item.locator('[data-store-near-note]');
    await expect(note).toContainText('Their site picks its own store');
    const near = item.locator('[data-near-me]');
    await expect(near).toContainText('Total Wine near 22314 · opens a map');
    expect(await near.getAttribute('href')).toBe('https://www.google.com/maps/search/?api=1&query=Total%20Wine%20near%2022314');
    await closeItem(page);
  }
});

test('cider is offered Walmart and Target, never Total Wine or Amazon', async ({ page }) => {
  const sheet = await boot(page);
  const item = await openItem(page, sheet, /^Open Sparkling cider/);
  const ls = await links(item);
  expect(ls.map((l) => l.id)).toEqual(['walmart', 'target']);
  for (const l of ls) expect(l.href.startsWith(prefix(l.id))).toBe(true);
});

test('supplies get Amazon, Walmart and Target after the shop the line names', async ({ page }) => {
  const sheet = await boot(page);
  const item = await openItem(page, sheet, /^Open Flutes/);
  const ids = (await links(item)).map((l) => l.id);
  expect(ids).toEqual(expect.arrayContaining(['amazon', 'walmart', 'target']));
  expect(ids).not.toContain('total-wine');
});

test('a Harris Teeter picked under Prices adds its link to a grocery line', async ({ page }) => {
  const sheet = await boot(page);
  await sheet.locator('[data-price-change]').first().click().catch(() => {});
  const picker = sheet.getByRole('button', { name: /Check store prices|See prices at a store near you/ });
  if (await picker.count()) await picker.first().click();
  await sheet.getByRole('button', { name: /Find stores/ }).click();
  await sheet.getByRole('button', { name: new RegExp(STORE) }).first().click();
  const item = await openItem(page, sheet, /^Open Sparkling cider/);
  const ls = await links(item);
  expect(ls.map((l) => l.id)).toEqual(['harris-teeter', 'walmart', 'target']);
  const ht = ls[0];
  expect(ht.href.startsWith('https://www.harristeeter.com/q/')).toBe(true);
  expect(ht.href).not.toMatch(/22314|Alexandria/);
});
