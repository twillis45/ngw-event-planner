// ─── YOUR INVITE SAYS HOW IT WENT OUT (owner, 12/1/2026, iPad) ──────────────
// Guests & invite (?parts=new), 12 planned, 0 named, the invite out: the step
// read "Sent" beside "Replies 0 of 0". It now says what happened, from one
// reader (lib/guestPath inviteSentLabel): a shared link, the host's own mark,
// or "Sent to N" when named guests got it. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const AT = new Date().toISOString();
const BASE = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 12, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  name: 'Dana’s send-off', type: 'Retirement Party', invitesSentAt: AT,
};
const PLANS = [
  ['an old plan, no one named', { ...BASE, id: 'is-old', guests: [] }, 'Link shared'],
  ['the host marked it, no one named', { ...BASE, id: 'is-mark', guests: [], invitesSentVia: 'marked' }, 'You marked it sent'],
  ['two named guests got it', { ...BASE, id: 'is-sent', invitesSentVia: 'delivered', guests: [
    { id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com', invitedAt: AT, invitedVia: 'email' },
    { id: 'g2', name: 'Sam Ortiz', phone: '555-010-2211', invitedAt: AT, invitedVia: 'text' },
    { id: 'g3', name: 'Ann Cho', email: 'ann@example.com' }] }, 'Sent to 2'],
];

for (const [w, h] of [[390, 844], [1194, 834]]) {
  for (const [what, ev, says] of PLANS) {
    test(`${w}: ${what}: Your invite reads "${says}"`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript((e) => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      }, ev);
      await page.goto('?elegant=1&parts=new');
      await settled(page);
      await openSectionByName(page, PART_NAME.guests, { settle: 1200 });
      const step = page.locator('[data-step="invite"]').first();
      await expect(step).toContainText(says);
      await expect(step).not.toContainText(/^Your invite\s*Sent$/);
    });
  }
}
