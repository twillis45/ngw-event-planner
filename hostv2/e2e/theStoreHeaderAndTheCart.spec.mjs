// ─── THE STORE HEADER AND THE CART, BEHIND ?neu=1 (SH1, owner mockups 12/10/2026) ─
// With one store picked, the list says which store and how far along the run is
// ("Grocery 1 of 4"). The pinned bar keeps its approved "paid / still estimated"
// copy and nothing else (owner 12/10). The header is the depth look only: without
// ?neu=1 the list has none, and its pinned bar is unchanged. Own viewport,
// 390x844. Demo data; nothing sent.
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
  return page.locator('.sheet[role="dialog"]').last();
};
// Picks the store with the most lines (not "All stores"), and returns its name.
const atBiggestStore = async (sheet) => {
  // ?neu=1: the store choice is a tray (the rework, 12/10/2026); count each store's run by its heading.
  const tray = sheet.locator('[data-store-pick][role="radiogroup"]');
  if (await tray.count()) {
    const segs = tray.getByRole('radio');
    const k = await segs.count();
    let top = { i: -1, n: -1, name: '' };
    for (let i = 1; i < k; i += 1) {
      await segs.nth(i).click();
      const m = Number(((await sheet.locator('[data-store-head] .nsh-count').innerText()).match(/of (\d+)$/) || [])[1] || 0);
      if (m > top.n) top = { i, n: m, name: (await segs.nth(i).innerText()).trim() };
    }
    await segs.nth(top.i).click();
    return top;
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
  await expect(sheet.locator('[data-store-head]')).toHaveCount(0); // all stores: no header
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

// ─── THE OPENED ITEM (SH3, SH9, SH10), ?neu=1 ────────────────────────────────
// The default plan prices at the grocery. Chicken wings are a protein line with
// per-store data, so "Buy it at" shows a range per store from the engine and the
// price opens to where it came from; Chips have no per-store data, so no ranges.
const GROCERY_PLAN = { ...PLAN, id: 'item-neu', sourcing: undefined };
const openRow = async (sheet, name) => {
  const g = sheet.locator('.fgroup', { has: sheet.page().locator('.fg-label', { hasText: /^Food/ }) }).first();
  if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
  await sheet.getByRole('button', { name: new RegExp('^Open ' + name) }).first().click();
  // ?neu=1: the opened item is a sheet over the list (SH3), not inline.
  const neuSheet = sheet.page().locator('[data-item-sheet]');
  if (await neuSheet.count()) return neuSheet;
  return sheet.locator('[data-food-open]').first();
};
test('?neu=1: a protein line shows each store\'s range, every line can open where its price came from, a swap says why', async ({ page }) => {
  const sheet = await boot(page, '&neu=1', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  const ranges = open.locator('[data-channel-ranges] .nis-seg-r');
  expect(await ranges.count()).toBeGreaterThanOrEqual(2);
  for (const t of await ranges.allInnerTexts()) expect(t).toMatch(/\$\d[\d,]*.\$\d[\d,]*/);
  // ONE "Where this number came from": the amount's working and the price's sources together.
  const from = open.locator('[data-where-from]');
  await expect(open.getByText('Where this number came from')).toHaveCount(1);
  await from.locator('summary').click();
  await expect(from).toContainText(/Checked [A-Z][a-z]+ \d{4}/);
  await expect(from.locator('li').first()).toBeVisible();
  await open.locator('[data-swaps] summary').click();
  await expect(open.locator('[data-swap-reasons] li').first()).toContainText(/Counts at/);
  await open.getByRole('button', { name: 'Done' }).click();
  const chips = await openRow(sheet, 'Chips');
  await expect(chips.locator('[data-channel-ranges] .nis-seg-r')).toHaveCount(0);   // a tray of stores, no ranges: the engine has none
  await expect(chips.locator('[data-where-from]')).toHaveCount(1);
});
test('without ?neu=1 the opened item has none of these', async ({ page }) => {
  const sheet = await boot(page, '', GROCERY_PLAN);
  const open = await openRow(sheet, 'Chicken wings');
  await expect(open.locator('[data-channel-ranges], [data-price-from], [data-swap-reasons]')).toHaveCount(0);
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
  const btns = ends.locator('.nis-end');
  expect(await btns.count()).toBeGreaterThanOrEqual(2);
  const tray = await ends.boundingBox();
  const boxes = [];
  for (let i = 0; i < 2; i += 1) boxes.push(await btns.nth(i).boundingBox());
  expect(Math.abs(boxes[0].width - boxes[1].width), 'the two ends are the same width').toBeLessThanOrEqual(2);
  expect(boxes[0].width + boxes[1].width, 'together they fill the tray').toBeGreaterThanOrEqual(tray.width * 0.9);
  await open.getByRole('button', { name: 'Done' }).click();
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
