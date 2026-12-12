// ─── ROUND FOUR, PHONE: THE DOCK AND THE TOAST COVER NOTHING (?neu=1; independent measure of 36f63adc5, owner 12/12/2026) ──────────
// At the end of the scroll the last row of Your plan (the keys, the Pass row) and of The Day (its rows, then Reminders and Keep screen on)
// ends above the dock's top; and the toast after a step on After (AF2, AF4) does not sit over The money row, or over any text or control.
// Rectangles and hit tests, never a look. Made-up plans only (@example.com, 555 numbers).
import { test, expect, dateIn, goToStage } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';
import { AHEAD, dockClearance } from './phoneSweepKit.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const PHONES = [{ width: 390, height: 844 }, { width: 375, height: 667 }, { width: 360, height: 740 }];

// The last text or control of the board scrolled into view, and what the dock's top crosses. dockClearance scrolls the board's scroller.
const endClears = async (page, what) => {
  await page.evaluate(() => { const d = document.querySelector('[data-shell-tabs]'); if (d) d.classList.remove('is-away'); });
  await page.waitForTimeout(400);
  const out = await dockClearance(page);
  await page.waitForTimeout(400);
  // the scroll may have slid the dock away; bring it back as a scroll up would, then measure at rest
  await page.evaluate(() => { const d = document.querySelector('[data-shell-tabs]'); if (d) d.classList.remove('is-away'); });
  await page.waitForTimeout(400);
  const again = await dockClearance(page);
  if (process.env.R4SHOT) await page.screenshot({ path: process.env.R4SHOT + what.replace(/ /g, '-') + '.png' });
  console.log('DOCK ' + what + ' ' + JSON.stringify(again));
  expect(again, what + ': the dock covers nothing at the end of the scroll').toEqual([]);
  void out;
};

for (const vp of PHONES) {
  test('Your plan’s last keys and its Pass row end above the dock at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await page.locator('[data-neu-calm-go]').click();
    await page.locator('[data-shell-tab="plan"]').click();
    await expect(page.locator('.yp-row').first()).toBeVisible();
    await page.waitForTimeout(600);
    await endClears(page, 'plan ' + vp.width);
  });
  test('The Day’s rows, Reminders and Keep screen on end above the dock at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await bootDay(page, vp, { theme: 'dark' });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(600);
    await endClears(page, 'day ' + vp.width);
  });
}

// ── THE TOAST ON AFTER ──
const PAST = () => ({ id: 'e2e-r4-toast', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '(703) 555-0142' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '(703) 555-0143' }, { id: 'g3', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '(703) 555-0144' }],
  vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 420 }], timeline: [] });
// Everything the toast's box crosses: text, rows and controls outside the toast.
const underToast = (page) => page.evaluate(() => {
  const t = document.querySelector('.toast.on'); if (!t) return { none: true };
  const r = t.getBoundingClientRect();
  const hits = [...document.querySelectorAll('[data-after-money], button, a[href], input, textarea, p, h1, h2, h3, li, label')]
    .filter((e) => !t.contains(e) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[data-shell-tabs]'))
    // what of the box is on screen: cut by every scroller it sits in (a row scrolled past the board's end is not under the toast, it is below the fold)
    .map((e) => { const b = e.getBoundingClientRect(); let l = b.left, t2 = b.top, rr = b.right, bb = b.bottom; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const c = x.getBoundingClientRect(); l = Math.max(l, c.left); t2 = Math.max(t2, c.top); rr = Math.min(rr, c.right); bb = Math.min(bb, c.bottom); } } return { e, b: { left: l, top: t2, right: rr, bottom: bb, width: Math.max(0, rr - l) } }; })
    .filter(({ b }) => b.width > 0 && Math.min(b.right, r.right) - Math.max(b.left, r.left) > 2 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 2)
    .map(({ e }) => (e.hasAttribute('data-after-money') ? 'The money row' : (e.textContent || e.className).trim().slice(0, 24)));
  return { box: [Math.round(r.top), Math.round(r.bottom)], hits };
});

for (const vp of PHONES) for (const theme of ['dark', 'light']) test('the toast on After covers no row, text or control (AF2 and AF4) at ' + vp.width + 'x' + vp.height + ', ' + theme, async ({ page }) => {
  await boot(page, { vp, theme, plan: PAST() });
  await page.locator('[data-turnout-record]').click();                       // AF1 → AF2: a toast with Undo
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.toast.on')).toBeVisible();
  await page.waitForTimeout(500);
  const af2 = await underToast(page);
  console.log('TOAST AF2 ' + vp.width + ' ' + theme + ' ' + JSON.stringify(af2));
  expect(af2.hits, 'AF2: under the toast').toEqual([]);
  // and The money row, scrolled to, ends above the toast: the toast never stands between her and it
  const money = await page.locator('[data-after-money]').first().evaluate((m) => { m.scrollIntoView({ block: 'end' }); const t = document.querySelector('.toast.on'); return { m: m.getBoundingClientRect().bottom, t: t ? t.getBoundingClientRect().top : 1e9 }; });
  console.log('MONEY AF2 ' + JSON.stringify(money));
  expect(money.m, 'The money row, scrolled to, ends above the toast').toBeLessThanOrEqual(money.t);
  // AF4: step through thanks to the recap and publish it
  await page.locator('[data-thanks-all]').click();
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const af3 = await underToast(page);
  console.log('TOAST AF4 ' + vp.width + ' ' + theme + ' ' + JSON.stringify(af3));
  if (!af3.none) expect(af3.hits, 'AF4: under the toast').toEqual([]);
  await page.locator('[data-recap-publish]').click();
  await expect(page.locator('[data-after-neu][data-after-step="lesson"]')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const af5 = await underToast(page);
  console.log('TOAST AF4b ' + vp.width + ' ' + theme + ' ' + JSON.stringify(af5));
  if (!af5.none) expect(af5.hits, 'after the recap: under the toast').toEqual([]);
});
