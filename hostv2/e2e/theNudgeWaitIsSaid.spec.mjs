// ─── THE NUDGE'S WAIT IS SAID (owner OK 12/3/2026, recommendation 2a) ────────
// Everyone still out was nudged on Tuesday; today is Thursday; a nudge waits 3
// days. The Guests page had no bottom action. Now: "Nudged 4 on Tue. You can
// nudge again Fri.", a line and not a button, in the bottom bar on a phone and
// under the headline on an iPad (the pane's top bar keeps buttons only).
// Read from this browser only; nothing is sent. Made-up names, @example.com.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const sent = '2026-11-25T15:00:00.000Z', tue = '2026-12-01T15:00:00.000Z';
const g = (id, name, extra) => ({ id, name, email: id + '@example.com', invitedAt: sent, invitedVia: 'email', ...extra });
const EV = {
  id: 'nudge-wait', name: 'Supper at ours', type: 'Dinner Party', date: '2026-12-19', startTime: '19:00', venue: 'The Willow Room',
  guestMode: 'list', guestEstimate: 12, plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-12',
  invitesSentAt: sent, invitesSentVia: 'email', budget: [], vendors: [], timeline: [],
  guests: [g('g1', 'Ada Pine', { rsvp: 'Yes' }), ...['Bo Reed', 'Cy Lane', 'Di Moss', 'Ed Park'].map((n, i) => g('g' + (i + 2), n, { nudgedAt: tue, nudgedVia: 'email' }))],
};
const LINE = 'Nudged 4 on Tue. You can nudge again Fri.';

const open = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.clock.setFixedTime(new Date('2026-12-03T17:00:00Z'));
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
  return kit;
};

test('390: the wait sits where the button would, and is not a button', async ({ page }) => {
  const kit = await open(page, [390, 844]);
  await expect(kit.locator('.action [data-nudge-wait]')).toHaveText(LINE);
  await expect(kit.locator('.action .primary')).toHaveCount(0);
  await expect(kit.locator('[data-nudge-wait]').locator('xpath=ancestor-or-self::button')).toHaveCount(0);
});

test('1194: the wait sits under the headline, not in the top bar', async ({ page }) => {
  const kit = await open(page, [1194, 834]);
  const wait = kit.locator('[data-nudge-wait]');
  await expect(wait).toHaveText(LINE);
  await expect(wait.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " action ")]')).toHaveCount(0);
  const [head, line] = [await kit.locator('[data-section-headline]').boundingBox(), await wait.boundingBox()];
  expect(line.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  await expect(kit.locator('.action .primary')).toHaveCount(0);
});
