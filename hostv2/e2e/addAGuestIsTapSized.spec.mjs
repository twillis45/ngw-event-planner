// ─── "ADD A GUEST" IS A FULL TAP TARGET ON EVERY SIZE (12/28/2026, handoff LANDING-DIAG fault 2) ───
// The field was 30px tall inside its 52px box on a phone; the 12/18/2026 fix covered tablets only. Every size gets --neu-sz-tap (46).
// It sets its own viewports, so it runs in the desktop project only.
import { test, expect, openSectionByName } from './fixtures.mjs';
import { boot, AHEAD } from './fieldKit.mjs';

const SIZES = [[360, 780], [390, 844], [412, 870], [820, 1180], [1180, 820], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]];

for (const [w, h] of SIZES) {
  test('"Add a guest" is at least a tap high at ' + w + 'x' + h, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'self-pinned: runs in the desktop project only');
    await boot(page, { w, h }, 'dark', AHEAD());
    const calm = page.locator('[data-neu-calm-go]'); if (await calm.count()) await calm.click().catch(() => {});
    await openSectionByName(page, /Guests/);
    const field = page.getByRole('textbox', { name: /^Add a guest/ }).filter({ visible: true }).first();
    await page.waitForTimeout(900);
    // beside the sidebar the field sits behind the Names page's "Add names" key
    if (!(await field.count())) {
      const names = page.getByRole('button', { name: /^Add names$/ }).first();
      if (!(await names.count())) await page.getByRole('button', { name: /^Names\b/ }).first().click();
      await names.click();
    }
    await field.waitFor();
    const got = await field.evaluate((el) => ({ h: el.getBoundingClientRect().height, tap: parseFloat(getComputedStyle(el).getPropertyValue('--neu-sz-tap')) }));
    console.log('ADDGUEST ' + w + 'x' + h + ' ' + got.h);
    expect(got.tap).toBe(46);
    expect(got.h).toBeGreaterThanOrEqual(got.tap);
  });
}
