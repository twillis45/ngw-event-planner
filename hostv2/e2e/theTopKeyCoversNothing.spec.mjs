// THE PAGE'S ONE ACTION LIES ON NOTHING (live preview 749311c5f, 12/28/2026): on Guests beside the sidebar the plates started 28px
// down and "Send your invite" (8-52px) lay over the top of "Updates and questions". Nothing a plate says starts under the key.
import { test, expect, settled, dateIn, sheetSettled, openSectionByName } from './fixtures.mjs';

const guests = Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Pine' + i, rsvp: 'Pending' }));
const EV = { id: 'e2e-top-key', name: 'Get-Together', type: 'Get-Together', date: dateIn(32), startTime: '18:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 24, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(20), invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests, vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], createdAt: '2026-10-01' };

for (const theme of ['light', 'dark']) for (const [width, height] of [[834, 1194], [1024, 768], [1194, 834], [1440, 900], [1920, 1080]]) {
  test(`Guests, ${theme} ${width}x${height}: the top key covers nothing the plates say`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-theme', th); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
    await page.goto('?elegant=1&neu=1'); await settled(page);
    const go = page.locator('[data-neu-calm-go]');
    if (await go.count()) await go.first().click();
    await openSectionByName(page, 'Guests'); await sheetSettled(page);
    await expect(page.locator('[data-gp-pane="updates"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.action [data-gp-key], .action [data-gp-nudge]')).toBeVisible();
    await page.waitForTimeout(600);
    const g = await page.evaluate(() => {
      const k = document.querySelector('.action [data-gp-key], .action [data-gp-nudge]').getBoundingClientRect();
      return [...document.querySelectorAll('[data-gp-pane="replies"], .neu-gp-up, [data-gp-pane="updates"] h2')].map((e) => { const r = e.getBoundingClientRect();
        const x = Math.min(k.right, r.right) - Math.max(k.left, r.left); const y = Math.min(k.bottom, r.bottom) - Math.max(k.top, r.top);
        return x > 0.5 && y > 0.5 ? (e.getAttribute('data-gp-pane') || e.className || e.textContent) + ' ' + Math.round(y) + 'px' : null; }).filter(Boolean);
    });
    await page.screenshot({ path: `test-results/top-key/${theme}-${width}.png`, animations: 'disabled' });
    expect(g).toEqual([]);
  });
}
