// ─── WHAT YOU PAID HAS ONE ENTRY (owner, 12/2/2026: "Go with recommendations")
// The renders the owner approved (claude.ai/artifact/LVa4C1NmAwkr2cSFWNjLSK):
// a group header says what it has bought and whether that is an estimate; one
// receipt total for a store run is shared across what was bought; and Your
// money's What's spent and Log a payment open one "Add what you paid" entry
// that lists the bought lines, with "Something else" for anything off the
// list. 390 and 1194, ?parts=new&shell=new. Made-up plans only.
// Words approved by the owner 12/26/2026 ("Use Opus wording").
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'paid-entry', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600,
  foodChoices: { food_style: 'Cook/grill yourself' } };

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
};
const openList = async (page) => {
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  const b = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
  if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
  return sheet;
};
const mark = (sheet, nm) => sheet.getByRole('button', { name: 'Mark ' + nm + ' bought', exact: true }).click();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const leave = async (page) => {
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  }
};

for (const vp of [[1194, 834], [390, 844]]) {
  test.describe(`${vp[0]}`, () => {
    test('a group header says what was paid, what is still estimated and what has no price', async ({ page }) => {
      await boot(page, vp);
      const sheet = await openList(page);
      const food = sheet.locator('.fgroup').filter({ has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
      await expect(food.locator('.fg-sub')).toHaveText(/^0 of 4 bought · \$\d+–\$\d+ est\.$/);
      await mark(sheet, 'Chips');
      await expect(food.locator('.fg-sub')).toHaveText(/^1 of 4 bought · about \$\d+ still estimated · 1 price to add$/);
      const paid = sheet.getByLabel('What you paid for Chips', { exact: true });
      await paid.fill('9'); await paid.press('Enter');
      await expect(food.locator('.fg-sub')).toHaveText(/^1 of 4 bought · \$9 paid · about \$\d+ still estimated$/);
      await mark(sheet, 'Salad');
      await expect(food.locator('.fg-sub')).toHaveText(/^2 of 4 bought · \$9 paid · about \$\d+ still estimated · 1 price to add$/);
      // Finished, it folds and the fold carries the money.
      await mark(sheet, 'Pizza or grill proteins'); await mark(sheet, 'Veggie tray');
      await expect(sheet.locator('[data-done-fold]', { hasText: /Food · all 4 bought · \$9 paid · about \$\d+ still estimated · 3 prices to add/ })).toBeVisible();
    });

    test('one receipt total is shared across what was bought, to the cent', async ({ page }) => {
      await boot(page, vp);
      const sheet = await openList(page);
      // One line at an estimate: nothing to share yet.
      await mark(sheet, 'Chips');
      await expect(sheet.getByLabel('Receipt total', { exact: true })).toHaveCount(0);
      await mark(sheet, 'Salad'); await mark(sheet, 'Veggie tray');
      const box = sheet.getByLabel('Receipt total', { exact: true });
      await expect(box).toBeVisible();
      await expect(sheet.getByRole('button', { name: 'Split across 3 items' })).toBeVisible();
      await box.fill('50');
      await sheet.getByRole('button', { name: 'Split across 3 items' }).click();
      await expect.poll(async () => {
        const ev = await stored(page);
        const ids = Object.keys(ev.foodGot || {}).filter((k) => ev.foodGot[k]);
        return [ids.every((id) => (ev.foodReal || {})[id] === true), Math.round(ids.reduce((t, id) => t + ev.foodLocked[id], 0) * 100)];
      }).toEqual([true, 5000]);
      await expect(page.locator('.ftotal-r')).toHaveText(/^\$50 paid · about \$[\d,]+ still estimated$/);
      // An allocation is not a price she typed: each row says it came from the receipt.
      const chipsRow = sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: 'Chips' }) }).first();
      await expect(chipsRow.locator('.f-price')).toContainText('from your receipt');
      // Typing her own figure on one makes it hers.
      const own = sheet.getByLabel('What you paid for Chips', { exact: true });
      await own.fill('12'); await own.press('Enter');
      await expect(chipsRow.locator('.f-price')).toContainText('you paid');
      await expect(chipsRow.locator('.f-price')).not.toContainText('from your receipt');
      // Every line is paid now, so the box has nothing left to share.
      await expect(sheet.getByLabel('Receipt total', { exact: true })).toHaveCount(0);
    });

    // A full receipt counts a typed line once (shopping package, 12/4/2026).
    test('a receipt total takes what she already typed off first, and refuses a total below it', async ({ page }) => {
      await boot(page, vp);
      const sheet = await openList(page);
      await mark(sheet, 'Chips');
      const chips = sheet.getByLabel('What you paid for Chips', { exact: true });
      await chips.fill('9'); await chips.press('Enter');
      await mark(sheet, 'Salad'); await mark(sheet, 'Veggie tray');
      const rt = sheet.locator('[data-receipt-total]');
      await expect(rt).toContainText('The $9 you already entered comes off first');
      const box = sheet.getByLabel('Receipt total', { exact: true });
      await box.fill('5');
      await sheet.getByRole('button', { name: 'Split across 2 items' }).click();
      await expect(rt.locator('[data-receipt-refused]')).toHaveText('$5 is less than the $9 you already entered for items on this list. Check the receipt total.');
      await box.fill('50');
      await expect(rt.locator('[data-receipt-refused]')).toHaveCount(0);
      await sheet.getByRole('button', { name: 'Split across 2 items' }).click();
      await expect.poll(async () => {
        const ev = await stored(page);
        const ids = Object.keys(ev.foodGot || {}).filter((k) => ev.foodGot[k]);
        return Math.round(ids.reduce((t, id) => t + ev.foodLocked[id], 0) * 100);
      }).toBe(5000);
      await expect(page.locator('.ftotal-r')).toHaveText(/^\$50 paid · about \$[\d,]+ still estimated$/);
    });

    test('What’s spent and Log a payment open one “Add what you paid” entry', async ({ page }) => {
      await boot(page, vp);
      const sheet = await openList(page);
      await mark(sheet, 'Chips'); await mark(sheet, 'Salad');
      await leave(page);
      await openSectionByName(page, 'Your money', { settle: 700 });
      const kit = page.locator('[data-parts-kit="money"]');
      await expect(kit).toBeVisible();
      const fold = kit.locator('[data-path-fold] button');
      if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
      await kit.locator('[data-step="spent"]').click();
      const entry = page.locator('.sheet[role="dialog"]').last().locator('[data-paid-entry]');
      await expect(entry).toBeVisible();
      await expect(entry.getByRole('heading', { name: 'Add what you paid' })).toBeVisible();
      // The bought lines, each with its own box.
      const chips = entry.getByLabel('What you paid for Chips', { exact: true });
      await expect(chips).toBeVisible();
      await expect(entry.getByLabel('What you paid for Salad', { exact: true })).toBeVisible();
      // Split the receipt first, so the entry shows where each figure came from.
      await entry.getByLabel('Receipt total', { exact: true }).fill('20');
      await entry.getByRole('button', { name: 'Split across 2 items' }).click();
      await expect(entry.locator('.pe-row', { hasText: 'Salad' })).toContainText('from your receipt');
      await chips.fill('8'); await chips.press('Enter');
      await expect(entry.locator('.pe-row', { hasText: 'Chips' })).toContainText('you paid');
      await expect.poll(async () => { const ev = await stored(page); return ev.foodReal && Object.values(ev.foodLocked || {}).includes(8); }).toBe(true);
      // Anything off the list is in the same entry.
      await expect(entry.getByRole('heading', { name: 'Something else' })).toBeVisible();
      await expect(entry.getByLabel('Payment amount')).toBeVisible();
    });
  });
}
