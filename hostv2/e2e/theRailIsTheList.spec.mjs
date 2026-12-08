// ─── THE RAIL IS THE LIST (cohesion F4, F5, #46, #47; owner 11/24/2026) ──────
//
// UX_11 rule 8 (one door, one name) and rule 9 (44 px). Measured on the Wanda
// sample before the change: every section sheet showed "‹ Sections" beside the
// rail (1024 and wider) as a third door to the list, after the rail itself and
// ☰. On touch it measured 67×16, and "Close" 64×28.
//
// Now: where the rail is up, "‹ Sections" goes (the rail is the list; ☰
// stays). Where there is no rail (390, 834) it stays, 44 px tall. Close is
// 44 px tall everywhere. The rail's "Narrow" says what she will see: "Icons
// only" (F5).
import { test, expect } from '@playwright/test';
import { settled, openSectionByName, sheetSettled, partTitle } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const SIZES = [[390, 844, true], [834, 1194, true], [1024, 1366, true], [1194, 834, true], [1440, 900, false]];

// The rows below measure the old rail and the old section sheet's chrome
// ("‹ Sections", Close): ?shell=old&parts=old (the flip, 12/1/2026). The new
// views' rows at the end hold rule 9 (44 px) on the part page's back control,
// with no "‹ Sections", and F5's "Icons only" on the sidebar.
const OLD = './?elegant=1&noanalytics=1&theme=light&shell=old&parts=old';
const boot = async (browser, [w, h, touch], path = OLD) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', 'light');
  });
  await page.goto(path);
  await settled(page);
  await page.waitForTimeout(700);
  return { ctx, page };
};
const box = (loc) => loc.evaluate((e) => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; });

for (const vp of SIZES) {
  test(`${vp[0]}x${vp[1]}: a section sheet has one way to the list, and its controls clear 44 px`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { ctx, page } = await boot(browser, vp);
    const railUp = (await page.locator('.srail').count()) > 0;
    expect(railUp, 'the rail is up from 1024').toBe(vp[0] >= 1024);
    await openSectionByName(page, PART_NAME.budget);
    await sheetSettled(page);
    await expect(partTitle(page)).toHaveText('Budget');
    const back = page.locator('.sheet .sheet-back');
    if (railUp) {
      await expect(back, 'no "‹ Sections" beside the rail').toHaveCount(0);
    } else {
      await expect(back).toHaveCount(1);
      const b = await box(back);
      expect(b.h, `"‹ Sections" is ${b.w}×${b.h}`).toBeGreaterThanOrEqual(44);
      expect(b.w).toBeGreaterThanOrEqual(44);
    }
    const x = await box(page.locator('.sheet .sheet-head .sheet-done'));
    expect(x.h, `Close is ${x.w}×${x.h}`).toBeGreaterThanOrEqual(44);
    expect(x.w).toBeGreaterThanOrEqual(44);
    if (railUp) {
      // F5: the rail's collapse switch says what she will see.
      const min = page.locator('.srail .srail-min');
      await expect(min.locator('.srail-l')).toHaveText('Icons only');
      await expect(min).toHaveAttribute('aria-label', 'Icons only');
      await expect(page.locator('.srail')).not.toContainText('Narrow');
    }
    await ctx.close();
  });
}

// ── The new views (the default since 12/1/2026) ─────────────────────────────
// Budget is a part page: its one way back is the navbar's back control,
// 44 px both ways, and the old sheet's "‹ Sections" is not there. Where the
// sidebar shows (from 1024 wide), its collapse switch says "Icons only".
for (const vp of SIZES) {
  test(`new views, ${vp[0]}x${vp[1]}: the part page's back control clears 44 px, with no "‹ Sections"`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { ctx, page } = await boot(browser, vp, './?elegant=1&noanalytics=1&theme=light');
    await openSectionByName(page, PART_NAME.budget);
    await sheetSettled(page);
    await expect(partTitle(page)).toHaveText('Budget');
    const kit = page.locator('[data-parts-kit]:not([data-under])').last();
    await expect(page.locator('.sheet .sheet-back'), 'no "‹ Sections"').toHaveCount(0);
    const back = kit.locator('.backbtn');
    await expect(back).toHaveCount(1);
    await expect(back).toHaveAttribute('aria-label', /^Back to /);
    const b = await box(back);
    expect(b.h, `the back control is ${b.w}×${b.h}`).toBeGreaterThanOrEqual(44);
    expect(b.w).toBeGreaterThanOrEqual(44);
    if (vp[0] >= 1024) {
      const side = page.locator('[data-shell-side]');
      await expect(side.getByRole('button', { name: 'Icons only' })).toBeVisible();
      await expect(side).not.toContainText('Narrow');
    }
    await ctx.close();
  });
}
