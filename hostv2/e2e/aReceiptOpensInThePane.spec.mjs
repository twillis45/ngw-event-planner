// ─── THE RECEIPT OPENS IN THE DETAIL PANE ON AN iPAD (owner design R2, iPad
// landscape, 12/5/2026; UX_13) ─────────────────────────────────────────────
// At 1194x834 the shopping list has three panes (sidebar 260 · list 400 ·
// detail). "Add the receipt total" in the folded run stays selected in the
// list, and the receipt opens in the detail pane, not a sheet: "Save receipt"
// at the right of the pane's top bar with Cancel beside it, nothing pinned to
// the bottom, no grabber. Same fields and figures as the phone. Self-pinned.
// Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn, contrastOf } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'receipt-pane', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  // The host picked butcher (12/5/2026): grocery is the default now, and this spec's
  // "Butcher" store run exists only for a host who chose it.
  sourcing: 'butcher' };

const boot = async (page) => {
  await page.setViewportSize({ width: 1194, height: 834 });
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
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

for (const theme of ['dark', 'light']) {
  test(`1194 ${theme}: the receipt is the detail pane, its Save in the pane’s top bar with Cancel`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((t) => { try { localStorage.setItem('ngw-theme', t); } catch { /* private */ } }, theme);
    const sheet = await boot(page);
    await sheet.locator('[data-store-pick] .store-line').click();
    await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Butcher' }).first().click();
    await sheet.locator('[data-run-done]').click();
    const add = sheet.locator('[data-run-fold] [data-run-receipt]');
    await add.click();
    await expect(add).toHaveAttribute('aria-current', 'true');

    const pane = page.locator('[data-receipt-sheet][data-rs-pane]');
    await expect(pane).toBeVisible();
    await expect(pane.locator('[data-rs-grabber]')).toHaveCount(0);
    await expect(pane.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
    // Beside the list, not over it.
    const list = await sheet.locator('.sheet-body').boundingBox();
    const box = await pane.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(list.x + list.width - 2);
    // The bar at the top: Cancel, then Save receipt at its right; one lit.
    const bar = pane.locator('[data-rs-bar]');
    const save = bar.getByRole('button', { name: 'Save receipt', exact: true });
    const cancel = bar.getByRole('button', { name: 'Cancel', exact: true });
    await expect(save).toBeVisible(); await expect(cancel).toBeVisible();
    const sb = await save.boundingBox(); const cb = await cancel.boundingBox(); const bb = await bar.boundingBox();
    expect(sb.y - box.y).toBeLessThan(80);
    expect(sb.x).toBeGreaterThan(cb.x);
    expect(sb.x + sb.width).toBeGreaterThan(bb.x + bb.width - 40);
    for (const b of [sb, cb]) { expect(b.height).toBeGreaterThanOrEqual(44); expect(b.width).toBeGreaterThanOrEqual(44); }
    await expect(pane.locator('.cta')).toHaveCount(1);
    const total = pane.getByLabel('Total on the receipt', { exact: true });
    await expect(total).toBeFocused();
    await total.fill('41.25');
    const party = pane.locator('[data-rs-party]');
    await expect(party).toHaveText('For the party$41.25');
    const c = await contrastOf(party); expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(c.need);
    const c2 = await contrastOf(pane.getByText('Includes tax and any coupons.', { exact: true })); expect(c2.ratio).toBeGreaterThanOrEqual(c2.need);
    await save.click();
    await expect(pane).toHaveCount(0);
    await expect(page.locator('.toast')).toContainText('Receipt $41.25 saved · 1 item');
    await expect(sheet.locator('[data-run-fold]')).toContainText('1 bought · receipt $41.25');
    expect((await stored(page)).foodReceipts).toHaveLength(1);
  });
}

test('1194: Cancel closes the pane and saves nothing', async ({ page }) => {
  const sheet = await boot(page);
  await sheet.locator('[data-store-pick] .store-line').click();
  await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Butcher' }).first().click();
  await sheet.locator('[data-run-done]').click();
  await sheet.locator('[data-run-receipt]').click();
  const pane = page.locator('[data-receipt-sheet][data-rs-pane]');
  await pane.getByLabel('Total on the receipt', { exact: true }).fill('20');
  await pane.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(pane).toHaveCount(0);
  expect((await stored(page)).foodReceipts || []).toEqual([]);
});
