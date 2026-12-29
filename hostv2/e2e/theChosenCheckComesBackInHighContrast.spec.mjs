// ─── FORCED COLORS DROPS THE RING, SO THE CHECK COMES BACK (owner 12/28/2026) ─
// Windows high contrast draws no box-shadow. A chosen key with its own mark shows it again; one with none draws one.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { SEEDS } from './compactOptionsSeeds.mjs';

const check = (el) => el.evaluate((e) => ['::before', '::after'].some((p) => getComputedStyle(e, p).content.includes('✓')));

for (const forcedColors of ['none', 'active']) {
  test('a chosen chip with no mark of its own: forced colors ' + forcedColors, async ({ page }) => {
    await page.emulateMedia({ forcedColors });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, SEEDS.cancun);
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
    const group = page.locator('[data-traveler="0"] [data-option-group="allergies"]');
    await group.getByRole('button', { name: /^Add\b/ }).click();
    const chip = group.locator('.co-chip').first();
    expect(await check(chip), 'unchosen').toBe(false);
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await check(chip)).toBe(forcedColors === 'active');
    expect(await check(group.locator('.co-chip').nth(1)), 'the unchosen neighbour').toBe(false);
  });
}
