// ─── LODGING STEP 2 (GO LOOK): THE PASTE IS IN THE FIRST SCREEN AT 390, AND THE WIDE RIGHT COLUMN IS NOT EMPTY (re-score 12/15/2026, items A, L1) ──────
// Board LD1 draws the doors and "Paste what I copied" together in the first screen at 390. Built, the venue line and the venue-address notice sat above
// the doors, so the paste field ended at y 931 of an 844 screen. And at 1440 the right column held the venue line and an empty "Nothing yet" note,
// then nothing down the page, while the needs list sat under the left column. This MEASURES, in a real browser, dark and light:
//   at 390x844 and 820x1180 (one column): the doors, the paste field and its key are all inside the first screen; the venue notice and the venue
//     key are still on the page (moved below the paste, not removed: it is a real warning), after the paste in reading order
//   at 1440x900 and 1180x820 (two columns): the venue notice and the needs list are in the right column, and the right column's last
//     content reaches within 160px of the left column's last content (no blank tail down the page)
import { test, expect } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';

const START = dateIn(120);
const BASE = { id: 'e2e-lr2-first', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  lodgingMustHaves: ['hottub', 'bigtable', 'laundry', 'parking', 'stepfree', 'kids'] };
const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-theme', th); if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1'); }, [BASE, theme]);
  await page.goto('./?demo=lodging&neu=1&theme=' + theme);
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(500);
};
const box = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }, sel);

for (const theme of ['dark', 'light']) {
  for (const [name, w, h] of [['390x844', 390, 844], ['820x1180', 820, 1180]]) {
    test(`Go look ${name} ${theme}: doors, paste field and its key are in the first screen; the venue notice is kept, below them`, async ({ page }) => {
      await boot(page, w, h, theme);
      const door = await box(page, '.lc-doors a'); const paste = await box(page, 'textarea.lc-field'); const key = await box(page, '.neu-find .neu-key');
      expect(door && paste && key, 'doors, paste field and key exist').toBeTruthy();
      expect(door.bottom, 'the doors end inside the first screen').toBeLessThanOrEqual(h);
      expect(paste.bottom, 'the paste field ends inside the first screen').toBeLessThanOrEqual(h);
      expect(key.bottom, 'the paste key ends inside the first screen').toBeLessThanOrEqual(h);
      const notice = await box(page, '.lc-venuegap'); const venueKey = await box(page, '.lc-venuegap [data-lc-key]');
      expect(notice, 'the venue notice is still on the page').toBeTruthy(); expect(venueKey, 'and its key').toBeTruthy();
      expect(notice.top, 'after the paste in reading order').toBeGreaterThanOrEqual(key.bottom - 1);
    });
  }
  for (const [name, w, h] of [['1440x900', 1440, 900], ['1180x820', 1180, 820]]) {
    test(`Go look ${name} ${theme}: the needs list fills the right column under what you brought back`, async ({ page }) => {
      await boot(page, w, h, theme);
      const back = await box(page, '.neu-find-back'); const needs = await box(page, '[data-find-needs]'); const key = await box(page, '.neu-find .neu-key');
      const doors = await box(page, '.lc-doors');
      expect(back && needs && key && doors, 'parts exist').toBeTruthy();
      expect(needs.left, 'the needs list is in the right column').toBeGreaterThanOrEqual(doors.right);
      const notice = await box(page, '.lc-venuegap'); expect(notice, 'the venue notice is on the page').toBeTruthy();
      expect(notice.left, 'the venue notice is in the right column too, so the doors and paste sit higher').toBeGreaterThanOrEqual(doors.right);
      expect(needs.top, 'under what you brought back').toBeGreaterThanOrEqual(back.top);
      const tail = key.bottom - Math.max(back.bottom, needs.bottom);
      expect(tail, 'the right column ends within 160px of the left column (no blank tail)').toBeLessThanOrEqual(160);
    });
  }
}
