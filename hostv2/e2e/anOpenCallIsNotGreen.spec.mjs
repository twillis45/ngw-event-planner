// ─── AN OPEN CALL IS NOT GREEN (owner, iPad portrait, light, 12/8/2026) ────────
//
// Next step showed "2 calls still to make — settle them in Calls to make." over
// an "Open Calls to make" button on a pale green band ("that green is
// disgusting"). Green means done; the line said open. The band is `.empty` (the
// hero's fallback block). It is the neutral panel unless the shell sets
// data-clear, which it does only when nothing is open. --ok-tint is unchanged
// (small pills still use it). Viewports 390x844, 834x1194, 1194x834, light and dark.
import { test, expect, settled } from './fixtures.mjs';

const ID = 'ev-x-wanda';
const SIZES = [[390, 844], [834, 1194], [1194, 834]];

const boot = async (page, theme, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([id, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', t);
  }, [ID, theme]);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(400);
};

// What --ok-tint resolves to in this theme, read off a probe so no color is
// hard-coded here (the token is the single source).
const bgOf = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  return el ? getComputedStyle(el).backgroundColor : null;
}, sel);
const okTint = (page) => page.evaluate(() => {
  const p = document.createElement('div');
  p.style.background = 'var(--ok-tint)'; document.body.appendChild(p);
  const c = getComputedStyle(p).backgroundColor; p.remove(); return c;
});

for (const theme of ['light', 'dark']) {
  for (const [w, h] of SIZES) {
    test(`open work: the band is the neutral panel, not ok-tint (${theme} ${w}x${h})`, async ({ page }) => {
      await boot(page, theme, w, h);
      const card = page.locator('.hero article.hero-card').first();
      await card.locator('.decopt').filter({ hasText: 'Drop-off catering' }).first().click();
      await page.waitForTimeout(700);
      await card.locator('.decopt').filter({ hasText: 'Held separately' }).first().click();
      await page.waitForTimeout(700);
      const band = page.locator('.hero .empty');
      await expect(band).toHaveCount(1);
      // Open work either way (a late pick leaves heads-ups, an open call leaves
      // "Open Calls to make"): the shell sets data-clear only when nothing is open.
      await expect(band).not.toHaveAttribute('data-clear', /.*/);
      const tint = await okTint(page);
      expect(tint).not.toBe('rgba(0, 0, 0, 0)');
      expect(await bgOf(page, '.hero .empty')).not.toBe(tint);
    });
  }
}

// With nothing open the block may still be green: the same class, data-clear set.
// A probe element stands in for the hard-to-reach all-settled state, because the
// rule under test is the stylesheet's (data-clear is what earns the tint).
test('nothing open: data-clear still earns the ok-tint', async ({ page }) => {
  await boot(page, 'light', 390, 844);
  const [clear, open] = await page.evaluate(() => {
    const mk = (clear) => { const d = document.createElement('div'); d.className = 'empty'; if (clear) d.setAttribute('data-clear', ''); document.body.appendChild(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
    return [mk(true), mk(false)];
  });
  expect(clear).toBe(await okTint(page));
  expect(open).not.toBe(clear);
});
