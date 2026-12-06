// ─── THE NUDGE BUTTON WORKS ON AN IPAD IN LANDSCAPE (owner, iPad, 12/6/2026) ──
// "Not working in landscape": in the split Guests view, with a guest open in
// the right pane, the list pane's "Nudge the N you can reach" did nothing the
// host could see. Its sheet must open. Made-up names; nothing is sent.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const EV = {
  id: 'gk-nudge-land', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20',
  date: dateIn(6), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(0),
  invitesSentAt: '2026-11-20T15:00:00.000Z', vendors: [], budget: [], timeline: [],
  guests: ['Rosa Lane', 'Bo Reed', 'Ava Lane', 'Cy Moss'].map((name, i) => ({ id: 'g' + i, name, email: 'g' + i + '@example.com', invitedAt: '2026-11-20T15:00:00.000Z', rsvp: i === 0 ? 'Yes' : '' })),
};

for (const [w, h] of [[1194, 834], [1366, 1024]])
for (const opened of [false, true])
test(`${w}x${h}${opened ? ', a guest open' : ''}: the list pane's nudge opens its sheet`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  if (opened) { await page.getByText('Rosa Lane').first().click(); await page.waitForTimeout(500); }
  const act = page.locator('.gk .action .primary').first();
  await expect(act).toHaveText(/Nudge the 3 you can reach/);
  await act.click();
  await expect(page.getByRole('heading', { name: /Nudge the 3 you can reach/ })).toBeVisible({ timeout: 3000 });
});
