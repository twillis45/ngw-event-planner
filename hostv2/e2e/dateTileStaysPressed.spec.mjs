// ─── THE DATE TILE STAYS PRESSED (?neu=1; owner, 12/19/2026: "date tile doesn't stay pressed after click") ───
// Before the fix the Date tile (a loose part, not a section row) never got `.on` / aria-current; Venue did. Same press, same rail.
import { test, expect, settled, dateIn } from './fixtures.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

const EV = { id: 'e2e-date-tile', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(40), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [] };
const boot = async (page, vp) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
};
const RAIL = '.srail .srail-g:has(.srail-prog) > .srail-row';
const lit = (page) => page.evaluate((S) => [...document.querySelectorAll(S)].filter((e) => e.getClientRects().length && (e.classList.contains('on') || e.getAttribute('aria-current') || e.getAttribute('aria-pressed') === 'true'))
  .map((e) => e.getAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-side-section')), RAIL);
const sheetTitle = (page) => page.evaluate(() => { const t = document.querySelector('#sheet-title'); return t && t.getClientRects().length ? t.textContent : null; });
for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }]) for (const key of ['date', 'venue']) {
  test('the rail: pressing ' + key + ' leaves its tile selected, ' + vp.width, async ({ page }) => {
    test.setTimeout(120000);
    await boot(page, vp);
    const n = await page.locator(RAIL).count();
    console.log('RAILTILES', n, JSON.stringify(await lit(page)));
    const tile = key === 'date' ? page.locator(RAIL + '[data-yp-part="datetime"]').first() : page.locator(RAIL + '[data-side-section="venue"]').first();
    const want = key === 'date' ? 'part:' + (await tile.getAttribute('data-yp-part')) : 'venue';
    await tile.click(); await page.waitForTimeout(900);
    expect(await lit(page), 'the pressed tile is the one selected tile, right after the press').toEqual([want]);
    await page.waitForTimeout(1500);
    expect(await lit(page), 'and it stays so while its page is open').toEqual([want]);
    expect(await tile.getAttribute('aria-current')).toBe('page');
    // The legend's "This one" line reads the same state (it was off for Date before the fix).
    expect(await page.locator('[data-plan-legend-state="here"]').count(), 'the legend counts the open Date page as This one').toBeGreaterThan(0);
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    await page.locator(RAIL + '[data-side-section="guests"]').first().click(); await page.waitForTimeout(800);
    expect(await lit(page), 'another tile takes the selection from it').toEqual(['guests']);
  });
}
