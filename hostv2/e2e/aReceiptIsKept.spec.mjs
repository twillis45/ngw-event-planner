// ─── A RECEIPT IS KEPT (owner designs R1–R4 and R6, 12/5/2026; solo host) ────
// R1: after "Done at <store>", the folded run offers a quiet (not lit) "Add the
// receipt total". R2: it opens a sheet with a grabber and Done: the total
// (decimal pad, Done key, focused), "Includes tax and any coupons.", a switch
// "Some of this wasn’t for the party" with its amount, "For the party $X", the
// typed lines kept, the rest shared live across this run's lines, one lit "Save
// receipt". R3: the toast "Receipt $X saved · N items · Undo", N counting every
// line the receipt covers, the same N as its card's "Covered N items" (owner
// 12/5/2026: a line she typed herself counts in both), and the
// fold "N bought · receipt $X · Show"; rows read "from your receipt". R4: Your
// money lists one card per receipt with Edit and Delete, each with Undo. R6: a
// total below what she typed is refused, and Save stays off. The list's own
// receipt box writes the same record. Runs at the project's viewport (the
// iPad pane is aReceiptOpensInThePane). Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn, contrastOf, layoutSettled } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'receipt-kept', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  // The host picked butcher (12/5/2026): grocery is the default now, and this spec's
  // "Butcher" store run exists only for a host who chose it.
  sourcing: 'butcher' };

