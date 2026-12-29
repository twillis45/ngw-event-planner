// ─── THE WHOLE DAY CAN BE CHANGED ON THE DAY (owner, 12/26/2026: "User should be able to move the tasks into diff timeslots") ──
// One list from the live day: tap a time to change it, drag (or arrow) to move, tick or untick, each with Undo.
// Moments before the one that is on fold under "Earlier". Nothing can be dragged on the live screen itself.
import { test, expect, settled, goToStage } from './fixtures.mjs';
import { bootDay, ROS, DONE_UP_TO } from './theDayParityFixture.mjs';

const ids = ROS.map((r) => r.id);
const stored = (page) => page.evaluate(() => {
  const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
  return { ids: (e.ros || []).map((r) => r.id), at: Object.fromEntries((e.ros || []).map((r) => [r.id, r.time])), done: Object.keys(e.rosDone || {}).filter((k) => e.rosDone[k]), doneAt: e.rosDoneAt || {} };
});
const reachable = async (loc) => { await loc.scrollIntoViewIfNeeded(); return loc.evaluate((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && (hit === el || el.contains(hit)); }); };
const undo = async (page) => { const u = page.locator('.toast.on .toast-undo'); await expect(u).toBeVisible(); expect(await reachable(u), 'Undo is under the finger, over the list').toBe(true); await u.click(); };

