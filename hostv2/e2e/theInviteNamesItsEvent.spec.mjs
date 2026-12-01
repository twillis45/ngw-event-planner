// ─── THE INVITE PAGE LETS HER NAME HER EVENT ────────────────────────────────
// Seen in the signed-in walk, 11/29/2026: a plan made through Create is named
// after its type ("Thanksgiving Hosting"), which the invite's gate rightly counts
// as no name yet (outwardReady.isPlaceholderName). The page said "The event's
// name: Missing", its button offered "Set where it is", and nothing on it could
// fix the name. Now the name is set right there, held to the same rule.
// Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'gk-nameit', name: 'Thanksgiving Hosting', type: 'Thanksgiving Hosting', createdAt: '2026-11-20', date: dateIn(20),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const savedName = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].name);

for (const [w, h] of [[390, 844], [1194, 834]])
test(`a plan named after its type is named on the invite page — ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await kit.locator('[data-step="invite"]').click();
  await expect(kit.locator('[data-gap="name"]')).toContainText('Missing');
  await kit.locator('[data-name-it-go]').click();
  const field = kit.getByRole('textbox', { name: 'The event’s name' });
  await expect(field).toBeFocused();
  await field.fill('Thanksgiving Hosting');                       // the type again: not a name
  await expect(kit.locator('[data-name-plain]')).toBeVisible();
  await field.fill('Thanksgiving at ours');
  await field.press('Enter');
  await expect.poll(() => savedName(page)).toBe('Thanksgiving at ours');
  await expect(kit.locator('[data-gap="name"]')).toHaveCount(0);
});
