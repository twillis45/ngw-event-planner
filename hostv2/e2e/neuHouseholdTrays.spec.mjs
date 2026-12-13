// GI2/GI3/GI8 · Households as trays (?neu=1): guests who share a group sit together in one tray with its name over them, a "+1" is its own
// token next to the guest, and the empty ring left for each open seat is drawn. Plan WITH shared groups. Measured: tray membership and
// containment in the room, token size 44px+, no sideways scroll. Not red-proofed; mobile only.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const old = new Date(Date.now() - 4 * 86400000).toISOString();
const g = (n, name, rsvp, x = {}) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com', invitedAt: old, ...x });
const EV = { id: 'e2e-trays', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], invitesSentAt: old,
  guests: [g(1, 'Jordan Ellis', 'Yes', { group: 'Ellis', plusOne: '' }), g(2, 'Ellis Plus', 'Yes', { group: 'Ellis' }), g(3, 'Marcus Reed', 'Yes', { group: 'Reed household' }), g(4, 'Tasha Reed', 'Yes', { group: 'Reed household' }), g(5, 'Rae Wu', 'Yes'), g(6, 'Bo Kim', 'Pending')] };
test('households are trays; open seats are rings', async ({ page }) => {
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  const room = page.locator('[data-neu-g-room]');
  const trays = room.locator('[data-tray]');
  await expect(trays).toHaveCount(2);
  await expect(room.locator('[data-tray="Reed household"] .neu-g-traylab')).toHaveText('Reed household');
  await expect(room.locator('[data-tray="Reed household"] [data-tok]')).toHaveCount(2);
  await expect(room.locator('[data-tray="Ellis"] [data-tok]')).toHaveCount(2);
  const rb = await room.boundingBox();
  for (const t of await trays.all()) { const b = await t.boundingBox(); expect(b.x >= rb.x && b.x + b.width <= rb.x + rb.width, 'tray inside the room').toBe(true); }
  const toks = await room.locator('[data-tok] .neu-g-disc').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(Math.min(...toks)).toBeGreaterThanOrEqual(44);
  expect(await room.locator('.neu-g-seat').count(), 'an empty ring per open seat').toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
