// ─── SETTINGS IS ONE TAP AWAY (owner 12/13/2026: "are settings buried too deep?" "yes" build a visible key) ───
// The header's "You and settings" button lives in an app bar that is display:none in the command shell, so Settings was
// reachable only through Search. This holds: on the home screen of a plan a VISIBLE Settings key (>= 44px) exists at the
// phone, the iPad and the desktop, and ONE tap opens the Settings sheet.
import { test, expect } from '@playwright/test';

for (const [name, w, h] of [['phone', 390, 844], ['ipad', 820, 1180], ['desktop', 1440, 900]]) {
  test('Settings is one visible tap away: ' + name, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('?neu=1'); await page.waitForTimeout(1500);
    await page.getByText('Explore a sample first').first().click(); await page.waitForTimeout(2000);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
    // owner 12/26/2026 ("Approve the quiet iPad version"): held upright (601 to 1023) the sidebar is behind the menu button, so Settings is that
    // button and then its row. The phone and the desktop keep the one tap.
    if (name === 'ipad') { await page.locator('[data-shell-menu]').click(); await page.waitForTimeout(500); }
    const keys = page.locator('[data-settings-key]:visible');
    expect(await keys.count(), 'a visible Settings key').toBeGreaterThan(0);
    const box = await keys.first().boundingBox();
    expect(box.width, 'tap width').toBeGreaterThanOrEqual(44);
    expect(box.height, 'tap height').toBeGreaterThanOrEqual(44);
    expect(box.x + box.width, 'on screen').toBeLessThanOrEqual(w);
    await keys.first().click(); await page.waitForTimeout(1000);
    await expect(page.getByText('Look & sound').first(), 'the Settings sheet opened').toBeVisible();
  });
}
