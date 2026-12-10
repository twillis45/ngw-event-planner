// ─── SEARCH INSTACART ON THE ITEM, SUPPLIES OUT OF THE QUEUE, MAPS PER STORE ─
// Owner-approved 12/8/2026, three changes to the food list:
//   1. The opened item has "Search Instacart" beside "Mark bought". It opens a
//      SEARCH in a new tab (UX_07 level 2), through the same URL builder the
//      step-through uses. Never "Add to Instacart".
//   2. The step-through skips Supplies lines (decor, rentals: Instacart will
//      not match them). Its "1 of N" is the length of the same queue.
//   3. A store chip offers "Find on Maps" near the plan's own town or ZIP, and
//      the retailer's own search where the retailer is known. With no area
//      entered there is no Maps link, and nothing is guessed.
// SAFE BY CONSTRUCTION: every non-GET and every external host is blocked, and
// window.open is stubbed, so the URL is RECORDED and never loaded.
import { test, expect, settled, openSectionByName, dateIn, toFoodSheet } from './fixtures.mjs';

test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' });

const EV = (extra = {}) => ({
  id: 'e2e-item-ic', type: 'Crab Feast', name: 'Example Crab Feast', date: dateIn(21),
  venueCity: 'Annapolis', venueState: 'MD',
  guestMode: 'count', guestCount: 18, guestCountLocked: true, totalBudget: 1200,
  guests: [], vendors: [], budget: [], timeline: [], ...extra,
});

const boot = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const external = [];
  await page.context().route('**/*', (r) => {
    const req = r.request(); const u = new URL(req.url());
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return req.method() === 'GET' ? r.fallback() : r.abort();
    external.push(req.method() + ' ' + req.url());
    return r.abort();
  });
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    window.__opened = [];
    window.open = (u) => { window.__opened.push(String(u)); return null; };
  }, ev);
  await page.goto('./');
  await settled(page);
  await openSectionByName(page, /Food, drinks & supplies/);
  await settled(page);
  const sheet = await toFoodSheet(page, 'list');
  const shop = sheet.locator('.fmode', { hasText: /^Shop$/ }).first();
  if (await shop.count()) { await shop.click(); await settled(page); }
  return { sheet, external };
};

// The app's own web fonts are the only outside GETs it makes; nothing else may leave.
const offApp = (x) => !/^GET https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(x);
const opened = (page) => page.evaluate(() => window.__opened.slice());

// The list's group headers read "F Food3 decisions open 0 of 10 bought · ..."; the
// unbought count of a group is its total minus its bought.
const headers = (sheet) => sheet.locator('button').filter({ hasText: /\d+ of \d+ bought/ });
const groupCounts = async (sheet) => {
  const out = {};
  for (const t of await headers(sheet).evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ')))) {
    const g = (t.match(/^\s*[A-Z]?\s*(Food|Drinks|Dessert|Supplies)/) || [])[1];
    const m = t.match(/(\d+) of (\d+) bought/);
    if (g && m) out[g] = Number(m[2]) - Number(m[1]);
  }
  return out;
};

const openItem = async (page, sheet, name = 'Blue crabs') => {
  const head = headers(sheet).first();
  if (await head.count() && (await head.getAttribute('aria-expanded')) !== 'true') { await head.click(); await settled(page); }
  await sheet.getByRole('button', { name: 'Open ' + name, exact: true }).first().click();
  await settled(page);
  return sheet.locator('[data-food-open]').first();
};

test('(premise) the food list has Food and Supplies lines to step through', async ({ page }) => {
  const { sheet } = await boot(page, EV());
  const c = await groupCounts(sheet);
  expect(c.Food).toBeGreaterThan(0);
  expect(c.Supplies).toBeGreaterThan(0);
});

