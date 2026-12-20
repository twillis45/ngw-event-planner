// The "Price you found, per lb" box on a pound line (neu, ?neu=1). Asked 12/12/2026: does it work on a pound line?
// The host types what ONE pound costs; the line counts that price x the pounds on the list, in whole dollars.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'price-found', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
};

test('a price typed per pound counts price x pounds, in whole dollars', async ({ page }) => {
  await boot(page);
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
  await sheet.getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  const qtyText = (await item.locator('[data-qty-edit]').innerText()).trim();           // e.g. "18 lbs"
  const m = qtyText.match(/^([\d.]+)\s*(\S+)/);
  expect(m, 'the line shows an amount and a unit: ' + qtyText).toBeTruthy();
  const qty = Number(m[1]); const unit = m[2];
  expect(unit, 'wings are sold by the pound').toMatch(/^lbs?$/);
  const form = item.locator('[data-store-found]');
  await form.scrollIntoViewIfNeeded();
  await expect(form.locator('label')).toContainText('per lb');
  if (qty > 1) await expect(form.locator('label')).toContainText('× ' + qty);
  await form.locator('input[name="found"]').fill('$4.50');
  await form.getByRole('button', { name: 'Use it' }).click();
  const expected = Math.round(4.5 * qty);
  const saved = () => page.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1); return Object.values(e.foodLocked || {}); });
  await expect.poll(saved).toContain(expected);
  // The toast and the screen-reader live region (#neu-ax-live, 1a6d40a81, 12/12/2026) both carry the
  // sentence, so the sentence alone matches twice (and on the desktop the part page prints it too, not as a toast). The line the host sees is the one that is not the live region.
  await expect(page.getByText('counted at $' + expected).and(page.locator(':not(.neu-ax-live)'))).toBeVisible();
});

test('a price that is not a number changes nothing', async ({ page }) => {
  await boot(page);
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const form = page.locator('[data-shop-item-sheet] [data-store-found]');
  await form.scrollIntoViewIfNeeded();
  await form.locator('input[name="found"]').fill('abc');
  await form.getByRole('button', { name: 'Use it' }).click();
  const n = await page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {}).foodLocked || {}).length);
  expect(n).toBe(0);
});

// ── Owner bug 12/12/2026: "price you found per pound, use it, hit enter and it disappears" ──
const openWings = async (page) => {
  await boot(page);
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').getByRole('button', { name: /^Open Chicken wings/ }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  const qty = Number(((await item.locator('[data-qty-edit]').innerText()).trim().match(/^([\d.]+)/) || [])[1]);
  const form = item.locator('[data-store-found]');
  await form.scrollIntoViewIfNeeded();
  return { item, form, qty };
};
for (const how of ['the Use it key', 'Enter']) {
  test(`after ${how}: the field keeps what was typed, and the sheet says what is counted, in words, persistently`, async ({ page }) => {
    const { item, form, qty } = await openWings(page);
    const input = form.locator('input[name="found"]');
    await input.fill('$4.50');
    if (how === 'Enter') await input.press('Enter'); else await form.getByRole('button', { name: 'Use it' }).click();
    const total = Math.round(4.5 * qty);
    await expect(input).toHaveValue('$4.50');
    await expect(item.locator('[data-found-readout]')).toContainText(`$4.50 a lb × ${qty} lb = $${total}`);
    // persistent: still there well after a toast would have gone
    await page.waitForTimeout(5000);
    await expect(item.locator('[data-found-readout]')).toBeVisible();
    // the one price line says the price, the amount and the total
    await expect(item.locator('[data-ni-price]')).toHaveAttribute('data-ni-price-src', 'found');
    // Back to the estimate returns, and the readout and the typed price go
    await item.getByRole('button', { name: 'Back to the estimate' }).click();
    await expect(item.locator('[data-found-readout]')).toHaveCount(0);
    await expect(item.locator('[data-ni-price]')).toHaveAttribute('data-ni-price-src', 'estimate');
    await expect(input).toHaveValue('');
    const locked = await page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {}).foodLocked || {}).length);
    expect(locked).toBe(0);
  });
}
test('a price that is not a number changes nothing, keeps what was typed, and says why in words', async ({ page }) => {
  const { form } = await openWings(page);
  const input = form.locator('input[name="found"]');
  await input.fill('abc');
  await input.press('Enter');
  await expect(form.locator('[data-found-error]')).toHaveText('Type a price as a number, like 4.50 for one lb.');
  await expect(input).toHaveValue('abc');
  await expect(page.locator('[data-shop-item-sheet] [data-found-readout]')).toHaveCount(0);
  const n = await page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {}).foodLocked || {}).length);
  expect(n).toBe(0);
  await input.fill('4');
  await expect(form.locator('[data-found-error]')).toHaveCount(0);
});
for (const theme of ['dark', 'light']) {
  test(`no key's text overflows its box in the cost keys row, ${theme} theme`, async ({ page }, info) => {
    if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => { try { localStorage.setItem('ngw-theme', '' + (window.__t || '')); } catch (e) { /* none */ } });
    const { item, form } = await openWings(page);
    await page.evaluate((t) => { localStorage.setItem('ngw-theme', t); }, theme);
    await page.goto(page.url().replace(/&theme=\w+/, '') + '&theme=' + theme);
    await settled(page);
    await openSectionByName(page, /The spread|Food/, { settle: 700 });
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').getByRole('button', { name: /^Open Chicken wings/ }).first().click();
    const f = page.locator('[data-shop-item-sheet] [data-store-found]');
    await f.scrollIntoViewIfNeeded();
    await f.locator('input[name="found"]').fill('4.5');
    await f.locator('input[name="found"]').press('Enter');
    const it2 = page.locator('[data-shop-item-sheet]');
    const r = await it2.locator('[data-cost-ends]').evaluate((row) => [...row.querySelectorAll('button')].map((b) => {
      const box = b.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(b); const t = rg.getBoundingClientRect();
      return { label: b.textContent, overflowX: Math.max(0, Math.round(box.left - t.left), Math.round(t.right - box.right)), scroll: b.scrollWidth - b.clientWidth, h: Math.round(box.height), rowRight: Math.round(row.getBoundingClientRect().right - box.right) };
    }));
    console.log('MEASURE-KEYS ' + info.project.name + ' ' + theme + ' ' + JSON.stringify(r));
    for (const k of r) { expect(k.overflowX, k.label).toBe(0); expect(k.scroll, k.label).toBeLessThanOrEqual(0); expect(k.rowRight, k.label).toBeGreaterThanOrEqual(0); }
    expect(r.some((k) => /Back to the estimate/.test(k.label))).toBe(true);
  });
}

