// ─── THE SHOPPING LIST UNDER ?neu=1 (SH1 and SH3, owner mockups and rework note 12/10/2026) ─
// With one store picked, the list says which store and how far along the run is
// ("Grocery 1 of 4"). The pinned bar keeps its approved "paid / still estimated"
// copy and nothing else (owner 12/10). Rework 12/10 ("a little overwhelming"): the list
// is flat under ONE control, a title and ONE store tray, with no group progress bar,
// no "Check off all", no "walk in expecting" sentence; an opened line is a SHEET over
// the list, never an expansion inside it. All of it is the depth look only: without
// ?neu=1 the list is as it was. Own viewport, 390x844. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

test.use({ viewport: { width: 390, height: 844 } });

const PLAN = { id: 'store-head', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  sourcing: 'butcher' };

const boot = async (page, query, plan = PLAN) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new' + query);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
// Picks the store with the most lines (not "All stores"), and returns its name. ?neu=1 has the tray,
// the flag off has the menu: both set the same shopStore.
const atBiggestStore = async (sheet) => {
  const tray = sheet.locator('[data-store-pick][role="radiogroup"] [role="radio"]');
  if (await tray.count()) {
    const n = await tray.count();
    let best = { i: -1, n: -1, name: '' };
    for (let i = 0; i < n; i += 1) {
      const name = (await tray.nth(i).innerText()).trim();
      const c = Number(await tray.nth(i).getAttribute('data-count'));
      if (name !== 'All' && c > best.n) best = { i, n: c, name };
    }
    await tray.nth(best.i).click();
    return best;
  }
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
  await expect(sheet.locator('[data-store-head]')).toHaveCount(0); // all stores: no store header...
  await expect(sheet.locator('[data-list-head] .nsh-name')).toHaveText('The list'); // ...the title says what it is
  const store = await atBiggestStore(sheet);
  const head = sheet.locator('[data-store-head]');
  await expect(head).toBeVisible();
  await expect(head.locator('.nsh-name')).toHaveText(store.name);
  const m = Number(((await head.locator('.nsh-count').innerText()).match(/^0 of (\d+)$/) || [])[1]);
  expect(m, 'nothing is bought yet, so it reads 0 of M').toBeGreaterThan(1);
  // The header counts the rows the run shows.
  expect(await sheet.locator('[data-food-row]').count()).toBe(m);
  await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
  await expect(head.locator('.nsh-count')).toHaveText(`1 of ${m}`);
  // The approved bar copy is the only line.
  await expect(page.locator('[data-shop-bar] .ft-a')).toBeVisible();
});

test('without ?neu=1 the list has no store header, and the bar copy is the approved one', async ({ page }) => {
  const sheet = await boot(page, '');
  await atBiggestStore(sheet);
  await sheet.locator('[data-food-row] .fcheck, [data-food-row] button[aria-label^="Mark"]').first().click();
  await expect(page.locator('[data-shop-bar] .ft-a')).toBeVisible();
  await expect(page.locator('[data-store-head]')).toHaveCount(0);
  await expect(page.locator('[data-shop-bar] .ft-a')).toHaveText(/(paid|estimated|nothing priced yet)/);
});

