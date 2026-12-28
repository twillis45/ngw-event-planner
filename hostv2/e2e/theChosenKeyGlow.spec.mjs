// ─── THE CHOSEN KEY'S LIGHT GLOW (owner 12/28/2026, "c") ─────────────────────────────────────────────────────────────
// Light theme: a chosen BUTTON's inner glow is blur 16px, spread -4px, blue 85%. The side rail, Your plan and the phone tab
// pill keep the old light glow (spread -10px, 60%), and the dark theme is unchanged (14px, -4px, 85%). Numbers from the ruling.
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet } from './spaceSheetFixture.mjs';

const KEY = { light: { geom: '0px 0px 16px -4px', alpha: 0.85 }, dark: { geom: '0px 0px 14px -4px', alpha: 0.85 } };
const PLACE = { light: { geom: '0px 0px 16px -10px', alpha: 0.6 }, dark: KEY.dark };

// the soft glow is the one inset layer at offset 0 0 with a blur of 10px or more
const glowOf = (loc, pseudo) => loc.evaluate((el, p) => {
  for (const l of getComputedStyle(el, p).boxShadow.split(/,(?![^(]*\))/)) {
    const m = /(0px 0px (1[0-9])px -?\d+px)/.exec(l); if (!m || !/inset/.test(l)) continue;
    const a = /\/\s*([\d.]+)\)/.exec(l) || /rgba\([^)]*,\s*([\d.]+)\)/.exec(l);
    return { geom: m[1], alpha: a ? Number(a[1]) : 1 };
  }
  return null;
}, pseudo);

for (const theme of ['light', 'dark']) {
  for (const vp of [{ width: 390, height: 844 }, { width: 1194, height: 834 }]) {
    test('a chosen key wears the ' + theme + ' key glow, ' + vp.width, async ({ page }) => {
      await bootSpace(page, { vp, theme });
      const sheet = await openSpaceSheet(page);
      await sheet.locator('[data-about-toggle]').click();
      const key = sheet.locator('[data-indoor-outdoor="indoor"]');
      await key.click();
      await expect(key).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => glowOf(key)).toEqual(KEY[theme]);
    });
  }
  test('the side rail keeps its ' + theme + ' glow', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 }, theme });
    const on = page.locator('.srail .srail-place.on, .srail .srail-row.on').first();
    await expect(on).toBeVisible();
    await expect.poll(() => glowOf(on, '::before')).toEqual(PLACE[theme]);
  });
  test('the chosen Your plan row keeps its ' + theme + ' glow', async ({ page }) => {
    await bootSpace(page, { vp: { width: 1440, height: 900 }, theme });
    await page.locator('[data-shell-place="plan"]').first().click();
    await page.waitForTimeout(700);
    const row = page.locator('.yp-row:visible').first();
    await row.click();
    const on = page.locator('.yp-row[data-yp-sel]').first();
    await expect(on).toBeVisible();
    await expect.poll(() => glowOf(on, '::before')).toEqual(PLACE[theme]);
  });
  test('the phone tab pill keeps its ' + theme + ' glow', async ({ page }) => {
    await bootSpace(page, { theme });
    const on = page.locator('[data-shell-tabs] .shell-tab.on').first();
    await expect(on).toBeVisible();
    await expect.poll(() => glowOf(on, '::before')).toEqual(PLACE[theme]);
  });
}
