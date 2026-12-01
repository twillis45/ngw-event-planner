// ─── FRIENDS BRING THE SIDES ────────────────────────────────────────────────
//
// Owner, 11/18/2026: "Friendsgiving and like events need more traditional
// sides." Each traditional side is now its own line. Under the default potluck
// (the host makes the main) every side is a friend's dish: listed under
// Bringing, $0 to the host, and each one asks who is bringing it.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'e2e-sides', name: 'My Friendsgiving', type: 'Friendsgiving', date: dateIn(10), startTime: '16:00',
    venue: "Vida's", venueCity: 'Baltimore', venueState: 'MD', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
    guests: [], vendors: [], budget: [], timeline: [],
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, /Food, drinks & supplies/);
  await settled(page);
};

test('the potluck sides are friends\' dishes: under Bringing, each one asks who brings it', async ({ page }) => {
  await boot(page);
  // One food page (owner, 11/24/2026): Bringing is a section of it, not a tab.
  const bringing = page.locator('.sheet').last().locator('[data-food-section="bringing"]');
  await expect(bringing).toBeVisible();
  const sheet = page.locator('.sheet').last();
  await expect(sheet).toContainText('Your friends are bringing these dishes. You are buying the rest.');
  for (const dish of ['Green beans', 'Sweet potatoes', 'Mac and cheese', 'Cranberry sauce', 'Stuffing']) {
    await expect(sheet.locator('.fstat', { hasText: dish }).first()).toBeVisible();
  }
  await sheet.locator('.fstat', { hasText: 'Mac and cheese' }).first().click();
  const who = sheet.getByLabel(/Who is bringing/);
  await who.fill('Maya');
  await who.press('Enter');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodOwner || {}))
    .toEqual({ p_mac: 'Maya' });
});
