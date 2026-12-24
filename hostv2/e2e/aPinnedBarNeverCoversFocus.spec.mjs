// ─── A BAR PINNED OVER A PAGE'S ROWS NEVER COVERS THE ROW THE KEYBOARD IS ON (WCAG 2.4.11 Focus Not Obscured; L2 review of 917595bc9, the class of theMorningIsRebuilt's ring cells) ───
// Four bottom-pinned bars: the morning's lit key (390), the Flights Keep bar (an iPad held upright, 720 to 1023), the compare panel's bottom sheet (same widths) and
// After's one button (guestsKitSkin .gk-stage .action). Each registers with coveredByBar.js; this focuses the control that sits under it as the page first draws, the way Tab does, and measures that the
// control's box and the bar's box do not overlap. Short viewports, so the bar really sits over the end of the rows.
import { test, expect, goToStage, settled, dateIn } from './fixtures.mjs';
import { bootMorning } from './theMorningFixture.mjs';
import { boot as bootFlights, pasteDrafts, withOptions, KEPT4 } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

// reach the control with a real Tab (the page scrolls to it the way a keyboard user's does), then say how far it overlaps each pinned bar on screen: [] when none.
// The key before it in tab order is focused first, then Tab is pressed; if Tab does not land on the control the cell fails rather than falling back to .focus().
const overlaps = async (page, control) => {
  const before = await control.evaluate((el) => {
    const tabbable = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')].filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length && !e.closest('[inert]'));
    const i = tabbable.indexOf(el);
    if (i < 1) return false;
    tabbable[i - 1].focus({ preventScroll: true });
    return true;
  });
  expect(before, 'premise: a key comes before the control in tab order').toBe(true);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(400);
  expect(await control.evaluate((el) => document.activeElement === el), 'Tab lands on the control').toBe(true);
  return control.evaluate((el) => {
    const a = el.getBoundingClientRect();
    return [...document.querySelectorAll('[data-covers-bar]')].filter((b) => b.getClientRects().length && !b.contains(el)).map((b) => b.getBoundingClientRect())
      .filter((r) => a.bottom > r.top + 1 && a.top < r.bottom - 1 && a.right > r.left + 1 && a.left < r.right - 1).map((r) => 'control ' + Math.round(a.top) + '-' + Math.round(a.bottom) + ' under bar ' + Math.round(r.top) + '-' + Math.round(r.bottom));
  });
};
// the first control of the bar's page that sits under the bar as the page first draws (the one Tab would reach with the bar over it)
const underBar = async (page) => {
  const found = await page.evaluate(() => {
    document.querySelectorAll('[data-l2-under]').forEach((e) => e.removeAttribute('data-l2-under'));
    const bar = [...document.querySelectorAll('[data-covers-bar]')].find((b) => b.getClientRects().length);
    if (!bar) return false;
    const r = bar.getBoundingClientRect();
    const hit = [...bar.parentElement.querySelectorAll('button, a[href], input, select, textarea')].find((e) => !bar.contains(e) && !e.disabled && e.getClientRects().length && (() => { const a = e.getBoundingClientRect(); return a.bottom > r.top + 1 && a.top < r.bottom - 1 && a.right > r.left + 1 && a.left < r.right - 1; })());
    if (hit) hit.setAttribute('data-l2-under', '');
    return !!hit;
  });
  expect(found, 'premise: a control sits under the pinned bar before it is focused').toBe(true);
  return page.locator('[data-l2-under]');
};
const pinned = (page) => page.evaluate(() => [...document.querySelectorAll('[data-covers-bar]')].filter((b) => b.getClientRects().length).map((b) => getComputedStyle(b).position).join());

test('the morning: the row under the key, reached with a real Tab, is clear of the lit key at 390', async ({ page }) => {
  await bootMorning(page, { width: 390, height: 560 }, { theme: 'dark' }); await goToStage(page, 'The Day'); await settled(page); await page.waitForTimeout(500);
  expect(await pinned(page), 'premise: the lit key registered as a pinned bar').toBe('sticky');
  const rowsLoc = page.locator('[data-neu-day-morning] [data-dayof-item]');
  expect(await overlaps(page, await underBar(page)), 'the row under the key').toEqual([]);
});

test('Flights drafts: the fare under the Keep bar, reached with a real Tab, is clear of the Keep bar on an iPad held upright', async ({ page }) => {
  const fl = await bootFlights(page, { w: 820, h: 560 }); await pasteDrafts(page, fl);
  expect(await pinned(page), 'premise: the Keep bar registered as a pinned bar').toContain('sticky');
  expect(await overlaps(page, await underBar(page)), 'the fare under the Keep bar').toEqual([]);
});

test('Flights compare: the fare under the panel sheet, reached with a real Tab, is clear of the panel sheet along the bottom (720 to 1023)', async ({ page }) => {
  const fl = await bootFlights(page, { w: 820, h: 520, trip: withOptions(KEPT4) });
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  expect(await pinned(page), 'premise: the panel registered as a pinned bar').toContain('sticky');
  expect(await overlaps(page, await underBar(page)), 'the fare under the panel sheet').toEqual([]);
});

test('After: the control under its one button, reached with a real Tab, is clear of it', async ({ page }) => {
  const ev = { id: 'e2e-after-cover', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall',
    venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', totalBudget: 1200,
    guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com' }, { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }],
    vendors: [], budget: [{ id: 'b1', category: 'Food', amount: 300, paid: true }], timeline: [] };
  await page.setViewportSize({ width: 390, height: 520 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&parts=new'); await settled(page);
  await expect(page.locator('[data-after-page] [data-part-action]')).toHaveCount(1, { timeout: 15_000 });
  expect(await pinned(page), 'premise: the step button registered as a pinned bar').toBe('sticky');
  expect(await overlaps(page, await underBar(page)), 'the control under the step button').toEqual([]);
});