// ─── THE LIST (SH1), ?neu=1: flat, one control, one tray, one count ──────────
test('?neu=1: the list has one price control above the title, one store tray, and no group bar, "Check off all" or walk-in sentence', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', PLAN);
  const store = await atBiggestStore(sheet);
  const list = sheet.locator('[data-food-section="list"]');
  // ONE price/store control row above the title: the prices button, and nothing like "I'm at ..." or "Prices: ...".
  await expect(sheet.locator('[data-price-change]')).toHaveCount(1);
  await expect(sheet.locator('[data-price-line]')).toHaveCount(0);
  await expect(sheet.locator('.store-line, .store-menu')).toHaveCount(0);
  await expect(sheet.getByText(/I.m at /)).toHaveCount(0);
  // The one price control says what it does (owner, 12/28/2026 "Build shopping").
  await expect(sheet.getByText('See prices at a store near you')).toHaveCount(1);
  await expect(sheet.locator('[data-price-change]')).toContainText('See prices at a store near you');
  const order = await sheet.evaluate(() => {
    const q = (s) => document.querySelector('.sheet[role="dialog"] ' + s);
    const before = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
    const prices = q('[data-price-change]'); const title = q('.neu-store-head'); const tray = q('[data-store-pick]'); const row = q('[data-food-row]');
    return { pricesThenTitle: before(prices, title), titleThenTray: before(title, tray), trayThenRows: before(tray, row) };
  });
  expect(order).toEqual({ pricesThenTitle: true, titleThenTray: true, trayThenRows: true });
  // the tray is the one store switch: it names the store and sets the same state as the old menu
  await expect(sheet.locator('[data-store-pick] [role="radio"][aria-checked="true"]')).toHaveText(store.name);
  // flat list: no per-group progress bar, no "Check off all", no sentence under the store heading
  await expect(sheet.locator('.fg-track')).toHaveCount(0);
  await expect(sheet.getByText(/Check off all|Uncheck all/)).toHaveCount(0);
  await expect(sheet.getByText(/walk in expecting|left at /)).toHaveCount(0);
  await expect(sheet.locator('[data-store-head] .nsh-count')).toHaveText(/^0 of \d+$/);
  // the tray's other segments switch the run
  await sheet.locator('[data-store-pick] [role="radio"]', { hasText: 'All' }).click();
  await expect(sheet.locator('[data-store-head]')).toHaveCount(0);
  await expect(list).toBeVisible();
});
test('without ?neu=1 the list keeps its price line, store menu, group bar, "Check off all" and walk-in sentence', async ({ page }) => {
  const sheet = await boot(page, '', PLAN);
  await atBiggestStore(sheet);
  await expect(sheet.locator('[data-price-line]')).toHaveCount(1);
  await expect(sheet.locator('.store-line')).toHaveCount(1);
  await expect(sheet.locator('.fg-track').first()).toBeAttached();
  await expect(sheet.getByText(/Check off all/).first()).toBeVisible();
  await expect(sheet.getByText(/walk in expecting/)).toBeVisible();
});