const boot = async (page, extra) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, ...(extra || {}) });
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food), { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const atStore = async (sheet, name) => {
  await sheet.locator('[data-store-pick] .store-line').click();
  await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: name }).first().click();
};
const doneAt = async (page, sheet, store) => {
  await atStore(sheet, store);
  await sheet.locator('[data-run-done]').click();
  await expect(sheet.locator('[data-run-fold]')).toBeVisible();
};
// Measured once the sheet holds still: mid-rise, a 44px box read 43.99999 (CI, 12/5/2026).
const tap44 = async (loc) => { await layoutSettled(loc.page()); const b = await loc.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.width).toBeGreaterThanOrEqual(44); };
const reads = async (loc) => { const c = await contrastOf(loc); expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(c.need); };
const cents = (n) => Math.round(n * 100);
const runCents = (ev, ids) => ids.reduce((t, id) => t + cents((ev.foodLocked || {})[id] || 0), 0);
const items = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
// Budget's spent sheet, where the receipt cards are.
const openMoney = async (page) => {
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  }
  await openSectionByName(page, PART_NAME.budget, { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await kit.locator('[data-step="spent"]').click();
  return page.locator('.sheet[role="dialog"]').last();
};

test('R1–R3: Done at the store offers the receipt; the sheet shares it across this run; the fold and rows say so', async ({ page }) => {
  const sheet = await boot(page);
  await doneAt(page, sheet, 'Butcher');
  // R1: quiet, in the fold, not lit; the fold holds no lit button.
  const add = sheet.locator('[data-run-fold] [data-run-receipt]');
  await expect(add).toHaveText('Add the receipt total');
  await expect(add).not.toHaveClass(/\bcta\b/);
  await expect(sheet.locator('[data-run-fold] .cta')).toHaveCount(0);
  await tap44(add); await reads(add);
  const before = await stored(page);
  const runIds = Object.keys(before.foodGot || {}).filter((k) => before.foodGot[k]);
  expect(runIds.length).toBeGreaterThan(0);
  await add.click();

  // R2: the sheet, its grabber and Done; the total takes focus with the number pad.
  const rs = page.locator('[data-receipt-sheet][role="dialog"]');
  await expect(rs).toBeVisible();
  await expect(rs).toHaveAttribute('aria-label', 'Butcher receipt');
  await expect(rs.locator('[data-rs-grabber]')).toBeAttached();
  const done = rs.getByRole('button', { name: 'Done', exact: true });
  await expect(done).toBeVisible(); await tap44(done);
  const total = rs.getByLabel('Total on the receipt', { exact: true });
  await expect(total).toBeFocused();
  await expect(total).toHaveAttribute('inputmode', 'decimal');
  await expect(total).toHaveAttribute('enterkeyhint', 'done');
  await expect(rs.getByText('Includes tax and any coupons.', { exact: true })).toBeVisible();
  await reads(rs.getByText('Includes tax and any coupons.', { exact: true }));
  const save = rs.getByRole('button', { name: 'Save receipt', exact: true });
  await expect(save).toBeDisabled();
  await expect(rs.locator('.cta')).toHaveCount(1);
  await tap44(save);

  await total.fill('60');
  const sw = rs.getByRole('switch', { name: 'Some of this wasn’t for the party' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await tap44(sw);
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await rs.getByLabel('Not for the party', { exact: true }).fill('12.40');
  await expect(rs.locator('[data-rs-party]')).toHaveText('For the party$47.60');
  await reads(rs.locator('[data-rs-party]'));
  // Shared live across this run's lines, to the cent.
  const shares = rs.locator('[data-rs-share]');
  await expect(shares).toHaveCount(runIds.length);
  const live = await shares.locator('.rs-amt').allInnerTexts();
  expect(live.reduce((t, s) => t + cents(Number(s.replace(/[$,]/g, ''))), 0)).toBe(4760);
  await expect(save).toBeEnabled();
  await save.click();

  // R3: the toast, the record, the fold, and the rows.
  const n = runIds.length;
  await expect(page.locator('.toast')).toContainText(`Receipt $47.60 saved · ${items(n)}`);
  await expect(page.locator('.toast .toast-undo')).toHaveText('Undo');
  await expect(rs).toHaveCount(0);
  const ev = await stored(page);
  expect(ev.foodReceipts).toHaveLength(1);
  expect(ev.foodReceipts[0]).toMatchObject({ store: 'Butcher', total: 60, notForParty: 12.4 });
  expect(ev.foodReceipts[0].lineIds.sort()).toEqual([...runIds].sort());
  expect(runCents(ev, runIds)).toBe(4760);
  const fold = sheet.locator('[data-run-fold]');
  await expect(fold).toContainText(`${n} bought · receipt $47.60`);
  await expect(fold.locator('[data-run-receipt]')).toHaveCount(0);
  await fold.getByRole('button', { name: 'Show' }).click();
  await expect(sheet.locator('.frow.food-row.got .f-price').first()).toContainText('from your receipt');
  // Undo takes the whole save back: the record and the shares.
  await page.locator('.toast .toast-undo').click();
  await expect.poll(async () => ((await stored(page)).foodReceipts || []).length).toBe(0);
  expect(runCents(await stored(page), runIds)).toBe(0);
});

test('R2: Done keeps what she typed as a draft; reopening brings it back', async ({ page }) => {
  const sheet = await boot(page);
  await doneAt(page, sheet, 'Butcher');
  await sheet.locator('[data-run-receipt]').click();
  const rs = page.locator('[data-receipt-sheet]');
  await rs.getByLabel('Total on the receipt', { exact: true }).fill('33.10');
  await rs.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(rs).toHaveCount(0);
  expect((await stored(page)).foodReceipts || []).toEqual([]);
  await sheet.locator('[data-run-receipt]').click();
  await expect(page.locator('[data-receipt-sheet]').getByLabel('Total on the receipt', { exact: true })).toHaveValue('33.10');
});

test('R6: a total below what she typed is refused in plain words, and Save stays off until it changes', async ({ page }) => {
  const sheet = await boot(page);
  await atStore(sheet, 'Grocery');
  await sheet.getByRole('button', { name: 'Mark Chips bought', exact: true }).click();
  const chips = sheet.getByLabel('What you paid for Chips', { exact: true });
  await chips.fill('9'); await chips.press('Enter');
  await expect.poll(async () => Object.values((await stored(page)).foodLocked || {})).toContain(9);
  await sheet.locator('[data-run-done]').click();
  await sheet.locator('[data-run-fold] [data-run-receipt]').click();
  const rs = page.locator('[data-receipt-sheet]');
  // Chips is kept as she typed it.
  await expect(rs.locator('[data-rs-kept]')).toContainText('Chips');
  await expect(rs.locator('[data-rs-kept]')).toContainText('$9');
  const total = rs.getByLabel('Total on the receipt', { exact: true });
  await total.fill('5'); await total.press('Enter');
  await expect(rs.locator('[data-rs-refused]')).toHaveText('$5 is less than the $9 you already entered for items on this list. Check the receipt total.');
  await reads(rs.locator('[data-rs-refused]'));
  const save = rs.getByRole('button', { name: 'Save receipt', exact: true });
  await expect(save).toBeDisabled();
  await total.fill('60');
  await expect(rs.locator('[data-rs-refused]')).toHaveCount(0);
  await save.click();
  const ev = await stored(page);
  const rec = ev.foodReceipts[0];
  expect(rec.store).toBe('Grocery');
  expect(runCents(ev, rec.lineIds)).toBe(6000);
  expect(Object.entries(ev.foodPaidFrom || {}).filter(([, v]) => v === 'receipt').length).toBe(rec.lineIds.length - 1);
  // The toast and the card count the same lines: every line the receipt
  // covers, Chips (typed by her, not shared) included.
  const n = rec.lineIds.length;
  await expect(page.locator('.toast')).toContainText(`Receipt $60 saved · ${items(n)}`);
  const card = (await openMoney(page)).locator('[data-receipt-card]');
  await expect(card).toContainText(`Covered ${items(n)}`);
});

test('R4: Budget lists the receipt; Edit re-shares it, Delete puts the lines back, each with Undo', async ({ page }) => {
  const sheet = await boot(page);
  await doneAt(page, sheet, 'Butcher');
  await sheet.locator('[data-run-receipt]').click();
  let rs = page.locator('[data-receipt-sheet]');
  await rs.getByLabel('Total on the receipt', { exact: true }).fill('40');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  await expect(rs).toHaveCount(0);
  const rec0 = (await stored(page)).foodReceipts[0];
  const n = rec0.lineIds.length;
  const money = await openMoney(page);
  const card = money.locator('[data-receipt-card]');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Butcher');
  await expect(card).toContainText('$40');
  await expect(card).toContainText(`Covered ${items(n)}`);
  await reads(card.locator('.rc-sub').first());
  const edit = card.getByRole('button', { name: 'Edit the Butcher receipt' });
  const del = card.getByRole('button', { name: 'Delete the Butcher receipt' });
  await tap44(edit); await tap44(del);

  // Edit reopens the sheet with her figures and re-shares across the same lines.
  await edit.click();
  rs = page.locator('[data-receipt-sheet]');
  const total = rs.getByLabel('Total on the receipt', { exact: true });
  await expect(total).toHaveValue('40');
  await total.fill('52.50');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  await expect(page.locator('.toast')).toContainText(`Receipt $52.50 saved · ${items(n)}`);
  let ev = await stored(page);
  expect(ev.foodReceipts).toHaveLength(1);
  expect(ev.foodReceipts[0]).toMatchObject({ id: rec0.id, at: rec0.at, total: 52.5 });
  expect(ev.foodReceipts[0].lineIds.sort()).toEqual([...rec0.lineIds].sort());
  expect(runCents(ev, rec0.lineIds)).toBe(5250);
  await expect(card).toContainText('$52.50');

  // Delete: the record goes and the lines read their estimates again.
  await del.click();
  await expect(page.locator('.toast')).toContainText(`Receipt deleted · ${n} ${n === 1 ? 'item' : 'items'} back to their estimates`);
  ev = await stored(page);
  expect(ev.foodReceipts || []).toEqual([]);
  expect(rec0.lineIds.every((id) => !(ev.foodReal || {})[id])).toBe(true);
  await expect(money.locator('[data-receipt-card]')).toHaveCount(0);
  // Undo brings it back.
  await page.locator('.toast .toast-undo').click();
  await expect.poll(async () => ((await stored(page)).foodReceipts || []).length).toBe(1);
  await expect(money.locator('[data-receipt-card]')).toHaveCount(1);
});

test('one write path: the list’s own receipt box saves the same record', async ({ page }) => {
  const sheet = await boot(page);
  const food = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
  if (await food.count() && !(await food.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await food.click();
  await sheet.getByRole('button', { name: 'Mark Chips bought', exact: true }).click();
  await sheet.getByRole('button', { name: 'Mark Chicken wings bought', exact: true }).click();
  const box = sheet.getByLabel('Receipt total', { exact: true });
  await box.fill('30');
  await sheet.locator('[data-receipt-total] button').click();
  await expect.poll(async () => ((await stored(page)).foodReceipts || []).length).toBe(1);
  const ev = await stored(page);
  expect(ev.foodReceipts[0]).toMatchObject({ store: null, total: 30, notForParty: 0 });
  expect(runCents(ev, ev.foodReceipts[0].lineIds)).toBe(3000);
});