// ── Checker 2: "after Use it, changing the amount leaves the readout at ×20 while the lock stays $63" ──
// The line counts the price found x the amount on the list. Change the amount and the count follows it,
// so the readout (price x amount = what is counted) is never a sum that does not add up.
const savedLock = (page) => page.evaluate(() => Object.values((JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {}).foodLocked || {})[0]);
const changeAmount = async (item, to) => {
  await item.locator('[data-qty-edit]').click();
  const box = item.locator('.ni-qty-edit input');
  await box.fill(String(to));
  await box.press('Enter');
};
test('changing the amount after Use it: the count follows the amount and the readout adds up', async ({ page }) => {
  const { item, form, qty } = await openWings(page);
  const input = form.locator('input[name="found"]');
  await input.fill('$4.50');
  await input.press('Enter');
  await expect.poll(() => savedLock(page)).toBe(Math.round(4.5 * qty));
  const to = qty + 6;
  await changeAmount(item, to);
  const total = Math.round(4.5 * to);
  await expect.poll(() => savedLock(page), 'the count follows the amount').toBe(total);
  await form.scrollIntoViewIfNeeded();
  await expect(item.locator('[data-found-readout]')).toContainText(`$4.50 a lb × ${to} lb = $${total}`);
  await expect(item.locator('[data-ni-price]')).toHaveAttribute('data-ni-price-src', 'found');
  // the amount back to the plan's own: the count follows again
  await item.getByRole('button', { name: new RegExp('^Back to ' + qty + '$') }).click();
  await expect.poll(() => savedLock(page)).toBe(Math.round(4.5 * qty));
  await expect(item.locator('[data-found-readout]')).toContainText(`$4.50 a lb × ${qty} lb = $${Math.round(4.5 * qty)}`);
});
test('what you paid is not re-priced when the amount changes', async ({ page }) => {
  const { item, qty } = await openWings(page);
  const paid = item.getByLabel(/^What you paid for Chicken wings/);
  await paid.scrollIntoViewIfNeeded();
  await paid.fill('50');
  await paid.press('Enter');
  await expect.poll(() => savedLock(page)).toBe(50);
  await changeAmount(item, qty + 6);
  await page.waitForTimeout(400);
  expect(await savedLock(page), 'a price she paid is a fact, not a per-pound rate').toBe(50);
});

// Checker 2: the cost keys were 33px and the store chips 32px at tablet and desktop. Every key on the price sheet is a 44px target.
test('the cost keys and the store chips are 44px targets', async ({ page }) => {
  const { item, form } = await openWings(page);
  await form.locator('input[name="found"]').fill('4.5');
  await form.locator('input[name="found"]').press('Enter');
  const hs = await item.evaluate((el) => [...el.querySelectorAll('[data-cost-ends] > .mini, .ni-found-stores a')].map((b) => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height) })));
  expect(hs.length).toBeGreaterThanOrEqual(4);
  for (const k of hs) expect(k.h, k.t).toBeGreaterThanOrEqual(44);
});
