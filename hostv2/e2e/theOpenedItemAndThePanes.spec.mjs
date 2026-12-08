// ─── THE OPENED ITEM, AND THREE PANES ON AN iPAD (shopping package slice 5,
// approved renders round 4, 12/4/2026; UX_13) ──────────────────────────────
// On a phone an item opens in place: the name bar (box, name, close), then
// Amount, Price, Where to buy, one lit "Mark <item> bought" (or a plain
// "Uncheck <item>" once bought: nothing lit), and Skip alone at the bottom in
// gray (owner 12/4: skipping is not a warning; Remove, for her own line, in red). With a store priced, "Buy it at"
// names the store instead of "Grocery". On an iPad in landscape the list has
// three panes, sidebar 260 · list 400 · detail: the opened item sits in the
// detail pane with its action in the pane's top bar (no box, no close), its
// row stays in the list selected and drops its Paid box, and the run's one lit
// "Done at <store>" sits at the top of the list column. Demo data; a mocked
// store; nothing sent.
import { test, expect, settled, openSectionByName, toFoodSheet, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const STORE = 'Harris Teeter – Towne Center at Laurel';
const PLAN = { id: 'shop-open', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  foodAdd: [{ id: 'own-ice', name: 'Party ice', cost: 6, group: 'Drinks' }],
  // The host picked butcher (12/5/2026): grocery is the default now, and the store
  // run below needs a second store to pick Grocery from.
  sourcing: 'butcher' };

const boot = async (page, [w, h], extra) => {
  await page.route('**/api/shopping/kroger/locations**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ configured: true, locations: [{ locationId: '09700001', name: STORE, address: '1 Demo Way' }] }) }));
  await page.route('**/api/shopping/kroger/search-list', async (r) => {
    const sent = JSON.parse(r.request().postData() || '{}');
    const results = (sent.items || []).map((i) => (/^chicken wings$/i.test(i.name)
      ? { name: i.name, matched: true, price: 10, size: '3 lb', soldBy: 'UNIT', description: 'Whole Fresh Chicken Wings' }
      : { name: i.name, matched: false }));
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true, results }) });
  });
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, ...(extra || {}) });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food));
  await toFoodSheet(page);
  return page.locator('.sheet').last();
};
const openGroup = async (sheet, g) => {
  const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
  if (!(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
};
const color = (loc) => loc.evaluate((e) => getComputedStyle(e).color);
const tokenColor = (page, v) => page.evaluate((name) => { const d = document.createElement('i'); d.style.color = `var(${name})`; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, v);

test.describe('390: the item opens in place', () => {
  test('name bar, Amount → Price → Where to buy, one lit Mark bought, Skip last in gray', async ({ page }) => {
    const sheet = await boot(page, [390, 844]);
    await openGroup(sheet, 'Food');
    await sheet.getByRole('button', { name: 'Open Chips' }).click();
    const open = sheet.locator('[data-food-open]').first();
    await expect(open.locator('.fo-bar .fcheck-hit')).toBeVisible();
    await expect(open.locator('.fo-bar .fo-close')).toBeVisible();
    const order = await open.locator('[data-fo-sec]').evaluateAll((els) => els.map((e) => e.getAttribute('data-fo-sec')));
    expect(order.slice(0, 2)).toEqual(['amount', 'price']);
    await expect(open.locator('.cta')).toHaveCount(1);
    await expect(open.locator('.cta')).toHaveText('Mark Chips bought');
    const skip = open.getByRole('button', { name: 'Skip Chips' });
    const last = await open.locator('button').evaluateAll((bs) => bs[bs.length - 1].innerText.trim());
    expect(last).toBe('Skip Chips');
    expect(await color(skip)).toBe(await tokenColor(page, '--muted'));
    expect(await color(skip)).not.toBe(await tokenColor(page, '--warn'));
    // Bought: "Uncheck Chips", and nothing lit.
    await open.locator('.cta').click();
    await expect(open.getByRole('button', { name: 'Uncheck Chips' })).toBeVisible();
    await expect(open.locator('.cta')).toHaveCount(0);
  });

  test('her own line: Remove in red; a priced store names itself under "Buy it at"', async ({ page }) => {
    const sheet = await boot(page, [390, 844]);
    await openGroup(sheet, 'Drinks');
    await sheet.getByRole('button', { name: 'Open Party ice' }).click();
    const remove = sheet.locator('[data-food-open]').first().getByRole('button', { name: 'Remove Party ice' });
    expect(await color(remove)).toBe(await tokenColor(page, '--danger'));
    await sheet.locator('[data-food-open]').first().locator('.fo-close').click();
    await sheet.locator('[data-price-change]').click();
    await sheet.getByRole('button', { name: /Check store prices/ }).click();
    await sheet.getByRole('button', { name: /Find stores/ }).click();
    await sheet.getByRole('button', { name: new RegExp(STORE) }).first().click();
    await openGroup(sheet, 'Food');
    await sheet.getByRole('button', { name: 'Open Chicken wings' }).click();
    const where = sheet.locator('[data-food-open] [data-fo-sec="where"]');
    await expect(where.locator('.chip', { hasText: STORE })).toHaveCount(1);
    await expect(where.locator('.chip', { hasText: /^Grocery$/ })).toHaveCount(0);
  });
});

test.describe('1194: three panes', () => {
  test('sidebar 260 · list 400 · detail; the action in the pane bar; one Paid field', async ({ page }) => {
    const sheet = await boot(page, [1194, 834]);
    await openGroup(sheet, 'Food');
    // Bought first, so the row would carry a Paid box.
    await sheet.getByRole('button', { name: 'Mark Chips bought', exact: true }).click();
    await expect(sheet.getByLabel('What you paid for Chips', { exact: true })).toHaveCount(1);
    await sheet.getByRole('button', { name: 'Open Chips' }).click();
    const pane = page.locator('.fopen.fo-pane');
    await expect(pane).toBeVisible();
    const g = await page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width) }; };
      return { rail: r('.srail'), body: r('.sheet .sheet-body'), pane: r('.fopen.fo-pane'), vw: document.documentElement.clientWidth };
    });
    console.log('PANES', JSON.stringify(g));
    expect(g.rail.w).toBe(260);
    expect(g.body.w).toBe(400);
    expect(g.pane.x).toBe(g.body.x + 400);
    expect(g.pane.x + g.pane.w).toBeLessThanOrEqual(g.vw);
    expect(g.pane.w).toBeGreaterThanOrEqual(400);
    // Its action in its top bar: bought, so "Uncheck" and nothing lit; no box, no close.
    await expect(pane.locator('.fo-pane-bar [data-pane-act]')).toHaveText('Uncheck');
    await expect(pane.locator('.cta')).toHaveCount(0);
    await expect(pane.locator('.fcheck-hit, .fo-close')).toHaveCount(0);
    // The row stays, selected, without its Paid box: one Paid field, in the pane's Price.
    const row = sheet.locator('.frow.food-row.selected');
    await expect(row).toHaveAttribute('aria-current', 'true');
    await expect(row).toContainText('Chips');
    await expect(page.getByLabel('What you paid for Chips', { exact: true })).toHaveCount(1);
    await expect(pane.getByLabel('What you paid for Chips', { exact: true })).toHaveCount(1);
    // Not bought: the pane's one lit action.
    await row.locator('.fcheck-hit').click();
    await expect(pane.locator('.fo-pane-bar .cta')).toHaveText('Mark Chips bought');
  });

  test('in a store run, the one lit Done at the store sits at the top of the list column', async ({ page }) => {
    const sheet = await boot(page, [1194, 834], { foodAdd: [] });
    await sheet.locator('[data-store-pick] .store-line').click();
    await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Grocery' }).first().click();
    const done = sheet.locator('[data-run-done]');
    await expect(done).toHaveText(/^Done at Grocery — mark the other \d+ bought$/);
    const [dY, gY] = await Promise.all([done.evaluate((e) => e.getBoundingClientRect().top), sheet.locator('.fgroup').first().evaluate((e) => e.getBoundingClientRect().top)]);
    expect(dY).toBeLessThan(gY);
  });
});
