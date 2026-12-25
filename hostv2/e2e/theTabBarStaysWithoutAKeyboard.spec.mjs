// ─── THE TAB BAR LEAVES FOR A KEYBOARD, NOT FOR A FOCUSED FIELD (owner, Android, 12/25/2026) ─
// The bar was gone with the keyboard CLOSED: it hid on focus, and Android closes the keyboard without blurring the field.
// It now reads the one keyboard state (src/keyboardSight.js, <html data-kb>). The keyboard here is a stand-in viewport.
// Also held: a page too short to scroll never keeps a bar that a scroll tucked away.
import { test, expect, dateIn } from './fixtures.mjs';
import { VP, open, COOKOUT } from './zzHeroHonestyKit.mjs';

const PAST = { ...COOKOUT(), id: 'kb-past', date: '2026-12-12' };
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 80)))));

test('focus alone keeps the bar; the keyboard takes it away; closing the keyboard brings it back while the field keeps focus', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: PAST, today: '2026-12-14', theme: 'dark', skipCalm: true });
  try {
    const bar = page.locator('[data-shell-tabs]');
    const field = page.getByLabel('Number who came');
    await field.focus(); await frames(page);
    await expect(bar, 'focused, full height').toHaveCSS('opacity', '1');
    await page.setViewportSize({ width: 390, height: 508 }); await frames(page);
    await expect(bar, 'keyboard up').toHaveCSS('opacity', '0');
    await expect(bar).toHaveCSS('pointer-events', 'none');
    await page.setViewportSize({ width: 390, height: 844 }); await frames(page);
    await expect(bar, 'keyboard closed, still focused').toHaveCSS('opacity', '1');
    expect(await field.evaluate((e) => e === document.activeElement)).toBe(true);
  } finally { await ctx.close(); }
});

test('a page that stops being able to scroll gets its bar back', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: { ...COOKOUT(), id: 'kb-short', date: '2027-01-18' }, today: '2026-12-14', theme: 'dark', skipCalm: true });
  try {
    const bar = page.locator('[data-shell-tabs]');
    await page.setViewportSize({ width: 390, height: 600 });
    await frames(page);
    await page.evaluate(() => { const a = document.querySelector('.app'); a.dispatchEvent(new Event('wheel')); a.scrollTop = 400; });   // the scroller itself: not mouse.wheel (Chromium only)
    await expect(bar, 'tucked away by her scroll').toHaveClass(/is-away/);
    // the same stage, its content now short (a section folded, a list emptied): nothing left to scroll
    await page.evaluate(() => { document.querySelector('.app .content').style.display = 'none'; }); await frames(page);
    expect(await page.locator('.app').first().evaluate((a) => a.scrollHeight <= a.clientHeight), 'premise: nothing to scroll').toBe(true);
    await expect(bar).not.toHaveClass(/is-away/);
    await expect(bar).toHaveCSS('opacity', '1');
  } finally { await ctx.close(); }
});