test('the opened item has Search Instacart beside Mark bought, and it records a search URL', async ({ page }) => {
  const { sheet, external } = await boot(page, EV());
  const open = await openItem(page, sheet);
  const mark = open.locator('.fo-foot-row').getByRole('button', { name: /^Mark .* bought$/ });
  const btn = open.locator('[data-ic-item]');
  await expect(mark).toBeVisible();
  await expect(btn).toBeVisible();
  // Truthful label: a search, never an add.
  await expect(btn).toHaveText(/^Search Instacart$/);
  await expect(open).not.toContainText(/Add to Instacart/i);
  // Beside Mark bought: the same action row, a real 44px target, inside the screen.
  // The phone sheet's content column is about 250px, so the two share a line when
  // they fit and Search sits directly under Mark when they do not; never apart.
  await expect(open.locator('.fo-foot-row [data-ic-item]')).toHaveCount(1);
  await expect(open.locator('.fo-foot-row').getByRole('button', { name: /^Mark .* bought$/ })).toHaveCount(1);
  // Both rects in ONE read: the sheet can still be settling between two separate boxes.
  const [a, b] = await open.evaluate((el) => ['.fo-foot-row .cta', '[data-ic-item]'].map((q) => { const r = el.querySelector(q).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  const sameLine = Math.abs((a.y + a.height / 2) - (b.y + b.height / 2)) < 8;
  const justBelow = b.y >= a.y + a.height - 1 && b.y - (a.y + a.height) <= 16;
  expect(sameLine || justBelow, JSON.stringify([a, b])).toBe(true);
  expect(b.height).toBeGreaterThanOrEqual(44);
  expect(a.x + a.width).toBeLessThanOrEqual(390);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  const before = page.url();
  await btn.click();
  await settled(page);
  const urls = await opened(page);
  expect(urls).toHaveLength(1);
  expect(urls[0]).toMatch(/^https:\/\/www\.instacart\.com\/store\/s\?k=.+/);
  expect(decodeURIComponent(urls[0].split('?k=')[1])).not.toBe('grocery');
  expect(page.url()).toBe(before);          // recorded, never loaded
  expect(external.filter(offApp)).toEqual([]);   // and nothing else left the app
  // It searches; it does not mark the line bought.
  await expect(open.getByRole('button', { name: /^Mark .* bought$/ }).last()).toBeVisible();
});

test('the step-through leaves Supplies out, and its count is the length of that queue', async ({ page }) => {
  const { sheet } = await boot(page, EV());
  const c = await groupCounts(sheet);
  const expected = (c.Food || 0) + (c.Drinks || 0) + (c.Dessert || 0);
  expect(c.Supplies).toBeGreaterThan(0);
  expect(expected).toBeGreaterThan(0);
  // Read the Supplies lines' names first (the group opens), then ask for the search.
  const supplyHead = headers(sheet).filter({ hasText: /^\s*[A-Z]?\s*Supplies/ }).first();
  if ((await supplyHead.getAttribute('aria-expanded')) !== 'true') { await supplyHead.click(); await settled(page); }
  const supplyNames = await sheet.locator('[data-food-row] button[aria-label^="Open "]')
    .evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label').replace(/^Open /, '').toLowerCase()));
  expect(supplyNames.length).toBe(c.Supplies);
  await page.locator('[data-shop-share]').first().click();
  await page.locator('[data-share-act="Search on Instacart"]').click();
  await settled(page);
  const first = page.getByText(/^1 of \d+ — /).first();
  await expect(first).toBeVisible();
  const n = Number((await first.innerText()).match(/^1 of (\d+)/)[1]);
  // The count is the unbought lines outside Supplies, not the whole list.
  expect(n).toBe(expected);
  expect(n).toBeLessThan(expected + c.Supplies);
  // Step the whole queue: every toast agrees on N, and one search opens per step.
  for (let i = 1; i < n; i++) {
    await page.getByRole('button', { name: /^Next: / }).first().click();
    await expect(page.getByText(new RegExp('^' + (i + 1) + ' of ' + n + ' — ')).first()).toBeVisible();
  }
  await expect(page.getByRole('button', { name: /^Next: / })).toHaveCount(0);   // the last one has no Next
  const urls = await opened(page);
  expect(urls).toHaveLength(n);
  // No Supplies line became a search.
  const terms = urls.map((u) => decodeURIComponent(u.split('?k=')[1]).toLowerCase());
  const hits = supplyNames.filter((nm) => terms.includes(nm));
  expect(hits).toEqual([]);
});

test('with only Supplies left, the search says there is nothing to search and opens nothing', async ({ page }) => {
  const { sheet } = await boot(page, EV());
  // Check off every Food and Drinks line, one tap each, as she would.
  for (const g of ['Food', 'Drinks']) {
    const head = headers(sheet).filter({ hasText: new RegExp('^\\s*[A-Z]?\\s*' + g) }).first();
    if ((await head.getAttribute('aria-expanded')) !== 'true') { await head.click(); await settled(page); }
    for (let guard = 0; guard < 30; guard++) {
      const tick = sheet.locator('[data-food-row] button[aria-label^="Mark "]').first();
      if (!(await tick.count())) break;
      await tick.click(); await page.waitForTimeout(150);
    }
  }
  const c = await groupCounts(sheet);
  expect((c.Food || 0) + (c.Drinks || 0)).toBe(0);   // finished groups fold away
  expect(c.Supplies).toBeGreaterThan(0);
  await page.locator('[data-shop-share]').first().click();
  await page.locator('[data-share-act="Search on Instacart"]').click();
  await settled(page);
  await expect(page.getByText('Nothing left to search on Instacart.')).toBeVisible();
  expect(await opened(page)).toHaveLength(0);
});

test('a store chip offers Find on Maps near the plan\'s town', async ({ page }) => {
  const { sheet, external } = await boot(page, EV());
  const open = await openItem(page, sheet, 'Old Bay');
  const maps = open.locator('a[data-store-maps]');
  await expect(maps).toBeVisible();
  await expect(maps).toHaveText(/^Find on Maps$/);
  await expect(maps).toHaveAttribute('aria-label', /^Find .+ on Maps$/);
  const href = await maps.getAttribute('href');
  expect(href).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  expect(decodeURIComponent(href)).toMatch(/ near Annapolis, MD/);
  await expect(maps).toHaveAttribute('target', '_blank');
  await expect(maps).toHaveAttribute('rel', /noopener/);
  const box = await maps.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  // A grocery or a local store has Maps and no retailer site.
  await expect(open.locator('a[data-store-site]')).toHaveCount(0);
  // Nothing implies Instacart took a store, and the links are rendered, never followed.
  await expect(open).not.toContainText(/store (chosen|selected) on Instacart/i);
  expect(external.filter(offApp)).toEqual([]);
});

test('a known retailer also gets its own search, and a local store does not', async ({ page }) => {
  const { sheet } = await boot(page, EV({ foodWhere: { p_oldbay: 'Costco' } }));
  const open = await openItem(page, sheet, 'Old Bay');
  const site = open.locator('a[data-store-site]');
  await expect(site).toBeVisible();
  await expect(site).toHaveText(/^Search Costco$/);
  expect(await site.getAttribute('href')).toMatch(/^https:\/\/www\.costco\.com\/CatalogSearch\?keyword=.+/);
  expect((await site.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(open.locator('a[data-store-maps]')).toBeVisible();
});

test('with no area on the plan there is no Maps link and nothing is guessed', async ({ page }) => {
  const { sheet } = await boot(page, EV({ venueCity: '', venueState: '' }));
  const open = await openItem(page, sheet, 'Old Bay');
  await expect(open.locator('[data-ic-item]')).toBeVisible();
  await expect(open.locator('a[data-store-maps]')).toHaveCount(0);
});