for (const vp of [{ n: 'phone', width: 390, height: 844 }, { n: 'iPad upright', width: 820, height: 1180 }]) {
  const open = async (page) => {
    await bootDay(page, vp);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day'); await settled(page);
    await expect(page.locator('[data-neu-vpd-grip]'), 'nothing to drag on the live screen').toHaveCount(0);
    await page.locator('[data-neu-day-whole]').click();
    await settled(page);
    return page.locator('[data-neu-whole-sheet]');
  };

  if (vp.n === 'phone') test('the list, phone: a moment’s name box takes at least half the sheet', async ({ page }) => {
    const sheet = await open(page);
    const width = (await sheet.boundingBox()).width;
    const narrow = await sheet.locator('[data-neu-vpd-row]').evaluateAll((els, half) => els.map((e) => e.getBoundingClientRect().width).filter((w) => w < half), width / 2);
    expect(narrow).toEqual([]);
  });

  test('the list, ' + vp.n + ': earlier moments fold, the one that is on is marked, and every key is a finger wide', async ({ page }) => {
    const sheet = await open(page);
    await expect(sheet.locator('[data-neu-vpd-row]')).toHaveCount(ROS.length - DONE_UP_TO);
    await expect(sheet.locator('[data-neu-vpd-earlier]')).toContainText('Earlier');
    await expect(sheet.locator('[data-neu-vpd-time="' + ids[DONE_UP_TO] + '"]')).toContainText('On now');
    await expect(sheet).toContainText('Tap a time to change it, or drag to move.');
    await sheet.locator('[data-neu-vpd-earlier]').click();
    await expect(sheet.locator('[data-neu-vpd-row]')).toHaveCount(ROS.length);
    for (const k of ['[data-neu-vpd-tick]', '[data-neu-vpd-time]', '[data-neu-vpd-grip]']) {
      const b = await sheet.locator(k).nth(DONE_UP_TO + 1).boundingBox();
      expect(Math.min(b.width, b.height), k).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test('the earlier group, ' + vp.n + ': it stands apart from what is on now, folded or open', async ({ page }) => {
    const sheet = await open(page);
    const earlier = sheet.locator('[data-neu-vpd-earlier]');
    const gaps = () => sheet.evaluate((root, at) => {
      const r = (el) => el.getBoundingClientRect();
      const lines = [...root.querySelectorAll('.neu-vpd-line')];
      const i = lines.findIndex((l) => l.querySelector('[data-neu-vpd-tick="' + at + '"]'));
      const above = i > 0 ? lines[i - 1] : root.querySelector('[data-neu-vpd-earlier]');
      return { apart: r(lines[i]).top - r(above).bottom, between: r(lines[i + 2]).top - r(lines[i + 1]).bottom };
    }, ids[DONE_UP_TO]);
    expect(await earlier.evaluate((el) => getComputedStyle(el).boxShadow), 'Earlier is its own key').not.toBe('none');
    for (const state of ['folded', 'open']) {
      const g = await gaps();
      expect(g.apart, state + ': the gap before the moment on now').toBeGreaterThanOrEqual(g.between * 2);
      if (state === 'folded') await earlier.click();
    }
  });

  test('a time, ' + vp.n + ': tap it, choose another, and Undo puts it back', async ({ page }) => {
    const sheet = await open(page);
    const id = ids[DONE_UP_TO + 2];
    await sheet.locator('[data-neu-vpd-time="' + id + '"]').click();
    await sheet.locator('input[type="time"][data-neu-vpd-edit="' + id + '"]').fill('17:05');
    await expect.poll(async () => (await stored(page)).at[id]).toBe('17:05');
    expect((await stored(page)).ids).toEqual(ids);
    await undo(page);
    await expect.poll(async () => (await stored(page)).at[id]).toBe(ROS[DONE_UP_TO + 2].time);
  });

  test('a moment, ' + vp.n + ': drag its grip down two, take that back, then nudge it with the arrow key', async ({ page }) => {
    const sheet = await open(page);
    const from = ids[DONE_UP_TO + 1], to = ids[DONE_UP_TO + 3];
    const g = await sheet.locator('[data-neu-vpd-grip="' + from + '"]').boundingBox();
    const t = await sheet.locator('[data-neu-vpd-grip="' + to + '"]').boundingBox();
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 8 }); await page.mouse.up();
    await expect.poll(async () => (await stored(page)).ids.indexOf(from)).toBe(DONE_UP_TO + 3);
    expect((await stored(page)).ids.slice().sort()).toEqual(ids.slice().sort());
    await undo(page);
    await expect.poll(async () => (await stored(page)).ids).toEqual(ids);
    await sheet.locator('[data-neu-vpd-grip="' + from + '"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(async () => (await stored(page)).ids.indexOf(from)).toBe(DONE_UP_TO + 2);
  });

  test('a tick, ' + vp.n + ': marks that moment with its time, Undo takes it back, and a done one can be opened again', async ({ page }) => {
    const sheet = await open(page);
    const id = ids[DONE_UP_TO + 3];
    const tick = sheet.locator('[data-neu-vpd-tick="' + id + '"]');
    await tick.click();
    await expect.poll(async () => (await stored(page)).done).toContain(id);
    expect((await stored(page)).doneAt[id]).toBeTruthy();
    // the state is in the key's name: it is a done mark, not a chosen key, so it takes no selected ring (owner 12/29/2026)
    await expect(tick).toHaveAttribute('aria-label', /^Done: /);
    const mark = await tick.evaluate((el) => ({ ring: getComputedStyle(el).boxShadow, round: getComputedStyle(el.querySelector('.neu-vpd-mark') || el).borderRadius, done: !!el.querySelector('.neu-light.is-done') }));
    expect(mark, 'a round done mark, no square ring or glow around it').toEqual({ ring: 'none', round: '50%', done: true });
    // done is told by shape, not by color alone: the ticked mark carries the family's check, an unticked one none (owner 12/29/2026)
    const check = (el) => el.evaluate((n) => { const a = getComputedStyle(n, '::after'); return a.content !== 'none' && (a.maskImage || a.webkitMaskImage).startsWith('url('); });
    expect(await check(tick.locator('.neu-vpd-mark')), 'the ticked row shows the check').toBe(true);
    const size = await tick.locator('.neu-vpd-mark').evaluate((n) => ({ dome: getComputedStyle(n.querySelector('.neu-light')).width, check: getComputedStyle(n, '::after').width, token: getComputedStyle(n).getPropertyValue('--neu-dot-check-size').trim() }));
    expect([size.dome, size.check]).toEqual([size.token, size.token]);
    expect(await check(sheet.locator('[data-neu-vpd-tick="' + ids[DONE_UP_TO + 4] + '"] .neu-vpd-mark')), 'an open row shows none').toBe(false);
    await undo(page);
    await expect.poll(async () => (await stored(page)).done).not.toContain(id);
    await expect(tick).toHaveAttribute('aria-label', /^Not done yet: /);
    await sheet.locator('[data-neu-vpd-earlier]').click();
    await sheet.locator('[data-neu-vpd-tick="' + ids[0] + '"]').click();
    await expect.poll(async () => (await stored(page)).done).not.toContain(ids[0]);
    await undo(page);
    await expect.poll(async () => (await stored(page)).done).toContain(ids[0]);
  });
}
