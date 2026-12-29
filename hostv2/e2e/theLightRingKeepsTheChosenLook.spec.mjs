// ─── A KEY CHOSEN FROM THE KEYBOARD LOOKS CHOSEN WHILE IT STILL HAS THE FOCUS (review of 0b8678bf2) ───
// The light edge copied the key's shadows at focus time and pinned them, so the pressed look only showed after blur. @example.com plans only.
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet } from './spaceSheetFixture.mjs';

const look = (key) => key.evaluate((e) => {
  const s = getComputedStyle(e), b = getComputedStyle(e, '::before');
  return { shadow: s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\))/).map((l) => l.trim()), bg: s.backgroundColor + ' ' + s.backgroundImage, ink: s.color, weight: s.fontWeight, before: b.boxShadow + ' ' + b.backgroundColor };
});
for (const theme of ['light', 'dark']) {
  test('a key chosen with Space looks the same before and after it loses focus, apart from the ring, ' + theme, async ({ page }) => {
    await bootSpace(page, { vp: { width: 390, height: 844 }, theme });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();
    const key = sheet.locator('[data-indoor-outdoor="indoor"]');
    await page.keyboard.press('Shift'); await key.focus(); await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(500);
    const held = await look(key);
    await key.evaluate((e) => e.blur()); await page.mouse.move(0, 0); await page.waitForTimeout(500);
    const left = await look(key);
    // every layer the chosen key draws on its own is already there under the ring
    expect(left.shadow.filter((l) => !held.shadow.includes(l)), 'layers missing while focused').toEqual([]);
    const ring = (l) => /0px 0px 0px [\d.]+px( inset)?$/.test(l);
    expect(held.shadow.filter((l) => !left.shadow.includes(l) && !ring(l)), 'layers left over from before it was chosen').toEqual([]);
    expect({ ...held, shadow: 0 }).toEqual({ ...left, shadow: 0 });
  });
}
