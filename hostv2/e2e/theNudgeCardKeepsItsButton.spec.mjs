// ─── THE NUDGE CARD KEEPS ITS BUTTON (owner, iPad, 12/6/2026: "Where's the CTA here?") ──
// Next step's card read "Nudge the 4 who haven't replied." with the guest-count
// stepper under it and no button: every guests card got the count editor. Now
// the card shows its "Nudge" button, which opens the nudge sheet. Made-up
// guests; every write is aborted, nothing is sent.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const SENT = new Date(Date.now() - 6 * 864e5).toISOString();
const EV = {
  id: 'nudge-card', name: 'Supper at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 20 * 864e5).toISOString(),
  date: dateIn(6), startTime: '18:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 7, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(0),
  invitesSentAt: SENT, vendors: [], budget: [], totalBudget: 600, timeline: [], rainPlan: 'Indoors', dietaryNoted: true,
  guests: ['Rosa Lane', 'Bo Reed', 'Ava Lane', 'Cy Moss', 'Di Park', 'Eli Ford', 'Fay Hart'].map((name, i) => ({
    id: 'g' + i, name, email: 'g' + i + '@example.com', invitedAt: SENT, rsvp: i < 2 ? 'Yes' : i === 2 ? 'No' : '' })),
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`the nudge card shows its button, not the count stepper — ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto('?elegant=1');
  await settled(page);
  const ask = page.getByText(/Nudge the 4 who haven.t replied/).first();
  await expect(ask).toBeVisible();
  await expect(page.getByRole('button', { name: /Fewer guests/ })).toHaveCount(0);
  const btn = page.getByRole('button', { name: /^Nudge/ }).first();
  await expect(btn).toBeVisible();
  await btn.click();
  await expect(page.getByRole('heading', { name: /Nudge the 4/ })).toBeVisible();
});
