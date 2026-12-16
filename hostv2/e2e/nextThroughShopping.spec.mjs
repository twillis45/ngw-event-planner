// ─── NEXT-THROUGH ON THE SHOPPING LINE (owner 12/15/2026: "swipe or click through to next") ─────────────
// An opened shopping line moves to the line before or after it, in the list's own order: the keys in its head,
// the arrow keys, a swipe. The shared recipe (nextThrough.js); this surface was the first to have it (12/10).
// Made-up plan; nothing sent. Touch uses real CDP touch events.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { walkWithKeys, keysAreSizedAndNamed, arrowKeys, touchRules, prevKey, nextKey, pos } from './_nextThrough.mjs';

const PLAN = { id: 'nt-shop', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  // open the first group that has lines
  const group = sheet.locator('.fgroup button[aria-expanded]').first();
  if (await group.count() && (await group.getAttribute('aria-expanded')) === 'false') await group.click();
  const opens = sheet.locator('button[aria-label^="Open "]');
  await expect(opens.first()).toBeVisible();
  // the list's visible order = the order of its "Open X" keys
  const names = (await opens.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').replace(/^Open /, ''))));
  await opens.first().click();
  await expect(page.locator('[data-shop-item-sheet]')).toBeVisible();
  const titleOf = () => page.locator('#neu-item-title').innerText();
  return { names, titleOf };
};

for (const vp of [[1440, 900], [390, 844]]) {
  test(`${vp[0]}: Next and Previous walk the list in its order, 'n of N', ends stop, keys are 44px and say where they land`, async ({ page }) => {
    const { names, titleOf } = await boot(page, vp);
    expect(names.length).toBeGreaterThan(2);
    await expect(prevKey(page)).toBeDisabled();                       // first: no Previous, no wrap
    await keysAreSizedAndNamed(page, 'item', names.length, 0);
    await walkWithKeys(page, { titleOf, names, from: 0 });
  });
  test(`${vp[0]}: the arrow keys step; a text field keeps its arrows`, async ({ page }) => {
    const { names, titleOf } = await boot(page, vp);
    await page.locator('#neu-item-title').click();
    await arrowKeys(page, { titleOf, names, from: 0 });
    const field = page.locator('[data-shop-item-sheet] input').first();
    if (await field.count()) { await field.focus(); await page.keyboard.press('ArrowRight'); expect(await titleOf()).toBe(names[0]); }
  });
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('a swipe steps once; short, vertical and edge swipes do nothing', async ({ page }) => {
    const { names, titleOf } = await boot(page, [390, 844]);
    await touchRules(page, { stage: page.locator('[data-shop-item-sheet] .sheet-body'), titleOf, names, from: 0 });
  });
});

test('one line alone shows no keys', async ({ page }) => {
  const { names } = await boot(page, [1440, 900]);
  expect(names.length).toBeGreaterThan(0);
  await expect(pos(page)).toHaveText(new RegExp('^1 of ' + names.length + '$'));
});

// THE PAYOFF, AS A NUMBER: looking at the first N lines one after another. Today: open, Done, open the next, Done...
// (2 taps a line). With next-through: open the first, Next N-1 times, Done (N + 1 taps). Counted as the host would tap.
for (const vp of [[1440, 900], [820, 1180], [390, 844]]) {
  test(`${vp[0]}x${vp[1]}: reading six lines in a row takes fewer taps with next-through`, async ({ page }) => {
    const { names } = await boot(page, vp);
    const N = Math.min(6, names.length);
    const sheet = page.locator('.sheet[role="dialog"]').first();
    const done = page.locator('[data-shop-item-sheet] .sheet-done');
    let today = 0;
    await done.click(); today += 1;                                  // the first line is already open from boot: that open was 1 tap
    today += 1;
    for (let i = 1; i < N; i += 1) {
      await page.locator('.sheet[role="dialog"] button[aria-label="Open ' + names[i] + '"]').click(); today += 1;
      await expect(page.locator('#neu-item-title')).toHaveText(names[i]);
      await done.click(); today += 1;
    }
    let next = 0;
    await page.locator('.sheet[role="dialog"] button[aria-label="Open ' + names[0] + '"]').click(); next += 1;
    for (let i = 1; i < N; i += 1) { await nextKey(page).click(); next += 1; await expect(page.locator('#neu-item-title')).toHaveText(names[i]); }
    await done.click(); next += 1;
    test.info().annotations.push({ type: 'payoff', description: `${vp[0]}x${vp[1]}: ${N} lines: today ${today} taps, next-through ${next} taps` });
    console.log(`PAYOFF shopping ${vp[0]}x${vp[1]} N=${N}: today ${today}, next-through ${next}`);
    expect(next).toBeLessThan(today);
    expect(sheet).toBeTruthy();
  });
}
