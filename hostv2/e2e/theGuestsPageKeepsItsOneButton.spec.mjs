// ─── THE GUESTS PAGE KEEPS ITS ONE BUTTON (12/3/2026) ───────────────────────
// A reply proves the invite went out (lib/invitesOut, F-10). A plan where
// guests replied by the shared link, with no send stamp, no per-guest record
// and no phone or email for those still out, lit Replies with nothing to nudge
// and showed no bottom button (UX_12: one action per screen). The whole list
// had the link, so the ones still out are the ones to reach: "Add how to reach
// them". Made-up names; nothing is sent.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'cust-one-button', name: 'Supper at ours', type: 'Dinner Party', date: '2099-12-31', startTime: '19:00',
  venue: 'The Willow Room', guestEstimate: 12, guestMode: 'list', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  rsvpDeadline: '2099-12-20', vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g2', name: 'Bo Reed', rsvp: 'Yes' },
    { id: 'g3', name: 'Cy Lane', rsvp: '' }, { id: 'g4', name: 'Di Moss', rsvp: '' },
  ],
};

test('replies by the link, no stamp, no one reachable: one bottom button, Add how to reach them', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit.locator('[data-path]')).toBeVisible({ timeout: 10_000 });
  await expect(kit.locator('[data-step][aria-current="step"]')).toHaveAttribute('data-step', 'replies');
  await expect(kit.locator('.action .primary')).toHaveCount(1);
  await expect(kit.locator('.action .primary')).toHaveText('Add how to reach them');
});
