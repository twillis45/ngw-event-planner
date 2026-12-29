// ─── ON A DESKTOP, A PANEL HOLDS ITS OWN PARTS (desktop walk, batch 2, 12/29/2026) ───
// Six faults, one rule: beside the sidebar, what belongs to a panel is drawn inside it, on the sidebar's lines. Measured on the boot sample
// (made-up people, nothing sent) at 1280x720, 1440x900, 1920x1080 and 3440x1440, dark. SELF-PINNED (playwright.config.mjs).
import { test, expect, settled, openSectionByName, toFoodSheet, sheetSettled } from './fixtures.mjs';

const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [3440, 1440]];

const boot = async (page, [width, height]) => {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-29T10:00:00'));
  await page.goto('?neu=1&theme=dark'); await settled(page);
  await page.getByRole('button', { name: 'Explore a sample first' }).click();
  await page.waitForTimeout(2500); await settled(page);   // the sample is built, then its calm entry
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(1500);
  await expect(page.locator('.stagewrap[data-shell="side"][data-rail="1"]'), 'premise: the sidebar stage').toHaveCount(1);
};
const open = async (page, name) => { await openSectionByName(page, name); await page.waitForTimeout(1500); };
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }; });
// how far `inner` stands inside `outer`, the smallest of the four sides (negative = outside)
const room = (outer, inner) => Math.min(inner.left - outer.left, inner.top - outer.top, outer.right - inner.right, outer.bottom - inner.bottom);
const token = (page, name) => page.locator('.stagewrap').evaluate((e, n) => parseFloat(getComputedStyle(e).getPropertyValue(n)), name);

test.describe.configure({ timeout: 120_000 });

for (const size of SIZES) {
  const at = size.join('x');

  test(`the shopping total is inside the list's panel, ${at}`, async ({ page }) => {
    await boot(page, size); await open(page, /Food & supplies/); await toFoodSheet(page); await sheetSettled(page);
    const m = await page.locator('[data-shop-bar]').evaluate((bar) => {
      const foot = bar.closest('.ftotal'); const sheet = foot.parentElement; const body = sheet.querySelector(':scope > .sheet-body');
      // the raised box behind the list: the body's own, or the sheet's plate drawn under body and foot
      let plate = body.getBoundingClientRect();
      if (getComputedStyle(body).boxShadow === 'none') {
        const c = getComputedStyle(sheet, '::before'); const s = sheet.getBoundingClientRect();
        plate = { left: s.left + parseFloat(c.left), top: s.top + parseFloat(c.top), right: s.right - parseFloat(c.right), bottom: s.bottom - parseFloat(c.bottom) };
      }
      const r = (x) => ({ left: x.left, top: x.top, right: x.right, bottom: x.bottom });
      return { plate: r(plate), foot: r(foot.getBoundingClientRect()), stage: sheet.closest('.stagewrap').getBoundingClientRect().height, window: innerHeight };
    });
    expect(m.stage, 'the stage is the window: nothing shows under it').toBeCloseTo(m.window, 0);
    expect(room(m.plate, m.foot), 'the total is inside the panel').toBeGreaterThanOrEqual(0);
    expect(m.foot.left - m.plate.left, 'the total spans the panel, the same room on both sides').toBeCloseTo(m.plate.right - m.foot.right, 0);
  });

  test(`the budget editor keeps Done and its title, and Plan with closes it, ${at}`, async ({ page }) => {
    await boot(page, size); await open(page, 'Your money');
    await page.getByRole('button', { name: /^Your budget/ }).last().click();
    const fold = page.locator('[data-budget-fold]'); await fold.click();
    const dial = page.locator('[data-neu-budget-dial]'); await expect(dial).toBeVisible();
    await page.waitForTimeout(800);
    const plate = await box(page.locator('.sheet > .sheet-body'));
    const done = page.locator('.sheet-body .panel').filter({ has: dial }).getByRole('button', { name: 'Done', exact: true });
    expect(room(plate, await box(done)), 'Done is whole inside the panel').toBeGreaterThanOrEqual(0);
    expect(room(plate, await box(dial.locator('.neu-bd-h'))), 'the title is whole inside the panel').toBeGreaterThanOrEqual(0);
    expect(await page.locator('.sheet-body > .panel').filter({ has: dial }).evaluate((e) => getComputedStyle(e).backgroundColor), 'no panel paints over the plate’s edge').toBe('rgba(0, 0, 0, 0)');

    await dial.locator('.neu-bd-size').nth(1).click();
    await dial.locator('.neu-bd-save').click();
    await expect(dial, 'saved: the editor closes').toHaveCount(0);
    const toast = page.locator('.sheet-line .toast.on');
    await expect(toast).toContainText('Budget set to');
    const max = await toast.evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--toast-max')));
    expect((await box(toast)).width, 'the receipt is no wider than a receipt').toBeLessThanOrEqual(max);
  });

  for (const motion of ['reduce', 'no-preference']) test(`Log a payment stands on the panel's own box, clear of the sidebar, ${at}, motion ${motion}`, async ({ page }) => {
    await boot(page, size); await page.emulateMedia({ colorScheme: 'dark', reducedMotion: motion }); await open(page, 'Your money');
    await page.locator('[data-row="pay"]').first().click();
    const pay = page.locator('.paid-entry'); await expect(pay).toBeVisible(); await sheetSettled(page);
    const p = await box(pay); const rail = await box(page.locator('.srail')); const plate = await box(page.locator('.sheet > .sheet-body'));
    expect(p.top, 'the sidebar’s top line').toBeCloseTo(rail.top, 0);
    expect(p.bottom, 'the sidebar’s foot').toBeCloseTo(rail.bottom, 0);
    expect(p.left, 'the panel’s own left edge').toBeCloseTo(plate.left, 0);
    expect(p.right, 'the panel’s own right edge').toBeCloseTo(plate.right, 0);
    expect(p.left - rail.right, 'a gutter beside the sidebar').toBeGreaterThanOrEqual(await token(page, '--neu-sp-gapWide'));
  });

  test(`a card of words keeps them off its edge: the next payment and the records that differ, ${at}`, async ({ page }) => {
    await boot(page, size); await open(page, 'Your money');
    const check = async (card, what) => {
      await expect(card).toBeVisible();
      const gap = await token(page, '--neu-sp-gapTight');
      const outer = await box(card);
      for (const kid of await card.locator(':scope > *').all()) expect(room(outer, await box(kid)), what).toBeGreaterThanOrEqual(gap);
    };
    await check(page.locator('.gk-card[data-engine-step="owed"]'), 'the next payment’s words are inside its card');
    await page.getByRole('button', { name: /^Your budget/ }).last().click();
    await check(page.locator('.sheet-body .card[role="note"]'), 'the payment records are inside their card');
  });

  test(`a helper's jobs are said whole, ${at}`, async ({ page }) => {
    await boot(page, size); await open(page, 'Guests');
    const lines = page.locator('[data-helping-line]'); await expect(lines.first()).toBeVisible();
    const cut = await lines.evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1).length);
    expect(cut, 'helper lines cut with an ellipsis').toBe(0);
  });
}
