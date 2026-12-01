// ─── "ADD HOW TO REACH THEM" OPENS THE GUEST (live-check session, 11/29/2026,
// on bbf8c94b) ──────────────────────────────────────────────────────────────
// After "I already sent it another way", Replies offered "Add how to reach
// them" for guests with no email or phone. Pressing it threw ("reading 'id'")
// and opened nothing: the press read the nudge list, which is empty when the
// invite went out with no per-guest record. Now it opens the first guest the
// button counted (a sheet at 390, the detail pane at 1194), cursor in Phone.
// Made-up plan.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = { id: 'gk-reach', name: 'Pie night', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18),
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), vendors: [], budget: [], timeline: [],
  invitesSentAt: new Date().toISOString(),
  guests: [{ id: 'g1', name: 'Rosa Lane', rsvp: 'Yes' }, { id: 'g2', name: 'Theo Park' }, { id: 'g3', name: 'Ida Moss' }] };

for (const width of [390, 1194]) {
  test(`at ${width}, the button opens the first guest it counted, cursor in Phone`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width > 1000 ? 834 : 844 });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1&guests=kit');
    await settled(page);
    await openSectionByName(page, 'Guests', { settle: 700 });
    const kit = page.locator('[data-guests-kit]');
    await kit.getByRole('button', { name: 'Add how to reach them' }).first().click();
    await expect(page.getByRole('heading', { name: 'Theo Park' })).toBeVisible();
    await expect(page.locator('input[aria-label="Phone"]')).toBeFocused();
    expect(errors).toEqual([]);
  });
}
