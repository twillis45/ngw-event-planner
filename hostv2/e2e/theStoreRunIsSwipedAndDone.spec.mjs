// ─── THE STORE RUN: SWIPED, THEN DONE (shopping package slice 4, approved
// renders 12/4/2026) ─────────────────────────────────────────────────────────
// At the store, swipe right on a row = bought ("<item> bought · Undo"), with
// green "Bought" under the finger; it stays on the run, checked, with its Paid
// box (no keyboard: never focused, decimal pad, a Done key). Swipe left = Skip
// for a plan line (gray, owner 12/4: skipping is not a warning; out of the
// total) or Remove for her own line (red).
// Touch only: a mouse drag or a trackpad's sideways scroll never swipes. At the
// foot of the run, one lit "Done at <store> — mark the other N bought" folds
// the run to "N bought at <store> · Show" and offers the next store; with
// everything bought the list folds to "All N bought". Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'shop-run', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  // The host picked butcher (12/5/2026): grocery is the default now, and this spec's
  // "Butcher" store run exists only for a host who chose it.
  sourcing: 'butcher',
  foodAdd: [{ id: 'own-ice', name: 'Party ice', cost: 6, group: 'Drinks' }] };

const boot = async (page, [w, h], extra, shell = 'new') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, ...(extra || {}) });
  await page.goto('?elegant=1&parts=new&shell=' + shell);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const atStore = async (sheet, name) => {
  await sheet.locator('[data-store-pick] .store-line').click();
  await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: name }).first().click();
};
const rowOf = (page, sheet, nm) => sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: new RegExp('^' + nm) }) }).first();
// A finger: pointer events of type `kind`, from the row's middle, `dx` across.
const drag = async (row, dx, kind = 'touch', { release = true } = {}) => row.evaluate((el, [d, k, rel]) => {
  const r = el.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2;
  const ev = (type, cx) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: k, isPrimary: true, clientX: cx, clientY: y }));
  ev('pointerdown', x);
  for (let i = 1; i <= 8; i += 1) ev('pointermove', x + (d * i) / 8);
  if (rel) ev('pointerup', x + d);
}, [dx, kind, release]);

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('swipe right: green Bought under the finger, then bought with Undo; the Paid box opens no keyboard', async ({ page }) => {
      const sheet = await boot(page, vp);
      await atStore(sheet, 'Grocery');
      const chips = rowOf(page, sheet, 'Chips');
      await drag(chips, 120, 'touch', { release: false });
      await expect(chips.locator('.fswipe-l')).toHaveText('Bought');
      await expect(chips.locator('.fswipe-l')).toHaveClass(/\bok\b/);
      await chips.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
      await expect(page.locator('.toast')).toContainText('Chips bought');
      await expect(page.locator('.toast .toast-undo')).toHaveText('Undo');
      expect((await stored(page)).foodGot).toMatchObject({ p_chips: true });
      // It stays on the run, checked, with its Paid box: est. as the hint, and no keyboard.
      await expect(chips).toHaveClass(/\bgot\b/);
      const paid = sheet.getByLabel('What you paid for Chips', { exact: true });
      await expect(paid).toBeVisible();
      await expect(paid).toHaveAttribute('inputmode', 'decimal');
      await expect(paid).toHaveAttribute('enterkeyhint', 'done');
      expect(await paid.evaluate((el) => document.activeElement === el)).toBe(false);
      // Undo takes it back.
      // Undo takes it back: a real tap. The notice sits in the open sheet's own
      // layer (#417, "a notice raised in a sheet sits in the sheet").
      await page.locator('.toast .toast-undo').click();
      await expect.poll(async () => !!((await stored(page)).foodGot || {}).p_chips).toBe(false);
    });

    test('a mouse drag or a trackpad’s sideways scroll never swipes', async ({ page, browserName, isMobile }) => {
      // The test is about the wheel event itself, so it runs where the wheel exists: Playwright has no mouse.wheel in mobile WebKit.
      test.skip(browserName === 'webkit' && isMobile, 'mobile WebKit has no mouse.wheel (Playwright); the sideways wheel is not a swipe, checked on every other engine');
      const sheet = await boot(page, vp);
      await atStore(sheet, 'Grocery');
      const chips = rowOf(page, sheet, 'Chips');
      await drag(chips, 160, 'mouse');
      await chips.hover();
      await page.mouse.wheel(300, 0);
      await page.waitForTimeout(300);
      await expect(chips.locator('.fswipe-l')).toHaveCount(0);
      expect(((await stored(page)).foodGot || {}).p_chips).toBeFalsy();
    });

    test('swipe left: Skip (gray) keeps a plan line out of the total; Remove (red) deletes her own', async ({ page }) => {
      const sheet = await boot(page, vp);
      await atStore(sheet, 'Grocery');
      const chips = rowOf(page, sheet, 'Chips');
      await drag(chips, -120, 'touch', { release: false });
      await expect(chips.locator('.fswipe-l')).toHaveText('Skip');
      await expect(chips.locator('.fswipe-l')).toHaveClass(/\bmuted\b/);
      await chips.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
      await expect.poll(async () => ((await stored(page)).foodSkip || {}).p_chips).toBe(true);
      await atStore(sheet, 'All stores');
      const drinks = sheet.getByRole('button', { name: /^Drinks \d+ of \d+ bought/ });
      if (!(await drinks.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await drinks.click();
      const ice = rowOf(page, sheet, 'Party ice');
      await drag(ice, -120, 'touch', { release: false });
      await expect(ice.locator('.fswipe-l')).toHaveText('Remove');
      await expect(ice.locator('.fswipe-l')).toHaveClass(/\bdanger\b/);
      await ice.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
      await expect.poll(async () => ((await stored(page)).foodAdd || []).length).toBe(0);
    });

    test('Done at the store marks the rest, folds the run, and offers the next store; all bought folds the list', async ({ page }) => {
      // Her own line belongs to no store run; this plan has none, so two runs cover it all.
      const sheet = await boot(page, vp, { foodAdd: [] });
      await atStore(sheet, 'Butcher');
      const done = sheet.locator('[data-run-done]');
      await expect(done).toHaveText(/^Done at Butcher — mark the (other \d+|last one) bought$/);
      const m = (await done.innerText()).match(/other (\d+)/);
      const n = m ? Number(m[1]) : 1;
      await done.click();
      await expect(page.locator('.toast')).toContainText(`Marked ${n} bought`);
      await expect(page.locator('.toast .toast-undo')).toHaveText('Undo');
      const fold = sheet.locator('[data-run-fold]');
      await expect(fold).toContainText(new RegExp(`${n} bought at Butcher`));
      await expect(fold.getByRole('button', { name: 'Show' })).toBeVisible();
      // The next store with lines left.
      const next = sheet.locator('[data-run-next]');
      await expect(next).toContainText(/\d+ left at Grocery/);
      await next.getByRole('button', { name: 'Switch to Grocery' }).click();
      await expect(sheet.locator('[data-store-pick] .store-line')).toHaveText(/^I’m at Grocery\s*⌄$/);
      // Buying the rest folds the whole list.
      await sheet.locator('[data-run-done]').click();
      await expect(sheet.locator('[data-done-all]').first()).toContainText(/All \d+ bought/);
      await expect(sheet.getByRole('button', { name: 'Show the list' })).toBeVisible();
    });
  });
}

// THE OLD SHELL TOO (#417 is in flight): the run behaves the same under ?shell=old.
test.describe('390 ?shell=old', () => {
  test('swipe right buys with Undo, and Done at the store folds the run', async ({ page }) => {
    const sheet = await boot(page, [390, 844], { foodAdd: [] }, 'old');
    await atStore(sheet, 'Butcher');
    const wings = rowOf(page, sheet, 'Chicken wings');
    await drag(wings, 120, 'touch');
    await expect(page.locator('.toast')).toContainText('Chicken wings bought');
    await page.locator('.toast .toast-undo').click();
    await expect.poll(async () => !!((await stored(page)).foodGot || {}).p_wings).toBe(false);
    await sheet.locator('[data-run-done]').click();
    await expect(sheet.locator('[data-run-fold]')).toContainText(/bought at Butcher/);
    await expect(sheet.locator('[data-run-next]')).toContainText(/left at Grocery/);
  });
});
