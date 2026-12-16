// ─── NEXT-THROUGH ON A CALENDAR STEP (owner 12/15/2026) ─────────────────────────────────────────────
// Open a step from the Calendar's Today list (Late, Today or Rest of this week) and move to the one before or after it
// in that same group, without closing the sheet: the keys by its name, the arrows, a swipe. The shared recipe (nextThrough.js).
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { walkWithKeys, keysAreSizedAndNamed, arrowKeys, touchRules, prevKey } from './_nextThrough.mjs';

const EV = {
  id: 'nt-cal', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a', task: 'Borrow the chairs', leadDays: -28 },
    { id: 'b', task: 'Buy the candles', leadDays: -28 },
    { id: 'c', task: 'Iron the tablecloth', leadDays: -27 },
    { id: 'd', task: 'Polish the silver', leadDays: -27 },
  ],
};

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', 'today');
  }, EV);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const rows = page.locator('[data-calendar] [data-today-group="week"] .cal-open');
  await expect(rows.first()).toBeVisible();
  const names = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  expect(names.length).toBe(4);
  await rows.first().click();
  const titleOf = () => page.locator('[data-cal-step] [data-sib-heading], .cal-stepsheet [data-sib-heading]').first().innerText();
  await expect.poll(titleOf).toBe(names[0]);
  return { names, titleOf };
};

// The Today list is the phone and iPad look; from the laptop width the Calendar is the month and its rail (rows there open a step alone, no list yet).
for (const vp of [[820, 1180], [390, 844]]) {
  test(`${vp[0]}: Next and Previous walk the group in its order; ends stop; keys 44px and named`, async ({ page }) => {
    const { names, titleOf } = await boot(page, vp);
    await expect(prevKey(page)).toBeDisabled();
    await keysAreSizedAndNamed(page, 'step', names.length, 0);
    await walkWithKeys(page, { titleOf, names, from: 0 });
  });
  test(`${vp[0]}: arrow keys step`, async ({ page }) => {
    const { names, titleOf } = await boot(page, vp);
    await arrowKeys(page, { titleOf, names, from: 0 });
  });
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('a swipe steps once; short, vertical and edge swipes do nothing', async ({ page }) => {
    const { names, titleOf } = await boot(page, [390, 844]);
    await touchRules(page, { stage: page.locator('.cal-stepsheet [data-sib-stage]'), titleOf, names, from: 0 });
  });
});
