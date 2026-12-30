// ─── THE OPENED LINE AT THE STORE (owner, 12/29/2026, four reports on one eggs panel; "Swipe on panel too") ──
// 1. The paid figure is drawn once: the box under "What you paid" is the figure, not a price line above it too.
// 2. One line says the swipe on a touch screen, and right on a bought line takes it back. The open pane takes the same swipe.
// 3. A line still to buy offers "See prices at a store near you" in its own panel, the list's own button.
// 4. Beside the sidebar at iPad landscape and up, the open pane covers no part of the list, its Paid boxes or its total.
// Its own viewports, 390x844 to 2560x1440, the depth look. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn, finger } from './fixtures.mjs';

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
const shot = async (page, name) => { if (!SHOTS) return; await page.waitForTimeout(700); /* past the sheet's slide, for the picture only */ await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
// Her eggs line, whatever the playbook calls its id: the first line sold by the pound or the dozen is not assumed, the name is.
const rows = (list) => list.locator('.frow.food-row:not(.skipped)');
const firstId = (list) => rows(list).first().getAttribute('data-food-row');
const secondId = (list) => rows(list).nth(1).getAttribute('data-food-row');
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
  for (const vp of [[1366, 1024], [1440, 900], [1920, 1080], [2560, 1440]]) {
    test(`${vp[0]}x${vp[1]}: wider than the pane, the item opens as a sheet`, async ({ page }) => {
      const list = await boot(page, vp);
      await openRow(list, await firstId(list));
      await expect(page.locator('[data-shop-item-sheet]')).toBeVisible();
      await expect(page.locator('.fopen.fo-pane')).toHaveCount(0);
    });
  }
  for (const vp of [[1100, 800], [1180, 820], IPAD, [1279, 820]]) {
    test(`${vp[0]}x${vp[1]}: head, rows, Paid boxes and total end where the pane begins`, async ({ page }) => {
      const list = await boot(page, vp);
      const id = await firstId(list);
      await openRow(list, id);
      const pane = page.locator('.fopen.fo-pane');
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
      // the message line is part of the list too: a paid figure raises one (owner 12/29/2026)
      await pane.locator('.fo-paid').fill('17'); await pane.locator('.fo-paid').press('Tab');
      const toast = page.locator('.sheet .toast.on');
      await expect(toast).toBeVisible();
      await shot(page, `toast-${vp[0]}`);
      expect(Math.round((await toast.boundingBox()).x + (await toast.boundingBox()).width), 'the message ends at or left of the pane').toBeLessThanOrEqual(Math.round((await pane.boundingBox()).x));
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
      expect(await item.innerText(), 'no "$5" drawn outside the box').not.toMatch(/\$5(\.00)?(?![\d.])(?!–)/);
      const per = item.locator('[data-ni-price-per]');
      await expect(per).toHaveText(/^about \$\d+\.\d\d a (lb|oz)$/);
      expect((await per.boundingBox()).y).toBeGreaterThan((await box.boundingBox()).y);
      // Cleared, the estimate line is back, as before.
      await item.getByRole('button', { name: 'Clear what I paid' }).click();
      await expect(item.locator('[data-ni-price-line]')).toHaveCount(1);
    });

    test('3 · a line to buy offers See prices at a store near you; a bought one does not', async ({ page }) => {
      const list = await boot(page, vp);
      const id = await firstId(list);
      await openRow(list, id);
      const item = opened(page, id);
      const key = item.locator('[data-price-check]');
      await expect(key).toHaveCount(1);
      expect(await item.locator('[data-store-found] > *').first().getAttribute('data-price-check'), 'first in Check a price').not.toBeNull();
      await expect(key).toContainText('See prices at a store near you');
      await expect(key).toContainText('Kroger, Harris Teeter and more. We show the product and price we find for each item.');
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

// The preview walk (12/29): the item's head scrolled away at 1440, and a phone turned on its side left it a sliver.
const itemSheet = (page) => page.locator('[data-shop-item-sheet]');
const headStays = async (page) => {
  const s = itemSheet(page);
  for (const where of ['as it opens', 'scrolled to the end']) {
    for (const sel of ['.sheet-head strong', '.sheet-head .sheet-done', '.sheet-head .ni-step']) await expect(s.locator(sel), `${sel} ${where}`).toBeInViewport({ ratio: 0.95 });
    await s.locator('.sheet-body').evaluate((n) => { n.scrollTop = n.scrollHeight; });
  }
  await s.locator('.sheet-body').evaluate((n) => { n.scrollTop = 0; });
};

for (const vp of [[1440, 900], [1920, 1080]]) {
  test(`5 · ${vp[0]}: an opened item keeps its name, Done and next on screen`, async ({ page }) => {
    const list = await boot(page, vp);
    await openRow(list, await firstId(list));
    await expect(itemSheet(page)).toBeVisible();
    await page.waitForTimeout(900);   // the sheet's own scroll to the price has landed
    await shot(page, `item-${vp[0]}`);
    await headStays(page);
  });
}

test('5 · a phone turned on its side with an item open still shows the item', async ({ page }) => {
  const list = await boot(page, PHONE);
  await openRow(list, await firstId(list));
  await expect(itemSheet(page)).toBeVisible();
  await page.setViewportSize({ width: PHONE[1], height: PHONE[0] });
  await page.waitForTimeout(900);
  await shot(page, 'item-turned');
  await headStays(page);
  const room = await itemSheet(page).evaluate((s) => Math.round(s.querySelector('.ni-foot').getBoundingClientRect().top - s.querySelector('.sheet-head').getBoundingClientRect().bottom));
  expect(room, 'room for the item itself between its head and its keys').toBeGreaterThanOrEqual(150);
});

// REVIEW-eggs2 (12/29): "Not bought" could undo itself. The box still held the amount and the cursor, and leaving it paid again.
const paidOf = async (page, id) => { const e = await saved(page); return [!!(e.foodGot || {})[id], (e.foodReal || {})[id] === true, (e.foodLocked || {})[id] ?? null]; };
test.describe('2 · a line taken back stays taken back', () => {
  const typed = async (page) => {
    const list = await boot(page, IPAD);
    const id = await secondId(list);
    await openRow(list, id);
    const pane = page.locator('.fopen.fo-pane');
    const box = pane.locator('.fo-paid');
    await box.click(); await box.fill('5');
    return { id, pane, box, body: pane.locator('.ni-amount').first() };
  };
  for (const how of ['the right swipe', 'the Uncheck key']) {
    test(`after ${how} the box is empty and the next tap elsewhere writes nothing`, async ({ page }) => {
      const { id, pane, box, body } = await typed(page);
      await expect.poll(() => paidOf(page, id), 'the pause saved it').toEqual([true, true, 5]);
      if (how === 'the right swipe') await drag(body, 160); else await pane.locator('[data-pane-act]').click();
      await expect.poll(async () => got(page, id)).toBe(false);
      await expect(box).toHaveValue('');
      if (how === 'the right swipe') await expect(box).not.toBeFocused();
      await pane.locator('.fo-name').click();   // the next tap, off the box
      await page.waitForTimeout(900);            // past the box's own 600 ms save
      expect(await paidOf(page, id)).toEqual([false, false, null]);
    });
  }
  for (const how of ['the right swipe', 'the Uncheck key']) {
    test(`Undo after ${how} puts the amount back in the box`, async ({ page }) => {
      const { id, pane, box, body } = await typed(page);
      await expect.poll(() => paidOf(page, id), 'the pause saved it').toEqual([true, true, 5]);
      await pane.locator('.fo-name').click();
      if (how === 'the right swipe') await drag(body, 160); else await pane.locator('[data-pane-act]').click();
      await expect.poll(async () => got(page, id)).toBe(false);
      await page.locator('.sheet .toast.on').getByRole('button', { name: 'Undo' }).click();
      await expect.poll(() => paidOf(page, id)).toEqual([true, true, 5]);
      await expect(box).toHaveValue('5');
    });
  }
  test('Not bought on a ticked line drops an amount not yet saved', async ({ page }) => {
    const list = await boot(page, IPAD);
    const id = await secondId(list);
    await openRow(list, id);
    const pane = page.locator('.fopen.fo-pane');
    await pane.locator('[data-pane-act]').click();   // ticked, not priced
    await expect.poll(async () => got(page, id)).toBe(true);
    const box = pane.locator('.fo-paid');
    await box.click(); await box.fill('5');
    await drag(pane.locator('.ni-amount').first(), 160);   // before the box's 600 ms save
    await page.waitForTimeout(900);
    expect(await paidOf(page, id)).toEqual([false, false, null]);
    await expect(box).toHaveValue('');
  });
  test('a left swipe before the save keeps what was typed as the Skip key does, and writes nothing later', async ({ page }) => {
    const { id, body } = await typed(page);
    await drag(body, -160);
    const at = await paidOf(page, id);   // at release: the box is settled then, not by a timer afterwards
    expect(at).toEqual([true, true, 5]);
    await expect.poll(async () => (await saved(page)).foodSkip?.[id]).toBe(true);
    await page.waitForTimeout(900);
    expect(await paidOf(page, id)).toEqual(at);
  });
});

test('2 · with only her own items left, the list says left to remove', async ({ page }) => {
  const list = await boot(page, IPAD);
  const ids = await rows(list).evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
  await expect(list.locator('[data-swipe-hint="list"]')).toHaveText(HINT);
  await page.evaluate((all) => {
    const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    e[0].foodGot = Object.fromEntries(all.map((id) => [id, true]));
    e[0].foodAdd = [{ id: 'add-1', name: 'Paper lanterns', cost: 0, group: 'Supplies', cat: 'supplies' }];
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(e));
  }, ids);
  await page.reload();
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await expect(page.locator('[data-swipe-hint="list"]')).toHaveText('Swipe right for bought, left to remove.');
});

// REVIEW-eggs2 (12/29): "No price found" was said of lines nobody had looked up, and of lines the store service refused.
test('3 · "No price found" is said only of a line the store was asked about and answered', async ({ page }) => {
  let refused = '';
  await mockStore(page, async (r) => {
    const sent = JSON.parse(r.request().postData() || '{}').items || [];
    refused = (sent.find((i) => /\bham\b/i.test(i.name)) || {}).name || '';
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true,
      results: sent.map((i) => (i.name === refused ? { name: i.name, matched: false, failed: true } : { name: i.name, matched: false })) }) });
  });
  let list = await boot(page, PHONE);
  const ids = await rows(list).evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
  const later = ids[2];
  await page.evaluate((id) => {
    const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    e[0].foodSkip = { [id]: true };   // not sent to the store: it is brought back after the pick
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(e));
  }, later);
  await page.reload();
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  list = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
  await pick(page, list);
  await expect(page.locator('[data-shop-prices-sheet]')).toHaveCount(0);
  const look = async (id, count) => {
    await openRow(list, id);
    const item = opened(page, id);
    await expect(item).toBeVisible();
    await expect(item.locator('[data-store-nomatch]')).toHaveCount(count);
    await page.locator('[data-shop-item-sheet] .sheet-done').click();
  };
  expect([refused !== '', ids[0].includes('ham')], 'the refused line is the ham, the first row').toEqual([true, true]);
  await look(ids[0], 0);   // refused by the store service
  await look(ids[1], 1);   // asked, answered, nothing found
  await list.locator(`.frow.food-row[data-food-row="${later}"] .fcheck-hit`).click();   // Bring back
  await look(later, 0);    // never looked up
});

