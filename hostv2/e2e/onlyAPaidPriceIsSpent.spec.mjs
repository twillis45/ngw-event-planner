// ONLY A PRICE THE HOST PAID COUNTS AS SPENT, as the host reads it (owner ruling 1, 12/16/2026; approved 12/26). The engine half is
// src/lib/__tests__/onlyAPaidPriceIsSpent; this holds the words the shell composes: the tick toast, the shopping group total, the
// pinned bar and the category lines. 390 wide, an invented plan: ribs about $46, ticked with and without typed prices.
// Words approved by the owner 12/26/2026 ("Use Opus wording").
import { test, expect, openSectionByName, settled, pinToday } from './fixtures.mjs';

const KEEP = ['p_ribs', 'p_chicken', 'p_buns', 'p_ice', 'p_foil_pans'];
const SKIP = 'p_burgers_dogs p_burgers_dogs_hotdogs p_burgers_dogs_links p_mac p_mac_cheese p_potato_salad p_beans p_greens p_cornbread p_slaw p_dessert p_dessert_poundcake p_dessert_cobbler p_condiments p_condiments_ketchup p_condiments_mustard p_condiments_hotsauce p_condiments_cheese p_condiments_lettuce p_condiments_onion p_condiments_pickles p_seasoning p_seasoning_marinade p_red_drink p_red_drink_sugar p_soda_water p_soda_water_water p_grown_folks p_grown_folks_liquor p_grown_folks_mixers p_fuel p_fuel_fluid p_foil_pans_foil p_foil_pans_spoons p_togo p_togo_foil p_togo_zip p_tableware p_tableware_cups p_tableware_napkins p_tableware_cutlery p_cleanup p_cleanup_gloves p_cleanup_sanitizing'.split(' ');
const PAID = { p_ribs: 52, p_chicken: 24, p_buns: 14, p_ice: 8, p_foil_pans: 22 };
const PLAN = {
  id: 'sp', name: 'Maple Street Cookout', type: 'Cookout', date: '2027-01-23', startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue',
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', totalBudget: 800, budget: [], vendors: [], guests: [], timeline: [],
  createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken', grill_master: 'Host grills' },
  foodSkip: Object.fromEntries(SKIP.map((k) => [k, true])),
};
const mk = (got, priced) => ({
  ...PLAN, foodGot: Object.fromEntries(got.map((k) => [k, true])),
  foodLocked: Object.fromEntries(priced.map((k) => [k, PAID[k]])), foodReal: Object.fromEntries(priced.map((k) => [k, true])),
});
const SOME = mk(['p_ribs', 'p_chicken', 'p_buns', 'p_ice'], ['p_ribs']);

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function boot(page, ev) {
  await pinToday(page, '2027-01-08');
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('./?elegant=1&parts=new&shell=new&neu=1&noanalytics=1');
  await settled(page);
}
const toShop = async (page) => {
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await expect(page.locator('[data-shop-bar]').first()).toBeVisible();
};
const bar = (page) => page.locator('[data-shop-bar]').first();
const tick = (page, name) => page.locator(`button.fcheck-hit[aria-label="Mark ${name} bought"]`).first().click();
const toast = (page) => page.locator('.toast.on').first();

test('a tick with no price: planned in the toast, unpriced in the group and the bar', async ({ page }) => {
  await boot(page, mk([], []));
  await toShop(page);
  await expect(bar(page)).toContainText('about $105 still estimated');
  await tick(page, 'Ribs');
  await expect(toast(page)).toContainText('Bought Ribs (~$45.50 est.) — 1 price to add.');
  await expect(bar(page)).toContainText('1 price to add');
  await expect(page.locator('.neu-cat-head').first()).toContainText('about $72 still estimated · 1 price to add');
  await expect(bar(page)).not.toContainText('paid');
});

test('some priced: paid, planned and unpriced everywhere the list says money', async ({ page }) => {
  await boot(page, mk(['p_ribs', 'p_chicken', 'p_buns'], ['p_ribs']));
  await toShop(page);
  await tick(page, 'Ice');
  await expect(toast(page)).toContainText('Bought Ice (~$8.50 est.) — 3 prices to add.');
  await expect(bar(page)).toContainText('$52 paid · about $59 still estimated');
  await expect(bar(page)).toContainText('3 prices to add');
  await expect(page.locator('.neu-cat-head').first()).toContainText('$52 paid · about $26 still estimated · 1 price to add');
});

// A priced line is already bought (PAID IS BOUGHT), so the priced tick to check is taking one back off.
test('a priced line unticked says what spent is now, and how many are still unpriced', async ({ page }) => {
  await boot(page, mk(['p_chicken', 'p_ice'], ['p_ribs', 'p_ice']));
  await toShop(page);
  await page.locator('button.fcheck-hit[aria-label^="Unmark Ice"]').first().click();
  await expect(toast(page)).toContainText('Put back Ice — spent is now $52, 1 price to add.');
});

