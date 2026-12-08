// ─── ONE RECTANGLE, ONE CORNER ──────────────────────────────────────────────
//
// The host has now caught this same defect twice by eye, on two different
// layers, which is what makes it worth a standing gate rather than a third fix.
//
//  1. The SHEET carried a phone bottom-sheet corner (26px top / 46px bottom)
//     inside a 20px desktop frame — fixed in the parity pass.
//  2. The SPLASH carried the 393x852 silhouette's 48px bezel inside that same
//     20px frame. Measured at 1440 before the fix: stagewrap 20, splash 48,
//     app 0 — three corners stacked on one rectangle.
//
// Both had the same cause. A radius written for the phone silhouette is
// unconditional at >=700px, while the desktop canvas overrides `.app` to a flat
// or 20px corner underneath it. Nothing connected the two, so each new full-
// bleed layer inherited the bezel by default and had to be caught by looking.
//
// This asserts the rule instead: with the rail up the stage is a real canvas,
// and every layer that fills the frame edge-to-edge takes the FRAME's corner.
import { test, expect, settled, sheetSettled, openSectionByName, openPartMore } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const radius = (page, sel) => page.locator(sel).evaluate((n) => getComputedStyle(n).borderRadius);

test.describe('frame corners at desktop', () => {
  test.skip(({ viewport }) => !viewport || viewport.width < 1280, 'the desktop canvas only exists past the rail band');

  test('the splash takes the frame corner, not the phone bezel', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
      // splash-seen deliberately unset: we need the splash actually up.
    });
    await page.goto('?elegant=1');
    await page.locator('.splash').waitFor({ state: 'visible', timeout: 15_000 });
    await expect(page.locator('.stagewrap')).toHaveAttribute('data-rail', '1');

    const frame = await radius(page, '.stagewrap');
    const splash = await radius(page, '.splash');
    expect(splash, `splash ${splash} does not match frame ${frame}`).toBe(frame);
  });

  test('an open sheet takes it too', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('?elegant=1');
    await settled(page);
    // Guests is the Guests kit now (G2c-2c), its own full-bleed layer, checked
    // below; Venue is a door that still opens a sheet.
    await openSectionByName(page, PART_NAME.venue);
    // Venue is a part page (#417); its sheet is ⋯ "Everything on one page". No-op on ?parts=old.
    await openPartMore(page, 'venue', 'Everything on one page');
    await sheetSettled(page);
    const frame = await radius(page, '.stagewrap');
    const sheet = await radius(page, '.sheet');
    expect(sheet, `sheet ${sheet} does not match frame ${frame}`).toBe(frame);
  });
  test('the Guests kit takes it too, and stays inside the frame, not the window', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('?elegant=1');
    await settled(page);
    // Named label then state ("Guests & invite, Done"; WCAG 2.5.3, 1c6954c64).
    await page.getByRole('button', { name: nameRe(PART_NAME.guests, { start: true }) }).first().click();
    await page.locator('[data-guests-kit]').waitFor();
    const frame = await radius(page, '.stagewrap');
    expect(await radius(page, '.gk.gk-v2'), 'kit corner').toBe(frame);
    const r = await page.evaluate(() => {
      // Inside the frame's border, from the rail's right edge (the approved
      // iPad render): where a sheet sits, never out over the window.
      const w = document.querySelector('.stagewrap'); const f = w.getBoundingClientRect(); const k = document.querySelector('.gk.gk-v2').getBoundingClientRect();
      const rail = document.querySelector('.srail').getBoundingClientRect();
      return { dx: Math.abs(rail.right - k.left) + Math.abs(f.right - w.clientLeft - k.right), dy: Math.abs(f.top + w.clientTop - k.top) + Math.abs(f.bottom - w.clientTop - k.bottom) };
    });
    expect(r.dx + r.dy, `kit box off the frame by ${JSON.stringify(r)}`).toBeLessThanOrEqual(1);
  });
});

// ── Touch (owner ruling 28, 11/21/2026) ────────────────────────────────────
// On a touch screen the frame is the screen, with square corners, at every
// width the rail is up. The layers that fill it take that square corner too:
// a 20px splash or sheet on a square frame would put rounded corners back at
// the screen edge.
test.describe('frame corners on touch', () => {
  test.use({ hasTouch: true });
  test.skip(({ isMobile }) => isMobile, 'a phone-emulated project is not a tablet');
  for (const [w, h] of [[1180, 820], [1366, 1024]]) {
    test(`${w}x${h}: the frame, the splash and an open sheet are all square`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript(() => {
        localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
        localStorage.setItem('ngw-welcomed', '1');
        localStorage.setItem('ngw-v2-welcomed', '1');
      });
      await page.goto('?elegant=1');
      await page.locator('.splash').waitFor({ state: 'visible', timeout: 15_000 });
      await expect(page.locator('.stagewrap')).toHaveAttribute('data-rail', '1');
      expect(await radius(page, '.stagewrap'), 'frame').toBe('0px');
      expect(await radius(page, '.splash'), 'splash').toBe('0px');
      await settled(page);
      await openSectionByName(page, PART_NAME.venue);
      // The Venue sheet is one tap down from the Venue page since the flip (#417).
      await openPartMore(page, 'venue', 'Everything on one page');
      await sheetSettled(page);
      expect(await radius(page, '.sheet'), 'sheet').toBe('0px');
      // A sidebar row is named by what it shows, its label then its state
      // ("Guests & invite, Done"; WCAG 2.5.3, 1c6954c64), so match the label.
      await page.getByRole('button', { name: nameRe(PART_NAME.guests, { start: true }) }).first().click();
      await page.locator('[data-guests-kit]').waitFor();
      expect(await radius(page, '.gk.gk-v2'), 'Guests kit').toBe('0px');
    });
  }
});