test('2 · a mouse screen is not told to swipe', async ({ page }) => {
  const list = await boot(page, IPAD);
  await expect(list.locator('[data-swipe-hint]')).toBeHidden();
});

test.describe('the open pane takes the row’s swipe (iPad landscape, a finger)', () => {
  test.use({ hasTouch: true });

  test('right = bought, right again = Not bought, left = Skip; typing and scrolling are left alone', async ({ page }) => {
    const list = await boot(page, IPAD);
    const id = await secondId(list);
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
    await expect(pane.locator('.fo-pane-bar .fo-name'), 'the word is not printed over the name').toBeHidden();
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

  test('a real finger: sideways buys, up and down still scrolls the pane', async ({ page }) => {
    const list = await boot(page, IPAD);
    const id = await secondId(list);
    await openRow(list, id);
    const pane = page.locator('.fopen.fo-pane');
    const touch = await finger(page);
    const stroke = async (from, to) => {
      await touch.down(from.x, from.y);
      for (let i = 1; i <= 12; i += 1) { await touch.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12); await page.waitForTimeout(16); }
      await touch.up();
    };
    await page.setViewportSize({ width: IPAD[0], height: 520 });   // short, so the pane has something to scroll
    const b = await pane.locator('.ni-amount').boundingBox();
    const at = { x: b.x + 40, y: b.y + b.height / 2 };
    await stroke(at, { x: at.x, y: at.y - 160 });
    await expect.poll(() => pane.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    expect(await got(page, id)).toBe(false);
    await pane.evaluate((e) => { e.scrollTop = 0; });
    await page.waitForTimeout(500);
    await stroke(at, { x: at.x + 200, y: at.y });
    await expect.poll(async () => got(page, id)).toBe(true);
  });
});

// What the picked store says in the item, and what a lookup that failed says (owner 12/29/2026). The store service is mocked.
const STORE = 'Harris Teeter – Towne Center at Laurel';
const mockStore = async (page, search) => {
  await page.route('**/api/shopping/kroger/locations**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ configured: true, locations: [{ locationId: '09700001', name: STORE, address: '1 Demo Way' }] }) }));
  await page.route('**/api/shopping/kroger/search-list', search);
};
const pick = async (page, list) => {
  await list.locator('[data-price-change]').click();
  await page.locator('[data-price-opt="store"]').click();
  await page.getByRole('button', { name: /Find stores/ }).click();
  await page.getByRole('button', { name: new RegExp(STORE) }).first().click();
};
const openNamed = async (list, name) => { await list.locator('.frow.food-row .f-body').filter({ hasText: name }).first().click(); };

for (const vp of [PHONE, IPAD]) {
  test(`3 · ${vp[0]}: the item says what the picked store gave: a first match, or nothing found`, async ({ page }) => {
    await mockStore(page, async (r) => {
      const sent = JSON.parse(r.request().postData() || '{}');
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: true, results: (sent.items || []).map((i, k) => (k === 0
        ? { name: i.name, matched: true, price: 10, size: '1 each', soldBy: 'UNIT', description: 'Demo Brand Product' } : { name: i.name, matched: false })) }) });
    });
    const list = await boot(page, vp);
    const ids = await rows(list).evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
    await pick(page, list);
    await expect(page.locator('[data-shop-prices-sheet]')).toHaveCount(0);
    let matched = 0; let missed = 0;
    for (const id of ids) {
      if (matched && missed) break;
      await openRow(list, id);
      const item = opened(page, id);
      await expect(item).toBeVisible();
      await expect(item.locator('[data-price-check]'), 'a store is picked').toHaveCount(0);
      if (await item.locator('[data-store-match]').count()) {
        await expect(item.locator('[data-store-match]')).toHaveText(`First match at ${STORE}. Check it is the one you want.`);
        if (!matched) await shot(page, `store-match-${vp[0]}`);
        matched += 1;
      } else if (await item.locator('[data-store-nomatch]').count()) {
        await expect(item.locator('[data-store-nomatch]')).toHaveText(`No price found at ${STORE} for this item. Your list uses the estimate.`);
        if (!missed) {
          await shot(page, `store-nomatch-${vp[0]}`);
          await item.locator('.fo-paid').fill('5'); await item.locator('.fo-paid').press('Tab');
          await expect(item.locator('[data-store-nomatch]')).toHaveText(`No price found at ${STORE} for this item.`);
        }
        missed += 1;
      }
      if (vp === PHONE) await page.locator('[data-shop-item-sheet] .sheet-done').click();
      else await rowOf(list, id).locator('.f-body').click();
    }
    expect([matched > 0, missed > 0]).toEqual([true, true]);
  });
}

test('3 · a lookup that fails says so, and the store is not picked', async ({ page }) => {
  await mockStore(page, (r) => r.fulfill({ status: 502, contentType: 'application/json', body: '{}' }));
  const list = await boot(page, PHONE);
  await pick(page, list);
  const sheet = page.locator('[data-shop-prices-sheet]');
  await expect(sheet).toContainText('Could not reach the store service just now. The estimate stands.');
  await expect(sheet.locator('[data-price-opt="typical"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(/had no prices/)).toHaveCount(0);
});
