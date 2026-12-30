// ─── A PAGE OPENED WITH THE KEYBOARD UP FILLS THE STAGE ONCE IT CLOSES (owner, 12/30/2026) ─
// The owner's iPad, held sideways in Chrome: Guests was a strip at the top with
// Next step showing below it. The page's layer (useKitBox, GuestsKitV2.jsx)
// measured the stage while a keyboard lay over it, and iOS sends the window no
// resize when that keyboard closes, so the short measure stayed.
// The layer lies on the stage before, during and after the keyboard, on every
// page that uses it. Stand-in keyboard (keyboardKit.mjs); not a real iPad.
import { test, expect } from './fixtures.mjs';
import { open } from './zzHeroHonestyKit.mjs';
import { frames, keyboard, keyboardAway, PLAN, NO_PLACE } from './keyboardKit.mjs';

const TODAY = '2026-12-30';
const KIT = '[data-guests-kit], [data-parts-kit]';
const VPS = [
  [{ name: '1210x696 touch', w: 1210, h: 696, touch: true }, 300],    // the owner's iPad, sideways under Chrome's bars
  [{ name: '1366x1024 touch', w: 1366, h: 1024, touch: true }, 520],  // the stage is an inset card
  [{ name: '834x1159 touch', w: 834, h: 1159, touch: true }, 760],
  [{ name: '390x844 touch', w: 390, h: 844, touch: true }, 420],
];
// How far each edge of the page is from the stage's inner edge.
const off = (page) => page.evaluate((kit) => {
  const s = document.querySelector('.stagewrap'); const f = s.getBoundingClientRect(); const c = getComputedStyle(s);
  const r = document.querySelector(kit).getBoundingClientRect();
  return { top: Math.round(r.top - f.top - parseFloat(c.borderTopWidth)), right: Math.round(f.right - parseFloat(c.borderRightWidth) - r.right), bottom: Math.round(f.bottom - parseFloat(c.borderBottomWidth) - r.bottom) };
}, KIT);
const stageHeight = (page) => page.evaluate(() => document.querySelector('.stagewrap').getBoundingClientRect().height);
const railGap = (page) => page.evaluate((kit) => {
  const r = document.querySelector('.srail'); const b = r && r.getBoundingClientRect();
  return b && b.width && b.left >= 0 && document.querySelector('.stagewrap').dataset.shell !== 'pane' ? Math.round(document.querySelector(kit).getBoundingClientRect().left - b.right) : 0;
}, KIT);
const FLUSH = { top: 0, right: 0, bottom: 0 };

// A phone's Next step has no Money door, and its bottom bar steps aside for the keyboard: Guests alone there.
for (const [vp, visible] of VPS) for (const door of vp.w < 600 ? ['Guests'] : ['Guests', 'Money']) for (const mode of ['overlay', 'resize']) {
  test(`${door} opened with the keyboard up, ${vp.name}, ${mode}`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp, ev: PLAN({ ...NO_PLACE, guests: [], guestMode: '' }), today: TODAY, theme: 'light', skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const whole = await stageHeight(page);
      await page.locator('input[data-venue-field]').filter({ visible: true }).first().focus();
      await keyboard(page, vp, mode, visible);
      expect(await stageHeight(page), 'premise: the keyboard shortened the stage').toBeLessThan(whole);
      await page.evaluate((d) => { [...document.querySelectorAll('button')].find((b) => new RegExp('^(Your )?' + d, 'i').test(b.textContent.trim())).click(); }, door);
      await expect(page.locator(KIT)).toHaveCount(1);
      await page.waitForTimeout(700);
      expect.soft(await off(page), 'keyboard up').toEqual(FLUSH);
      expect.soft(await railGap(page), 'keyboard up: from the sidebar').toBe(0);
      await keyboardAway(page, vp, mode);
      await frames(page);
      expect(await stageHeight(page), 'premise: the stage is whole again').toBe(whole);
      if (process.env.SHOT_DIR && mode === 'overlay') await page.screenshot({ path: `${process.env.SHOT_DIR}/${door}-${vp.w}.png` });
      expect.soft(await off(page), 'keyboard closed').toEqual(FLUSH);
      expect.soft(await railGap(page), 'keyboard closed: from the sidebar').toBe(0);
    } finally { await ctx.close(); }
  });
}
