// ─── ROUND FOUR, DESKTOP: YOUR PLAN'S TAB ORDER FOLLOWS WHAT THE EYE READS (?neu=1; independent measure of 36f63adc5, owner 12/12/2026) ──
// Measured at 1440x900 by pressing Tab: the plate's Open key came after every key and More (it sits beside the selected key, so it is next
// after it); Calendar came before Calls to make though it is drawn after it (a status-less key is ordered last by CSS); and after the last
// control focus fell to BODY. Now: the board's controls are reached in the order they are drawn, row by row, the Open key right after the
// selected key, and Tab past the last control goes back to the first, never to BODY. Made-up plan only (@example.com, 555 numbers).
import { test, expect } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';
import { AHEAD } from './phoneSweepKit.mjs';

for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }]) test('Your plan’s Tab order follows the drawing at ' + vp.width + 'x' + vp.height, async ({ page }) => {
  await boot(page, { vp, plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await page.locator('[data-shell-place="plan"]').click();
  await page.waitForTimeout(800);
  const seq = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    seq.push(await page.evaluate(() => {
      const e = document.activeElement, r = e.getBoundingClientRect();
    // where it is DRAWN on the board, not where the focus scroll left it: add what every ancestor has scrolled (the board scrolls at 1180x820, so a key focused late reads higher than one focused early)
    let drawnTop = r.top; for (let n = e.parentElement; n; n = n.parentElement) drawnTop += n.scrollTop;
      return { body: e === document.body || e === document.documentElement, plate: !!e.closest('[data-dp-plate]'), board: !!e.closest('.board[data-shell-view="plan"]'), k: e.getAttribute('data-yp-section') || (e.hasAttribute('data-dp-key') ? 'OPEN' : (e.textContent || '').trim().slice(0, 12)), open: e.hasAttribute('data-yp-open'), top: Math.round(drawnTop), left: Math.round(r.left) };
    }));
  }
  expect(seq.filter((s) => s.body).length, 'Tab never lands on BODY').toBe(0);
  // one pass through the board: from its first control to the one before it repeats
  const start = seq.findIndex((s) => s.board);
  const pass = [];
  for (let i = start; i < seq.length && seq[i].board; i++) pass.push(seq[i]);
  console.log('PASS ' + vp.width + ' ' + pass.map((s) => s.k + (s.open ? '*' : '') + '@' + s.left + ',' + s.top).join(' | '));
  const keys = pass.filter((s) => !s.plate);
  const drawn = [...keys].sort((a, b) => (a.top - b.top) || (a.left - b.left));
  expect(keys.map((s) => s.k), 'the keys in the order they are drawn').toEqual(drawn.map((s) => s.k));
  const sel = pass.findIndex((s) => s.open);
  expect(sel, 'a selected key').toBeGreaterThanOrEqual(0);
  expect(pass[sel + 1] && pass[sel + 1].k, 'the plate’s Open key right after the selected key').toBe('OPEN');
  expect(pass.filter((s) => s.k === 'OPEN').length, 'the Open key once a pass').toBe(1);
});