// ─── THE OPENED ITEM (SH3, SH9, SH10), ?neu=1: a sheet over the list ─────────
// The default plan prices at the grocery. Chicken wings are a protein line with
// per-store data, so "Buy it at" shows a range per store from the engine and the
// price opens to where it came from; Chips have no per-store data, so no ranges.
const GROCERY_PLAN = { ...PLAN, id: 'item-neu', sourcing: undefined };
const openRow = async (sheet, name) => {
  // ?neu=1: every category starts open, so every line is already on screen.
  await sheet.getByRole('button', { name: new RegExp('^Open ' + name) }).first().click();
  return sheet.page().locator('[data-shop-item-sheet]');
};
test('?neu=1: tapping a line opens a sheet over the list, and nothing expands inside the list', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const item = await openRow(sheet, 'Chicken wings');
  const rowsBefore = await sheet.locator('[data-food-row]').count();
  expect(rowsBefore).toBeGreaterThan(0);
  await expect(item).toBeVisible();
  await expect(item).toHaveAttribute('role', 'dialog');
  await expect(item.locator('[data-food-open]')).toHaveCount(1);
  await expect(item.getByRole('heading', { level: 2 })).toHaveText('Chicken wings');
  // the list behind it has no expanded row, and is the same list it was
  await expect(sheet.locator('[data-food-open], .fopen')).toHaveCount(0);
  expect(await sheet.locator('[data-food-row]').count()).toBe(rowsBefore);
  expect(await page.locator('.sheet[role="dialog"]').count()).toBe(2);
  // the list sheet is not reachable while the item is up (inert), and Escape closes only the item
  expect(await sheet.evaluate((el) => el.inert)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(item).toHaveCount(0);
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => el.inert)).toBe(false);
  expect(await sheet.locator('[data-food-row]').count()).toBe(rowsBefore);
  // Done closes it too
  await openRow(sheet, 'Chicken wings');
  await page.locator('[data-shop-item-sheet] .sheet-done').click();
  await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
});
test('?neu=1: the sheet holds title, amount line, ONE "where this came from", Buy it at, Low/High, What you paid, two rows, Skip / Got it, in that order', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const item = await openRow(sheet, 'Chicken wings');
  const at = await item.evaluate((root) => {
    const q = (s) => root.querySelector(s);
    const pos = {
      title: q('.sheet-head strong'), amount: q('[data-ni-amount]'), from: q('[data-where-from]'), buy: q('[data-buy-at]'),
      ends: q('[data-cost-ends]'), paid: q('.fo-paid'), insta: q('[data-ni-instacart]'), swaps: q('[data-swaps]'), foot: q('[data-ni-foot]'),
    };
    const names = Object.keys(pos);
    const missing = names.filter((n) => !pos[n]);
    const ordered = names.every((n, i) => !i || !!(pos[names[i - 1]].compareDocumentPosition(pos[n]) & Node.DOCUMENT_POSITION_FOLLOWING));
    return {
      missing, ordered,
      fromCount: root.querySelectorAll('[data-where-from]').length,
      priceFromInsideIt: !!q('[data-where-from] [data-price-from]'),
      priceFromOutside: [...root.querySelectorAll('[data-price-from]')].filter((e) => !e.closest('[data-where-from]')).length,
      cameFromLinks: [...root.querySelectorAll('summary')].filter((e) => /came from/i.test(e.innerText)).length,
      footButtons: [...q('[data-ni-foot]').querySelectorAll('button')].map((b) => b.innerText.trim()),
      headings: root.querySelectorAll('h1,h2,h3,[role="heading"]').length,
    };
  });
  expect(at.missing, 'every part with data behind it is drawn').toEqual([]);
  expect(at.ordered, 'in the order of the canvas').toBe(true);
  expect(at.fromCount, 'one "where this came from", not two').toBe(1);
  expect(at.cameFromLinks).toBe(1);
  expect(at.priceFromInsideIt, 'the price source lives inside that one link').toBe(true);
  expect(at.priceFromOutside).toBe(0);
  expect(at.footButtons).toEqual(['Skip', 'Got it']);
  expect(at.headings, 'one heading on the sheet: its title').toBe(1);
  // it is a quiet phone screen: count the controls and headings the viewport holds
  const held = await item.evaluate((root) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const d = e.closest('details:not([open])'); if (d && !(e.tagName === 'SUMMARY' && e.parentElement === d)) return false; return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
    return { controls: [...root.querySelectorAll('button, input, summary, a[href]')].filter(vis).length, headings: [...root.querySelectorAll('h1,h2,h3,[role="heading"]')].filter(vis).length };
  });
  expect(held.headings).toBeLessThanOrEqual(1);
  expect(held.controls, 'the owner counted about 15 controls and 4 headings in one screen of the old inline item').toBeLessThanOrEqual(15);
});
test('?neu=1: a protein line shows each store\'s range in the tray, the one link opens where the number and the price came from, a swap says why', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  const ranges = open.locator('[data-buy-at] [data-channel-range]');
  expect(await ranges.count()).toBeGreaterThanOrEqual(2);
  for (const t of await ranges.allInnerTexts()) expect(t).toMatch(/\$\d[\d,]*.\$\d[\d,]*/);
  const from = open.locator('[data-where-from]');
  await from.locator('summary').click();
  await expect(from.locator('[data-price-from]')).toContainText(/Checked [A-Z][a-z]+ \d{4}/);
  await expect(from.locator('[data-price-from] li').first()).toBeVisible();
  const swaps = open.locator('[data-swaps]');
  await swaps.locator('summary').click();
  await expect(swaps.locator('[data-swap-reasons] li').first()).toContainText(/Counts at/);
  await open.locator('.sheet-done').click();
  const chips = await openRow(sheet, 'Chips');
  await expect(chips.locator('[data-buy-at] [data-channel-range]'), 'no per-store data for chips, so no ranges').toHaveCount(0);
  await expect(chips.locator('[data-where-from] [data-price-from]')).toHaveCount(1);
});
test('?neu=1: the estimate card is gone; Low end and High end carry the range', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  await expect(open.getByText(/Your list uses/)).toHaveCount(0);
  await expect(open.locator('.plist')).toHaveCount(0);
  await expect(open.getByText(/^Estimate$/)).toHaveCount(0);
  const ends = open.locator('[data-cost-ends] .mini');
  await expect(ends).toHaveCount(2);
  await expect(ends.nth(0)).toHaveText(/^Low end · \$\d/);
  await expect(ends.nth(1)).toHaveText(/^High end · \$\d/);
});
test('?neu=1: the amount is one line, tapping it types a number, and the list re-sizes through the same write', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  await expect(open.locator('.fo-stepper')).toHaveCount(0);
  const line = open.locator('[data-ni-amount] [data-qty-edit]');
  const before = Number(((await line.innerText()).match(/^(\d+(?:\.\d+)?)/) || [])[1]);
  expect(before).toBeGreaterThan(0);
  await line.click();
  const box = open.locator('[data-ni-amount] input');
  await expect(box).toBeFocused();
  await box.fill(String(before + 3));
  await box.press('Enter');
  await expect(open.locator('[data-ni-amount] [data-qty-edit]')).toHaveText(new RegExp('^' + (before + 3) + ' '));
  // Escape in the box cancels the edit and leaves the sheet open
  await open.locator('[data-ni-amount] [data-qty-edit]').click();
  await open.locator('[data-ni-amount] input').fill('99');
  await page.keyboard.press('Escape');
  await expect(open.locator('[data-ni-amount] [data-qty-edit]')).toHaveText(new RegExp('^' + (before + 3) + ' '));
  await expect(open).toBeVisible();
});
test('?neu=1: Got it marks the line bought and closes the sheet; Skip takes it out of the total', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  await open.getByRole('button', { name: /^Got it/ }).click();
  await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /^Unmark Chicken wings/ })).toBeVisible();
  const chips = await openRow(sheet, 'Chips');
  await chips.getByRole('button', { name: /^Skip Chips/ }).click();
  await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
  await expect(sheet.locator('.fcheck-hit[aria-label^="Bring back Chips"]')).toBeVisible();
});
test('?neu=1: "Find it on Instacart" is in the sheet and opens the app\'s own per-item search (no network)', async ({ page }) => {
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  const row = open.locator('[data-ni-instacart]');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Find it on Instacart');
  await row.click();
  const urls = await page.evaluate(() => window.__opened);
  expect(urls).toHaveLength(1);
  const u = new URL(urls[0]);
  expect(u.origin + u.pathname).toBe('https://www.instacart.com/store/s');
  expect(u.searchParams.get('k')).toMatch(/chicken|wing/i);
  // a line already bought has nothing left to search for, as in the share sheet's run
  await open.getByRole('button', { name: /^Got it/ }).click();
  const again = await openRow(sheet, 'Chicken wings');
  await expect(again.locator('[data-ni-instacart]')).toHaveCount(0);
});
test('?neu=1: a line that carries a diet flag shows it in the sheet as one quiet line, not a chip; the list row carries only name, amount and price', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', { ...GROCERY_PLAN, foodChoices: { dietary: ['Vegetarian'] } });
  const open = await openRow(sheet, 'Chicken wings');
  await expect(open.locator('[data-ni-quiet]')).toHaveText(/Not vegetarian/);
  await expect(open.locator('.tag')).toHaveCount(0);
  await expect(open.locator('[data-ni-quiet]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  const row = sheet.locator('[data-food-row]', { has: page.getByRole('button', { name: /^Open Chicken wings/ }) });
  await expect(row.locator('[data-word], .f-amt2, .f-store, [data-store-math]')).toHaveCount(0);
  await expect(row.locator('[data-amount-line] b')).toHaveCount(1);
});
// CATEGORIES, NOT ONE FLAT LIST (owner, 12/12/2026: "Food list shouldn't be flat, we
// need categories"). Each category is a plate with its own head; inside one, bought
// lines still sit last under one hairline.
test('?neu=1: the list is in category plates, each with its own head; bought lines sit last in their plate, and every line she buys has one Paid box', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const food = sheet.locator('[data-food-row]');
  expect(await food.count()).toBeGreaterThan(2);
  await expect(sheet.locator('.fg-head, .fg-badge, .fg-track, .f-paid-row')).toHaveCount(0);
  const cats = sheet.locator('.fgroup.neu-cat');
  expect(await cats.count()).toBeGreaterThan(1);
  expect(await sheet.locator('.neu-cat-head').count()).toBe(await cats.count());
  const mains = sheet.locator('[data-shop-cat]', { has: page.getByRole('button', { name: /^Open Chicken wings/ }) });
  await expect(mains.locator('.neu-cat-head')).toHaveAttribute('aria-expanded', 'true');
  const open = await openRow(sheet, 'Chicken wings');
  await open.getByRole('button', { name: /^Got it/ }).click();
  await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
  const rows = await mains.locator('[data-food-row]').evaluateAll((els) => els.map((e) => ({ got: e.classList.contains('got'), first: e.classList.contains('first-got') })));
  const firstGot = rows.findIndex((r) => r.got);
  expect(firstGot).toBeGreaterThanOrEqual(0);
  expect(rows.slice(firstGot).every((r) => r.got), 'every bought line is after every unbought one').toBe(true);
  expect(rows.filter((r) => r.first)).toHaveLength(firstGot > 0 ? 1 : 0);
  // A Paid box on every row she buys (owner, 12/28/2026), never the old second line under a bought row.
  await expect(sheet.locator('.f-paid-row')).toHaveCount(0);
  const buys = sheet.locator('[data-food-row]:not(.skipped)');
  expect(await buys.evaluateAll((els) => els.filter((e) => e.querySelectorAll('[data-row-paid]').length !== 1).map((e) => e.getAttribute('data-food-row')))).toEqual([]);
  const reopened = await openRow(sheet, 'Chicken wings');
  await expect(reopened.getByText('What you paid')).toBeVisible();
});
test('?neu=1: under the amount and its meter, above Low end / High end, the sheet has ONE price line with its source tag (the old "Counts in your total" caption is folded into it)', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  const line = open.locator('[data-ni-price]');
  await expect(line).toHaveCount(1);
  await expect(open.locator('[data-ni-caps]')).toHaveCount(0);
  await expect(line.locator('[data-ni-price-tag]')).toHaveText(/^(estimate|typed|found|paid)$/);
  const order = await open.evaluate((el) => {
    const c = el.querySelector('[data-ni-price]'); const e = el.querySelector('[data-cost-ends]');
    return !!(c && e && (c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(order, 'the price line sits above the ends').toBe(true);
});
test('without ?neu=1 the opened item stays inline, with its stepper, estimate card and none of the sheet', async ({ page }) => {
  const sheet = await boot(page, '', GROCERY_PLAN);
  const g = sheet.locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
  if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
  await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const open = sheet.locator('[data-food-open]');
  await expect(open).toBeVisible();
  await expect(page.locator('[data-shop-item-sheet]')).toHaveCount(0);
  await expect(open.locator('.fo-stepper')).toHaveCount(1);
  await expect(open.getByText('Your list uses the estimate')).toBeVisible();
  await expect(open.locator('[data-channel-ranges], [data-price-from], [data-swap-reasons], [data-buy-at], [data-ni-foot]')).toHaveCount(0);
});

// ─── SHARING (SH7, SH11), ?neu=1 ─────────────────────────────────────────────
// Print groups by store when stores are known; "Send a run to a helper" is a text
// hand-off of one store's list and says plainly that ticking off is not live.
const openShare = async (sheet) => { await sheet.locator('[data-shop-share]').first().click(); await expect(sheet.page().locator('[data-share-act="Copy"]')).toBeVisible(); };
test('?neu=1: Print is by store; the run sheet picks a list, shows its size, and says ticking off is not live', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { const p = document.querySelector('.printsheet'); window.__printed = p ? p.innerText : ''; }; });
  const sheet = await boot(page, '&neu=1', PLAN);
  await openShare(sheet);
  await page.locator('[data-share-act="Print"]').click();
  await page.waitForFunction(() => typeof window.__printed === 'string' && window.__printed.length > 0, null, { timeout: 8000 });
  const printed = await page.evaluate(() => window.__printed);
  expect(printed).toMatch(/by store/i);
  expect(printed).toMatch(/Butcher|Grocery|Costco/);
  await page.locator('[data-share-act="Send a run to a helper"]').click();
  const run = page.locator('[data-shop-run-sheet]');
  await expect(run).toBeVisible();
  await expect(run.locator('[data-run-summary]')).toContainText(/\d+ items?/);
  await expect(run.locator('[data-run-note]')).toContainText(/isn’t live yet/);
  const picks = run.locator('[data-run-pick]');
  expect(await picks.count()).toBeGreaterThanOrEqual(2);
  await run.locator('[data-run-pick="whole"]').click();
  await expect(run.locator('[data-run-pick="whole"]')).toHaveAttribute('aria-checked', 'true');
  await expect(run.locator('[data-run-act="text"]')).toBeEnabled();
});
test('without ?neu=1 the share sheet has no run row and Print keeps its food groups', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { const p = document.querySelector('.printsheet'); window.__printed = p ? p.innerText : ''; }; });
  const sheet = await boot(page, '', PLAN);
  await openShare(sheet);
  await expect(page.locator('[data-share-act="Send a run to a helper"]')).toHaveCount(0);
  await page.locator('[data-share-act="Print"]').click();
  await page.waitForFunction(() => typeof window.__printed === 'string' && window.__printed.length > 0, null, { timeout: 8000 });
  expect(await page.evaluate(() => window.__printed)).not.toMatch(/by store/i);
});

