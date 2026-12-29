// ─── THE OPENED LINE AT THE STORE (owner, 12/29/2026, four reports on one eggs panel; "Swipe on panel too") ──
// 1. The paid figure is drawn once: the box under "What you paid" is the figure, not a price line above it too.
// 2. One line says the swipe on a touch screen, and right on a bought line takes it back. The open pane takes the same swipe.
// 3. A line still to buy offers "Check a store near you" in its own panel, the list's own button.
// 4. Beside the sidebar at iPad landscape and up, the open pane covers no part of the list, its Paid boxes or its total.
// Its own viewports, 390x844 to 2560x1440, the depth look. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'eggs-panel', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const SHOTS = process.env.EGGS_SHOTS;
const HINT = 'Swipe right for bought, left to skip.';
const PHONE = [390, 844];
const IPAD = [1194, 834];

const boot = async (page, [w, h], extra) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, ...(extra || {}) });
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
// Her eggs line, whatever the playbook calls its id: the first line sold by the pound or the dozen is not assumed, the name is.
const rows = (list) => list.locator('.frow.food-row:not(.skipped)');
const firstId = (list) => rows(list).first().getAttribute('data-food-row');
const rowOf = (list, id) => list.locator(`.frow.food-row[data-food-row="${id}"]`);
const openRow = async (list, id) => { await rowOf(list, id).locator('.f-body').click(); };
const opened = (page, id) => page.locator(`[data-food-open="${id}"]`);
// A finger: pointer events of type touch from the element's middle, `dx` across and `dy` down.
const drag = (el, dx, { dy = 0, release = true, kind = 'touch' } = {}) => el.evaluate((n, [x1, y1, rel, k]) => {
  const r = n.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2;
  const ev = (type, a, b) => n.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: k, isPrimary: true, clientX: a, clientY: b }));
  ev('pointerdown', x, y);
  for (let i = 1; i <= 8; i += 1) ev('pointermove', x + (x1 * i) / 8, y + (y1 * i) / 8);
  if (rel) ev('pointerup', x + x1, y + y1);
}, [dx, dy, release, kind]);
const up = (el) => el.evaluate((n) => n.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
const got = async (page, id) => !!((await saved(page)).foodGot || {})[id];

test.describe('4 · the open pane covers nothing of the list', () => {
  for (const vp of [[1180, 820], IPAD, [1366, 1024], [1440, 900], [1920, 1080], [2560, 1440]]) {
    test(`${vp[0]}x${vp[1]}: head, rows, Paid boxes and total end where the pane begins`, async ({ page }) => {
      const list = await boot(page, vp);
      const id = await firstId(list);
      await openRow(list, id);
      const pane = page.locator('.fopen.fo-pane');
      if (!(await pane.count())) { test.info().annotations.push({ type: 'no-pane', description: `${vp[0]} opens a sheet` }); return; }
      await expect(pane).toBeVisible();
      await shot(page, `pane-${vp[0]}`);
      const g = await page.evaluate(() => {
        const paneEl = document.querySelector('.fopen.fo-pane');
        const sheet = paneEl.closest('.sheet');
        const right = (sel) => [...sheet.querySelectorAll(sel)].filter((e) => !paneEl.contains(e) && e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().right));
        return { pane: Math.round(paneEl.getBoundingClientRect().left), body: right(':scope > .sheet-body'), share: right('[data-shop-share]'), rows: right('.frow.food-row'),
          boxes: right('[data-row-paid]'), bar: right(':scope > .ftotal'), barText: right(':scope > .ftotal > *') };
      });
      for (const k of ['body', 'share', 'rows', 'boxes', 'bar', 'barText']) {
        expect(g[k].length, `${k} is drawn`).toBeGreaterThan(0);
        expect(Math.max(...g[k]), `${k} ends at or left of the pane (${g.pane})`).toBeLessThanOrEqual(g.pane);
      }
    });
  }
});

