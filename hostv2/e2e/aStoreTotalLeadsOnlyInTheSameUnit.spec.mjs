// ─── A STORE TOTAL LEADS ONLY IN THE SAME UNIT (shopping package #63, approved
// renders, owner decision 3, 12/4/2026) ─────────────────────────────────────
// With a store picked, a line's store total leads, and counts in her total,
// only where packs × shelf price works out in the plan's own unit (wings: 14
// lbs in 3-lb packs = 5 × $10.00 = $50). Chips can't be (servings vs 8 oz), so
// the estimate leads and "<store> $2.00 · 8 oz" sits under it. A bundle splits
// by shelf share (chips and dips). The walk-in range and the bottom bar follow
// the same rule. Demo data, a mocked store; nothing is sent. 390 and 1194,
// ?parts=new&shell=new (the old shell's store path is threeLayersOfPrice).
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const STORE = 'Harris Teeter – Towne Center at Laurel';
const PLAN = { id: 'shop-rule', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const SHELF = {
  'chicken wings': { price: 10, size: '3 lb', soldBy: 'UNIT', description: 'Whole Fresh Chicken Wings' },
  chips: { price: 2, size: '8 oz', soldBy: 'UNIT', description: 'Lay’s Classic Potato Chips' },
  'dips (queso, guac, salsa, french onion)': { price: 3.13, size: '15 oz', soldBy: 'UNIT', description: 'Dean’s French Onion Dip' },
};

const boot = async (page, [w, h]) => {
  await page.route('**/api/shopping/kroger/locations**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ configured: true, locations: [{ locationId: '09700001', name: STORE, address: '1 Demo Way' }] }) }));
  await page.route('**/api/shopping/kroger/search-list', async (r) => {
    const sent = JSON.parse(r.request().postData() || '{}');
    const results = (sent.items || []).map((i) => {
      const hit = SHELF[String(i.name).toLowerCase()];
      return hit ? { name: i.name, matched: true, ...hit } : { name: i.name, matched: false };
    });
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true, results }) });
  });
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food), { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};
const barDollars = async (page) => {
  const t = (await page.locator('.ftotal-r').innerText()).replace(/\s+/g, ' ');
  const m = t.match(/about \$([\d,]+)/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
};
const pickStore = async (page, sheet) => {
  // The one price line's Change opens Prices; picking a store returns to the list.
  await sheet.locator('[data-price-change]').click();
  await sheet.getByRole('button', { name: /Check store prices/ }).click();
  await sheet.getByRole('button', { name: /Find stores/ }).click();
  await sheet.getByRole('button', { name: new RegExp(STORE) }).first().click();
  await expect(sheet).toContainText('3 of 13 lines priced');
};
const openGroups = async (sheet) => {
  for (const g of ['Food', 'Drinks', 'Dessert', 'Supplies']) {
    const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
    if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
  }
};
const row = (page, sheet, nm) => sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: new RegExp('^' + nm) }) }).first();

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('the store total leads and counts only where it is computable; elsewhere the estimate leads', async ({ page }) => {
      const sheet = await boot(page, vp);
      const before = await barDollars(page);
      expect(before).toBeGreaterThan(0);
      await pickStore(page, sheet);
      await openGroups(sheet);
      // Wings: the store's total leads, the pack size leads the math line.
      const wings = row(page, sheet, 'Chicken wings');
      await expect(wings.locator('[data-store-math]')).toHaveText('3-lb packs · 5 × $10.00 = $50');
      await expect(wings.locator('.f-price .amt')).toHaveText('$50');
      await expect(wings.locator('.f-price-s')).toHaveText(STORE);
      // Chips: servings vs 8 oz can't be multiplied, so the estimate leads and
      // the shelf price sits under it as a reference.
      const chips = row(page, sheet, 'Chips');
      // The figure the totals count, then its range, marked est. in one line
      // (budget audit J, 12/5/2026), so no separate "est." tag under it.
      await expect(chips.locator('.f-price .amt')).toHaveText(/^about \$\d+ \(\$\d+–\$\d+\) est\.$/);
      await expect(chips.locator('.f-price-s')).toHaveCount(0);
      await expect(chips.locator('[data-store-ref]')).toHaveText(STORE + ' $2.00 · 8 oz');
      await expect(sheet).not.toContainText(STORE + ':');
      // The bar counts the wings at $50 instead of their estimate midpoint; the
      // rest stays at the estimate.
      const after = await barDollars(page);
      expect(after).toBeLessThan(before);
      // Opened, wings says what counts, first.
      await wings.locator('.f-body').click();
      const open = sheet.locator('[data-food-open]').first();
      await expect(open.locator('[data-fo-sec="price"] h3')).toContainText('Your list uses ' + STORE + '’s $50');
      const first = open.locator('[data-fo-sec="price"] .prow').first();
      await expect(first).toHaveAttribute('data-store-total-row');
      await expect(first).toContainText('Counts in your total');
      await expect(open).not.toContainText('a reference, not in your total');
    });

    test('a bundle splits by shelf share, and its total does not move', async ({ page }) => {
      const sheet = await boot(page, vp);
      await openGroups(sheet);
      const chips0 = (await row(page, sheet, 'Chips').locator('.f-price .amt').innerText()).match(/\$(\d+)–\$(\d+)/);
      const [lo, hi] = [Number(chips0[1]), Number(chips0[2])];
      await expect(row(page, sheet, 'Dips').locator('.f-price')).toContainText('with the chips');
      await pickStore(page, sheet);
      await openGroups(sheet);
      const read = async (nm) => (await row(page, sheet, nm).locator('.f-price .amt').innerText()).match(/\$(\d+)–\$(\d+)/).slice(1).map(Number);
      const c = await read('Chips'); const d = await read('Dips');
      expect(c[0] + d[0]).toBe(lo);
      expect(c[1] + d[1]).toBe(hi);
      // By shelf share: $2.00 chips vs $3.13 dip.
      expect(c[0]).toBe(Math.round((lo * 2) / 5.13));
      expect(c[1]).toBe(Math.round((hi * 2) / 5.13));
      await expect(row(page, sheet, 'Dips').locator('.f-price')).not.toContainText('with the chips');
    });

    test('at the store, the walk-in range uses the store total where it counts', async ({ page }) => {
      const sheet = await boot(page, vp);
      await pickStore(page, sheet);
      await sheet.locator('[data-store-pick] .store-line').click();
      await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: STORE }).click();
      const line = sheet.locator('p.grounding', { hasText: 'walk in expecting' });
      await expect(line).toHaveText(new RegExp('^\\d+ left at ' + STORE + ' — walk in expecting about \\$\\d+–\\$\\d+$'));
    });
  });
}