// ─── FIT (?neu=1): nothing sits in an empty well, and a placeholder is read whole ──
test('?neu=1: the two estimate ends share their tray, and the add-items cost box shows "cost (optional)" whole', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  const ends = open.locator('[data-cost-ends]');
  await expect(ends).toBeVisible();
  const btns = ends.locator('.mini');
  expect(await btns.count()).toBeGreaterThanOrEqual(2);
  const tray = await ends.boundingBox();
  const boxes = [];
  for (let i = 0; i < 2; i += 1) boxes.push(await btns.nth(i).boundingBox());
  expect(Math.abs(boxes[0].width - boxes[1].width), 'the two ends are the same width').toBeLessThanOrEqual(2);
  expect(boxes[0].width + boxes[1].width, 'together they fill the tray').toBeGreaterThanOrEqual(tray.width * 0.9);
  await open.locator('.sheet-done').click();
  await sheet.getByRole('button', { name: /Add an item you.re bringing or buying/ }).click();
  const cost = sheet.locator('[data-food-add-cost]');
  await expect(cost).toBeVisible();
  // Every input in the row (who is bringing it, and the cost) shows its placeholder whole.
  const fits = await cost.evaluate((el) => [...el.closest('.actions-row').querySelectorAll('input')].filter((i) => i.placeholder).map((i) => {
    const cs = getComputedStyle(i); const c = document.createElement('canvas').getContext('2d');
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return { ph: i.placeholder, need: c.measureText(i.placeholder).width, have: i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) };
  }));
  expect(fits.length, 'the row has the bringer and the cost inputs').toBeGreaterThanOrEqual(2);
  for (const f of fits) expect(f.need, `"${f.ph}" needs ${f.need}px, the box has ${f.have}px`).toBeLessThanOrEqual(f.have);
});
