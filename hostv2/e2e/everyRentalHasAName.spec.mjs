// ─── EVERY RENTAL ON THE INVITE HAS A NAME OF ITS OWN (owner, 12/2/2026) ─────
// "Invite has to pull better representation of choices." The guest's "Where
// would you rather stay?" showed four cards that each read "Airbnb listing".
// Your invite now holds the send until each rental has a name of its own
// (src/lib/stayNames.js), and the host names them right there. Red-proofed
// with the check removed in a temporary build.
import { test, expect, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const EVENT = {
  id: 'cust-stay-names', rsvpCode: 'stay-names-code-0001', name: 'The Okafor Reunion Weekend', type: 'Family Reunion',
  date: dateIn(30), startTime: '15:00', startTimeSource: 'host',
  venue: 'Lakeside Pavilion', venueAddress: '12 Shore Road', venueCity: 'Lake Placid', venueState: 'NY',
  guestMode: 'list', guestEstimate: 20, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(20),
  guests: [{ id: 'g1', name: 'Ada Okafor', email: 'ada@example.com' }], vendors: [], budget: [], timeline: [],
  lodgingOptions: [
    { id: 'lodge-a', url: 'https://www.airbnb.com/rooms/1001', label: 'Airbnb listing' },
    { id: 'lodge-b', url: 'https://www.airbnb.com/rooms/1002', label: 'Cottage by the lake' },
    { id: 'lodge-c', url: 'https://www.airbnb.com/rooms/1003', label: 'Airbnb listing' },
  ],
};

const openInvite = async (page, ev = EVENT) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await page.waitForFunction(() => (document.querySelector('.app')?.innerText || '').trim().length > 120, null, { timeout: 20_000 });
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit="guests"] .action .primary').click();
  const inv = page.locator('[data-guests-kit="invite"]');
  await expect(inv).toBeVisible({ timeout: 10_000 });
  return inv;
};

test('rentals named only “Airbnb listing” hold the send, and naming them here lets it go', async ({ page }) => {
  const inv = await openInvite(page);
  const row = inv.locator('[data-invite-check] [data-gap="stays"]');
  await expect(row).toHaveAttribute('data-ok', '0');
  await expect(row).toContainText('2 to name');
  // Fixed in its row (renders frame 2, 12/4/2026): Send is off until they are named.
  await expect(inv.locator('[data-open-send]')).toBeDisabled();
  await expect(inv.locator('[data-send-why]')).toHaveText('1 thing above before it can go out.');

  // The site's label, or another rental's name, is not a name of its own.
  const first = inv.locator('[data-stay-name="lodge-a"] input');
  await first.fill('Cottage by the lake');
  await expect(inv.locator('[data-stay-name="lodge-a"] [data-stay-plain]')).toBeVisible();
  await expect(inv.locator('[data-stay-name="lodge-a"]').getByRole('button', { name: 'Save' })).toBeDisabled();

  await first.fill('The Pine Street House');
  await inv.locator('[data-stay-name="lodge-a"]').getByRole('button', { name: 'Save' }).click();
  await expect(row).toContainText('1 to name');
  await expect(inv.locator('[data-open-send]')).toBeDisabled();
  await inv.locator('[data-stay-name="lodge-c"] input').fill('Hilltop Barn');
  await inv.locator('[data-stay-name="lodge-c"] input').press('Enter');

  await expect(inv.locator('[data-invite-check]')).toHaveCount(0);
  await expect(inv.locator('[data-open-send]')).toBeEnabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].lodgingOptions.map((o) => o.label));
  expect(saved).toEqual(['The Pine Street House', 'Cottage by the lake', 'Hilltop Barn']);
});

test('rentals that already have names of their own ask nothing', async ({ page }) => {
  const named = { ...EVENT, lodgingOptions: EVENT.lodgingOptions.map((o, i) => ({ ...o, label: ['North Cabin', 'Cottage by the lake', 'Hilltop Barn'][i] })) };
  const inv = await openInvite(page, named);
  await expect(inv.locator('[data-invite-check]')).toHaveCount(0);
  await expect(inv.locator('[data-open-send]')).toBeVisible();
});
