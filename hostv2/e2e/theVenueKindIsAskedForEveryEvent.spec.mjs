// ─── THE KIND OF PLACE IS ASKED FOR EVERY EVENT, AND NEVER ASSUMED (?neu=1; owner ruling 12/20/2026) ──────────────────────────────────
// A host may know the town and that it is a restaurant, or that it is a private home, without having picked the place. So the Venue
// page asks the type first, accepts it with the name still pending, and then asks where. Nothing is assumed home: an event that says
// nothing about its place keeps no kind on the record. Made-up event; nothing is sent (the API is the e2e fake host).
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const EV = { id: 'e2e-vk-none', recordKind: 'host_event', type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', guestMode: 'count',
  guestEstimate: 40, guestCountSource: 'host', totalBudget: 2400, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  venue: '', venueKind: '', venueCity: 'Anytown', venueState: 'MD' };
const seed = (page, ev) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, ev);
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});
const boot = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, EV);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
  await openSectionByName(page, 'Venue'); await page.waitForTimeout(800);
  await expect(page.locator('[data-vn-keys]:visible').first()).toBeVisible({ timeout: 15_000 });
};

test('nothing said about the place: the page asks the type, lights neither, and the place can be typed too', async ({ page }) => {
  test.setTimeout(60000);
  await boot(page);
  const keys = page.locator('[data-vn-key]:visible');
  await expect(keys).toHaveCount(4); // "A restaurant" is the fourth (owner 12/29/2026)
  for (const k of ['home', 'venue', 'public']) await expect(page.locator(`[data-vn-key="${k}"]:visible`).first()).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-venue-capture]:visible').first()).toBeVisible();
  await expect(page.locator('[data-vn-caption]')).toHaveCount(0);   // nothing selected: nothing under the keys
  expect((await stored(page)).venueKind || '').toBe('');
});

// A public place is stored as a venue she confirmed, marked public: the stored kinds stay home | venue.
for (const [kind, pressed] of [['venue', 'venue'], ['home', 'home'], ['public', 'public']]) {
  test(`a ${kind} said with the name still pending is kept, lit, and the place is asked next`, async ({ page }) => {
    test.setTimeout(60000);
    await boot(page);
    await page.locator(`[data-vn-key="${kind}"]:visible`).first().click();
    await page.waitForTimeout(800);
    const e = await stored(page);
    expect([e.venueKind, e.venueConfirmed, e.venue || '']).toEqual([kind === 'public' ? 'venue' : kind, true, '']);
    if (kind === 'public') expect(e.venuePublic).toBe(true);
    await expect(page.locator('[data-vn-caption]')).toHaveCount(1);   // the selected key's own line, from the same kind entry
    await expect(page.locator(`[data-vn-key="${pressed}"]:visible`).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-venue-capture]:visible').first()).toBeVisible();
    // Then the place is typed and saved: the kind she answered stays answered, and the question does not come back.
    const box = page.locator('[data-venue-capture]:visible input').first();
    await box.click(); await page.keyboard.type(kind === 'home' ? 'Our place' : kind === 'public' ? 'Griffith Park' : 'Maple Hall Event Center', { delay: 5 });
    await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(900);
    const after = await stored(page);
    expect([after.venueKind, after.venueConfirmed]).toEqual([kind === 'public' ? 'venue' : kind, true]);
    await expect(page.locator('[data-vn-keys]:visible')).toHaveCount(0);
  });
}
