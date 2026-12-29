// ─── THE PAID PRICE SAVES AS YOU TYPE AND MOVES ON (owner 12/12/2026) ─────────
// "Prices input for food is not saving right away. Pass on price to next item on swipe or arrow."
// "Not saving on enter." In an opened shopping line (?neu=1) the What-you-paid box must save when typed
// (after a short pause, on Enter, or on leaving), and ArrowDown/Enter, ArrowUp and a sideways swipe on
// the box move to the next/previous line with the first one's price kept and nothing carried across.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'paid-moves', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300 };

const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const list = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
  const b = list.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
  if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
  await list.locator('.frow.food-row').first().getByRole('button', { name: /^Open / }).click();
  const item = page.locator('[data-shop-item-sheet], [data-food-open]').first();
  await expect(item).toBeVisible();
  return item;
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodLocked || {});
// Which line is open: the sheet's title, or the pane's own id.
const which = (page) => page.evaluate(() => { const t = document.querySelector('#neu-item-title'); if (t) return t.textContent.trim(); const o = document.querySelector('[data-food-open]'); return o ? o.getAttribute('data-food-open') : ''; });
const box = (item) => item.locator('.fo-paid');

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('Enter saves the price', async ({ page }) => {
      const item = await boot(page, vp);
      await box(item).fill('9'); await box(item).press('Enter');
      await expect.poll(async () => Object.values(await stored(page))).toContain(9);
    });
    // NEXT SAVES AND OPENS THE NEXT ITEM; THE LAST ONE READS DONE (owner, "Opus recommendations", 12/29/2026).
    test('the keyboard key reads Next, saves, and opens the next line', async ({ page }) => {
      const item = await boot(page, vp);
      const first = await which(page);
      await expect(box(item)).toHaveAttribute('enterkeyhint', 'next');
      await box(item).fill('8'); await box(item).press('Enter');
      await expect.poll(() => which(page)).not.toBe(first);
      await expect(box(item)).toHaveValue(''); await expect(box(item)).toBeFocused();
      expect(Object.values(await stored(page))).toEqual([8]);
    });
    test('on the last line the key reads Done, saves, and puts the keyboard away', async ({ page }) => {
      const item = await boot(page, vp);
      let at = await which(page);
      for (let i = 0; i < 80; i += 1) {
        if (await box(item).getAttribute('enterkeyhint') === 'done') break;
        await box(item).press('ArrowDown');
        await expect.poll(() => which(page)).not.toBe(at);
        at = await which(page);
      }
      await expect(box(item)).toHaveAttribute('enterkeyhint', 'done');
      await box(item).fill('8'); await box(item).press('Enter');
      await expect(box(item)).not.toBeFocused();
      expect(await which(page)).toBe(at);
      expect(Object.values(await stored(page))).toContain(8);
    });
    test('typing saves after a pause, with no Enter and no leaving the box', async ({ page }) => {
      const item = await boot(page, vp);
      await box(item).fill('9');
      await expect.poll(async () => Object.values(await stored(page)), { timeout: 3000 }).toContain(9);
      await expect(box(item)).toBeFocused();
    });
    test('a pause mid-number does not cut the number or the focus', async ({ page }) => {
      const item = await boot(page, vp);
      await box(item).click();
      await page.keyboard.type('12.'); await page.waitForTimeout(900);
      await page.keyboard.type('5');
      await expect(box(item)).toHaveValue('12.5'); await expect(box(item)).toBeFocused();
      await expect.poll(async () => Object.values(await stored(page)), { timeout: 3000 }).toContain(12.5);
    });
    test('ArrowDown keeps this price and opens the next line with an empty box; ArrowUp returns', async ({ page }) => {
      const item = await boot(page, vp);
      const first = await which(page);
      await box(item).fill('7'); await box(item).press('ArrowDown');
      await expect.poll(() => which(page)).not.toBe(first);
      await expect(box(item)).toHaveValue(''); await expect(box(item)).toBeFocused();
      expect(Object.values(await stored(page))).toEqual([7]);          // nothing carried onto the next line
      await box(item).press('ArrowUp');
      await expect.poll(() => which(page)).toBe(first);
      await expect(box(item)).toHaveValue('7');
    });
    test('a sideways swipe that starts on the box moves on, price kept', async ({ page }) => {
      const item = await boot(page, vp);
      const first = await which(page);
      await box(item).fill('6');
      await box(item).evaluate((el) => {
        // A plain Event carrying the touch lists: WebKit on a desktop has no Touch/TouchEvent constructor ("Illegal constructor"), and the page only reads
        // touches[0] / changedTouches[0] clientX/clientY off the event React hands it.
        const t = (x) => ({ identifier: 1, target: el, clientX: x, clientY: 300 });
        const fire = (type, touches, changedTouches) => {
          const ev = new Event(type, { bubbles: true, cancelable: true });
          Object.defineProperties(ev, { touches: { value: touches }, changedTouches: { value: changedTouches } });
          el.dispatchEvent(ev);
        };
        fire('touchstart', [t(220)], [t(220)]);
        fire('touchend', [], [t(100)]);
      });
      await expect.poll(() => which(page)).not.toBe(first);
      expect(Object.values(await stored(page))).toEqual([6]);
    });
  });
}
