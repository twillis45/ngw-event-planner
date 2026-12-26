// ─── A KEYBOARD IS NOT A TURN, AND A PINNED KEY IS NOT A LID (owner, 12/25/2026) ─
// Two faults seen on iOS 27.3 simulators:
//   · iPad held upright: the keyboard left less height than width, "portrait"
//     read false, and the whole app redrew as the sideways layout (the address
//     box showed one letter);
//   · Create on an iPhone: the pinned "Put my plan together" bar, with its
//     notes, covered the box being typed in.
// Stand-in keyboard (keyboardKit.mjs); neither is a device.
import { test, expect, settled } from './fixtures.mjs';
import { open, VP } from './zzHeroHonestyKit.mjs';
import { frames, keyboard, keyboardAway, seen, PLAN, NO_PLACE } from './keyboardKit.mjs';

const TODAY = '2026-12-14';

const TABLETS = [[{ name: '834x1210 touch', w: 834, h: 1210, touch: true }, 788], [VP.IP, 760], [{ name: '1024x1366 touch', w: 1024, h: 1366, touch: true }, 940]];
test('upright tablets: the keyboard does not turn the page sideways', async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [vp, visible] of TABLETS) await test.step(`${vp.name} → ${visible}`, async () => {
    const { ctx, page } = await open(browser, { vp, ev: PLAN(NO_PLACE), today: TODAY, skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const shape = () => page.evaluate(() => { const s = document.querySelector('.stagewrap'); return `${s.dataset.shell} tall=${s.dataset.tall} rail=${s.dataset.rail}`; });
      const field = page.locator('input[data-venue-field]').filter({ visible: true }).first();
      await field.scrollIntoViewIfNeeded();
      const before = await shape();
      const width = (await field.boundingBox()).width;
      await field.focus();
      await keyboard(page, vp, 'resize', visible);
      expect(visible, 'premise: wider than tall now').toBeLessThan(vp.w);
      expect(await shape(), 'the layout with the keyboard up').toBe(before);
      expect((await field.boundingBox()).width, 'the address box keeps its width').toBeCloseTo(width, 0);
      expect(await seen(field, visible), 'the address box').toBe('');
      await keyboardAway(page, vp, 'resize');
      expect(await shape(), 'keyboard closed').toBe(before);
      // A real turn with the field focused is still read: the width changed.
      await field.focus();
      await keyboard(page, vp, 'resize', visible);
      await page.setViewportSize({ width: vp.h, height: vp.w });
      await frames(page);
      await expect.poll(() => page.evaluate(() => document.querySelector('.stagewrap').dataset.tall), { message: 'turned sideways' }).toBe('0');
    } finally { await ctx.close(); }
  });
});

const SENTENCES = {
  short: 'brunch',
  long: "Mom's 80th birthday in Santa Fe, 30 people, June 20 to June 24, she uses a walker and the altitude worries me, barbecue and a cake",
};
const PHONES = [[402, 874, 475], [390, 844, 420], [360, 640, 340]];
test('create on a phone: the box being typed in and the key are both in sight, keyboard up', async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [w, h, visible] of PHONES) for (const mode of ['resize', 'overlay']) for (const sentence of Object.values(SENTENCES)) await test.step(`${w}x${h} → ${visible} ${mode}: ${sentence}`, async () => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      const page = await ctx.newPage();
      try {
        await page.goto('./?elegant=1&neu=1&noanalytics=1');
        await page.getByRole('button', { name: 'Start my event' }).first().click();
        await settled(page);
        const field = page.locator('#smart-text-input');
        await field.focus();
        await keyboard(page, { w, h }, mode, visible);
        await field.fill(sentence.slice(0, -1));
        await field.press('End');
        await field.pressSequentially(sentence.slice(-1));   // the last key is really typed (the input event)
        await frames(page);
        const key = page.getByRole('button', { name: 'Put my plan together' });
        await expect(key).toBeVisible();
        expect(await seen(field, visible), `the box being typed in: ${sentence}`).toBe('');
        // The long sentence on the shortest screen may leave no room for both: the box wins.
        if (!(sentence === SENTENCES.long && h === 640)) expect(await seen(key, visible), `the key: ${sentence}`).toBe('');
      } finally { await ctx.close(); }
  });
});