for (const vp of [PHONE, IPAD]) {
  test.describe(`${vp[0]}`, () => {
    test('1 · a paid line draws its figure once, with the per-pound words under the box', async ({ page }) => {
      let list = await boot(page, vp);
      // A line sold by weight, so there is a per-pound figure to keep.
      let id = null;
      for (const r of await rows(list).all()) {
        const i = await r.getAttribute('data-food-row');
        if (/\b\d[\d.]* (lbs?|oz)\b/.test(await r.innerText())) { id = i; break; }
      }
      expect(id, 'the plan has a line sold by weight').not.toBeNull();
      await openRow(list, id);
      const item = opened(page, id);
      const box = item.locator('.fo-paid');
      await box.fill('5'); await box.press('Tab');
      await expect.poll(async () => (await saved(page)).foodReal?.[id]).toBe(true);
      await shot(page, `paid-${vp[0]}`);
      await expect(item.locator('[data-ni-price-line]'), 'no price line repeating the box').toHaveCount(0);
      await expect(item.locator('[data-ni-price-tag]')).toHaveCount(0);
      expect((await item.innerText()).split('$5').length - 1, 'no "$5" drawn outside the box').toBe(0);
      const per = item.locator('[data-ni-price-per]');
      await expect(per).toHaveText(/^about \$\d+\.\d\d a (lb|oz)$/);
      expect((await per.boundingBox()).y).toBeGreaterThan((await box.boundingBox()).y);
      // Cleared, the estimate line is back, as before.
      await item.getByRole('button', { name: 'Clear what I paid' }).click();
      await expect(item.locator('[data-ni-price-line]')).toHaveCount(1);
    });

    test('3 · a line to buy offers Check a store near you; a bought one does not', async ({ page }) => {
      const list = await boot(page, vp);
      const id = await firstId(list);
      await openRow(list, id);
      const item = opened(page, id);
      const key = item.locator('[data-price-check]');
      await expect(key).toHaveCount(1);
      await expect(key).toContainText('Check a store near you');
      await expect(key).toContainText('Kroger, Harris Teeter and more. Now showing typical prices.');
      await key.scrollIntoViewIfNeeded();
      expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await shot(page, `store-key-${vp[0]}`);
      await key.click();
      await expect(page.locator('[data-shop-prices-sheet]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-shop-prices-sheet]')).toHaveCount(0);
      await expect(item).toBeVisible();   // back on the line she was on
      await item.locator('.fo-paid').fill('5'); await item.locator('.fo-paid').press('Tab');
      await expect.poll(async () => got(page, id)).toBe(true);
      await expect(item.locator('[data-price-check]')).toHaveCount(0);
    });
  });

  test.describe(`${vp[0]} touch`, () => {
    test.use({ hasTouch: true });

    test('2 · the list says the swipe; right on a bought line takes it back', async ({ page }) => {
      const list = await boot(page, vp);
      const hint = list.locator('[data-swipe-hint]');
      await expect(hint).toHaveText(HINT);
      await expect(hint).toBeVisible();
      expect((await hint.boundingBox()).y).toBeLessThan((await rows(list).first().boundingBox()).y);
      await shot(page, `hint-${vp[0]}`);
      const id = await firstId(list);
      const row = rowOf(list, id);
      await drag(row, 120);
      await expect.poll(async () => got(page, id)).toBe(true);
      await page.waitForTimeout(500);
      await drag(rowOf(list, id), 120, { release: false });
      await expect(rowOf(list, id).locator('.fswipe-l')).toHaveText('Not bought');
      await up(rowOf(list, id));
      await expect.poll(async () => got(page, id)).toBe(false);
    });

    test('2 · with everything bought there is nothing to say', async ({ page }) => {
      const list = await boot(page, vp);
      const ids = await rows(list).evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
      expect(ids.length).toBeGreaterThan(0);
      await page.evaluate(() => sessionStorage.setItem('seeded', '1'));
      for (let i = 0; i < 60; i += 1) {
        const b = list.locator('.frow.food-row:not(.got):not(.skipped) .fcheck-hit').first();
        if (!(await b.count())) break;
        await b.click();
      }
      await expect(list.locator('[data-swipe-hint]')).toHaveCount(0);
    });
  });
}

test('2 · a mouse screen is not told to swipe', async ({ page }) => {
  const list = await boot(page, IPAD);
  await expect(list.locator('[data-swipe-hint]')).toBeHidden();
});

test.describe('the open pane takes the row’s swipe (iPad landscape, a finger)', () => {
  test.use({ hasTouch: true });

  test('right = bought, right again = Not bought, left = Skip; typing and scrolling are left alone', async ({ page }) => {
    const list = await boot(page, IPAD);
    const id = await firstId(list);
    await openRow(list, id);
    const pane = page.locator('.fopen.fo-pane');
    const body = pane.locator('.ni-amount');
    await expect(pane.locator('[data-swipe-hint]')).toHaveText(HINT);
    await shot(page, 'pane-hint-1194');
    // Not from the Paid box or the amount, and not on a mostly-vertical drag or a mouse.
    await drag(pane.locator('.fo-paid'), 160);
    await drag(pane.locator('.fo-paid'), -160);
    await drag(body, 90, { dy: 200 });
    await drag(body, 160, { kind: 'mouse' });
    await page.waitForTimeout(300);
    expect(await got(page, id)).toBe(false);
    expect((await saved(page)).foodSkip?.[id]).toBeUndefined();
    await expect(pane).toHaveAttribute('data-food-open', id);
    // Right: the word under the finger, the row beside it stays still, then bought.
    await drag(body, 160, { release: false });
    await expect(pane.locator('.fswipe-l')).toHaveText('Bought');
    await expect(rowOf(list, id).locator('.fswipe-l')).toHaveCount(0);
    await shot(page, 'pane-swipe-1194');
    await up(body);
    await expect.poll(async () => got(page, id)).toBe(true);
    await expect(pane.locator('[data-swipe-hint]')).toHaveCount(0);
    await drag(body, 160, { release: false });
    await expect(pane.locator('.fswipe-l')).toHaveText('Not bought');
    await up(body);
    await expect.poll(async () => got(page, id)).toBe(false);
    await drag(body, -160);
    await expect.poll(async () => (await saved(page)).foodSkip?.[id]).toBe(true);
    await expect(page.locator('.fopen.fo-pane')).toHaveCount(0);   // as the pane's own Skip does
  });

  test('a real finger: sideways buys, up and down still scrolls the pane', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'real touch input is sent over CDP');
    const list = await boot(page, IPAD);
    const id = await firstId(list);
    await openRow(list, id);
    const pane = page.locator('.fopen.fo-pane');
    const cdp = await page.context().newCDPSession(page);
    const finger = async (from, to) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
      for (let i = 1; i <= 12; i += 1) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / 12, y: from.y + ((to.y - from.y) * i) / 12 }] });
        await page.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await page.setViewportSize({ width: IPAD[0], height: 520 });   // short, so the pane has something to scroll
    const b = await pane.locator('.ni-amount').boundingBox();
    const at = { x: b.x + 40, y: b.y + b.height / 2 };
    await finger(at, { x: at.x, y: at.y - 160 });
    await expect.poll(() => pane.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    expect(await got(page, id)).toBe(false);
    await pane.evaluate((e) => { e.scrollTop = 0; });
    await page.waitForTimeout(500);
    await finger(at, { x: at.x + 200, y: at.y });
    await expect.poll(async () => got(page, id)).toBe(true);
  });
});