test('Your money: the category lines say paid and unpriced', async ({ page }) => {
  await boot(page, SOME);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const costs = page.locator('[data-part-rows="costs"]').first();
  await expect(costs).toContainText('$52 paid · 2 prices to add');
  await expect(costs).toContainText('1 price to add');
  await expect(costs).toContainText('estimate · from your shopping list');
  await expect(costs).not.toContainText('planned');
});

// THE SHELL SAYS IT ONCE (SP re-review, 12/26). Under ?neu=1 the shell must call
// setSeparatePrices, or Your money counts one tableware line where the list shows
// four (cups, napkins and cutlery sit under tableware).
test('cups under tableware: the list bar and What’s spent count the same prices to add', async ({ page }) => {
  const WARE = ['p_tableware', 'p_tableware_cups', 'p_tableware_napkins', 'p_tableware_cutlery'];
  const ev = { ...mk([...KEEP, ...WARE], []), foodSkip: Object.fromEntries(SKIP.filter((k) => !WARE.includes(k)).map((k) => [k, true])) };
  await boot(page, ev);
  await toShop(page);
  await expect(bar(page)).toContainText(`${KEEP.length + WARE.length} prices to add`);
  await boot(page, ev);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const fold = page.locator('[data-parts-kit="money"] [data-path-fold] button');
  if ((await fold.count()) && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(page.locator('[data-parts-kit="money"] [data-path] [data-step="spent"]')).toContainText(`${KEEP.length + WARE.length} prices to add`);
});

// KEEP OLD SAVED PRICES (owner 12/26): a price typed now is marked at the
// shell's write path, so it covers only its line; without the mark it would read
// as an old saved dish price and swallow the parts.
test('a dish price typed now is marked, and its parts keep their own prices to add', async ({ page }) => {
  const WARE = ['p_tableware', 'p_tableware_cups', 'p_tableware_napkins', 'p_tableware_cutlery'];
  const ev = { ...mk(WARE, []), foodSkip: Object.fromEntries(SKIP.filter((k) => !WARE.includes(k)).map((k) => [k, true])) };
  await boot(page, ev);
  await toShop(page);
  await expect(bar(page)).toContainText('4 prices to add');
  const toFold = page.getByRole('button', { name: 'Show the list' }).first();
  if (await toFold.count()) await toFold.click();
  await page.getByRole('button', { name: /^Open .*(tableware|plates)/i }).first().click();
  const paid = page.locator('[data-shop-item-sheet] input[aria-label^="What you paid for "]').first();
  await paid.fill('12'); await paid.press('Enter');
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodLinePrice || null)).toEqual({ p_tableware: true });
  await page.keyboard.press('Escape');
  await expect(bar(page)).toContainText('3 prices to add');
});

// REVIEW ROUND 2 (12/29). "not booked yet" became a part of the money bar, and Your money's page bar had no color for
// it, so a chosen stay looked like room left. Measured: each drawn part has a fill of its own, apart from the track.
const STAY = { lodgingOptions: [{ id: 'o1', label: 'Lake House', url: 'https://example.com/1', sleeps: 12, totalPrice: 3000, fees: 400, status: 'chosen' }], totalBudget: 9000 };
const fills = (bar) => bar.evaluate((el) => {
  const paint = (n) => getComputedStyle(n).backgroundColor;
  return { track: paint(el), parts: [...el.querySelectorAll(':scope > i')].map((i) => [i.getAttribute('data-mbar-seg') || i.className, paint(i), Math.round(i.getBoundingClientRect().width)]) };
});
const clear = /rgba\(.*, 0\)$|^transparent$/;
test('Your money: the not-booked part is drawn in its own color, on the page bar and on the sheet’s', async ({ page }, info) => {
  await boot(page, { ...SOME, ...STAY, vendors: [{ id: 'v-dj', name: 'Elm Sound', category: 'DJ', status: 'Booked', cost: 900 }] });
  await page.goto('./?elegant=1&noanalytics=1');
  await settled(page);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const check = async (bar, where) => {
    const { track, parts } = await fills(bar);
    console.log('BAR', where, track, JSON.stringify(parts));
    const mine = parts.find(([k]) => k === 'notBooked');
    expect(mine, where + ' draws the part').toBeTruthy();
    expect(mine[1], where + ' fill').not.toMatch(clear);
    expect(mine[2], where + ' width').toBeGreaterThan(20);
    for (const [k, c] of parts) if (k !== 'notBooked') expect(mine[1], `${where}: not the ${k} fill`).not.toBe(c);
    expect(mine[1], where + ': not the track').not.toBe(track);
  };
  await check(page.locator('[data-money-bar]').first(), 'page');
  await page.getByRole('button', { name: 'How we got this' }).first().click();
  await check(page.locator('.sheet .mbar').last(), 'sheet');
});

test('Your money: the well’s spoken label says paid', async ({ page }) => {
  // A balance still owed: with nothing left to do the page says it is done and draws no well.
  await boot(page, { ...SOME, totalBudget: 9000, vendors: [{ id: 'v-dj', name: 'Elm Sound', category: 'DJ', status: 'Booked', cost: 900 }] });
  await openSectionByName(page, 'Your money', { settle: 700 });
  await expect(page.locator('[data-money-wq]').first()).toHaveAttribute('aria-label', /\$52 paid\. /);
});
