// ─── ON THE DAY, A KIT SHEET CLEARS THE SIDEBAR (12/3/2026) ─────────────────
// Found by the Sending session: on The Day at 1194, "Send the day's details",
// opened from Updates and questions, sat at x=125, under the sidebar (its right
// edge is at 200). Measured: the kit draws the sheet's scrim inside its page
// (.view), and ".gk .tablet .view > *" caps every child of the page at 680px,
// the scrim included. A fixed scrim from x=0 that is 680px wide centers its
// 430px sheet at 340. The guests' photos sheet opens the same way.
//
// At 1194x834 and 1440x900, with and without ?parts=new, each sheet's left
// edge is at or past the sidebar's right edge. Made-up plan; the API is
// answered here (e2e-mock.invalid); nothing is sent.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'day-sheets';
const EV = {
  id: ID, name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(0), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(-3), invitesSentAt: '2026-11-24T15:00:00.000Z',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes', invitedAt: '2026-11-24T15:00:00.000Z', invitedVia: 'email' }],
};
const PHOTOS = [{ id: 'p1', status: 'pending' }, { id: 'p2', status: 'pending' }, { id: 'p3', status: 'approved' }];

const openUpdatesOnTheDay = async (page, q, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET'
    ? r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, photos: PHOTOS, guests: [], days: [], emails: [], limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } })
    : r.abort()));
  await page.addInitScript(([e, id]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, ID]);
  await page.goto(q);
  await settled(page);
  await page.getByRole('button', { name: 'The Day', exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.locator('.srail-row', { hasText: PART_NAME.guests }).first().click();
  await page.locator('[data-guests-kit] [data-step="updates"]').first().click();
  await expect(page.locator('[data-guests-kit="updates"]')).toBeVisible();
};

const edges = (page) => page.evaluate(() => {
  const rail = document.querySelector('nav.srail').getBoundingClientRect();
  const d = [...document.querySelectorAll('[role="dialog"]')].find((x) => x.offsetParent).getBoundingClientRect();
  return { sidebarRight: Math.round(rail.right), sheetLeft: Math.round(d.left), sheetRight: Math.round(d.right), viewport: innerWidth };
});

for (const [shell, q] of [['the default shell', '?elegant=1&guests=kit'], ['parts=new', '?elegant=1&guests=kit&parts=new']]) {
  for (const vp of [[1194, 834], [1440, 900]]) {
    for (const [name, open, label] of [
      ['Send the day’s details', '[data-send-details]', 'Send the day’s details'],
      ['Photos from guests', '[data-photos-waiting]', null],
    ]) {
      test(`${shell} at ${vp[0]}: on The Day, "${name}" opens clear of the sidebar`, async ({ page }) => {
        await openUpdatesOnTheDay(page, q, vp);
        await page.locator(open).first().click();
        const dialog = label ? page.getByRole('dialog', { name: label }) : page.getByRole('dialog').first();
        await expect(dialog).toBeVisible();
        await page.waitForTimeout(500);
        const e = await edges(page);
        expect(e.sheetLeft, JSON.stringify(e)).toBeGreaterThanOrEqual(e.sidebarRight);
        expect(e.sheetRight, JSON.stringify(e)).toBeLessThanOrEqual(e.viewport);
      });
    }
  }
}
