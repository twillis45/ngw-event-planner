// ─── THE NEXT STEP ASKS THE KIND OF PLACE BEFORE THE PLACE (?neu=1; owner ruling 12/20/2026) ─────────────────────────────────────────
// A local birthday that knows only its town ("Anaheim") used to lead with "Pick the place in Anaheim." and a name field: the board asked
// for a place before it asked what KIND of place. Now the hero asks "Where is it?" with the Venue page's own keys (one VENUE_KINDS
// list), and the name field comes only after a kind is chosen. Made-up event; nothing is sent (the API is the e2e fake host).
// With HERO_KIND_SHOTS=<dir> and HERO_KIND_LABEL=<before|after> it also writes full-size PNGs (not a gate).
import { test, expect, settled, quietDateIn } from './fixtures.mjs';

const EV = { id: 'e2e-hk-town', recordKind: 'host_event', type: 'Birthday', name: 'Test Birthday', date: quietDateIn(40), startTime: '3:00 PM', guestMode: 'count',
  guestEstimate: 30, guestCountSource: 'host', totalBudget: 2400, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  venue: '', venueKind: '', venueCity: 'Anaheim', venueState: 'CA' };
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});
const boot = async (page, vp = { width: 390, height: 844 }, theme = 'dark') => {
  await page.setViewportSize(vp);
  await page.addInitScript(({ e, theme }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-theme', theme);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { e: EV, theme });
  await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15_000 });
};

test('a town and no kind: the hero asks the kind first, with the four keys, and no name field yet', async ({ page }) => {
  test.setTimeout(60000);
  await boot(page);
  await expect(page.locator('h2.ask').first()).toHaveText('Where is it?');
  await expect(page.locator('.editor-slot [data-vn-key]')).toHaveCount(4);   // home, venue, public place, and "A restaurant" (owner 12/29/2026)
  await expect(page.locator('.editor-slot [data-venue-field]')).toHaveCount(0);
  expect((await stored(page)).venueKind || '').toBe('');   // asked, never assumed
});

test('a kind tapped in the hero is kept, and then the place is asked', async ({ page }) => {
  test.setTimeout(60000);
  await boot(page);
  await page.locator('.editor-slot [data-vn-key="venue"]').first().click();
  await page.waitForTimeout(800);
  const e = await stored(page);
  expect([e.venueKind, e.venueConfirmed, e.venue || '']).toEqual(['venue', true, '']);
  await expect(page.locator('h2.ask').first()).toHaveText('Pick the place in Anaheim.');
  await expect(page.locator('.editor-slot [data-venue-field]').first()).toBeVisible();
  await expect(page.locator('.editor-slot [data-vn-key]')).toHaveCount(0);
});

const SHOTS = process.env.HERO_KIND_SHOTS;
if (SHOTS) {
  for (const [vn, vp] of [['390', { width: 390, height: 844 }], ['1440', { width: 1440, height: 900 }]]) {
    for (const scheme of ['light', 'dark']) {
      test(`shot ${vn} ${scheme}`, async ({ page }) => {
        test.setTimeout(60000);
        await boot(page, vp, scheme);
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${SHOTS}/${process.env.HERO_KIND_LABEL || 'x'}-${vn}-${scheme}.png`, fullPage: false });
      });
    }
  }
}
