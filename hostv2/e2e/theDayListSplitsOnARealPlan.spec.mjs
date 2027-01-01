// 3.7 (audit batch 9): on a plan with an ordinary id, what is done at the party is not listed under "Before guests
// arrive". The first fix matched rows as `pbt-x-<step>` and passed only on a test plan whose id was "x".
import { test, expect, settled, goToStage } from './fixtures.mjs';

const party = { id: 'ev-k3j9q2', type: 'Anniversary', name: 'Twenty five', date: '2026-12-12', startTime: '18:00', startTimeSource: 'host',
  guestMode: 'count', guestCount: 20, venueKind: 'home', guests: [], vendors: [], budget: [], timeline: [] };

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`the day list splits by when each job is due at ${w}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-12T07:00:00'));
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    }, party);
    await page.goto('?elegant=1');
    await settled(page);
    await goToStage(page, 'The Day');
    await settled(page);
    const all = page.locator('[data-neu-day-list-all], [data-dayof-list-all]').first();
    if (await all.count()) await all.click();
    const heads = page.locator('[data-dayof-slot]');
    await expect(heads).toHaveText(['During', 'After']);
    // The rows in reading order, with each group's heading where it falls.
    const read = await page.locator('[data-dayof-slot], [data-dayof-item]').allInnerTexts();
    const at = (re) => read.findIndex((t) => re.test(t));
    expect(at(/^Pre-clean/)).toBeLessThan(at(/^During$/));
    expect(at(/Greet guests/)).toBeGreaterThan(at(/^During$/));
    expect(at(/Greet guests/)).toBeLessThan(at(/^After$/));
    expect(at(/Post-party reset/)).toBeGreaterThan(at(/^After$/));
  });
}
