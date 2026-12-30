// EACH ANSWER ON NEXT STEP SAYS WHAT IT MEANS (owner 12/29/2026, on "A venue" beside "A public place": "difference between").
// The keys under "Where is it?" showed labels only, though VENUE_KINDS holds a line for each. It reads there, from that one list.
import { test, expect, settled, quietDateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { VENUE_KINDS } = await loadRootLib('venueFor.js', { bundle: true });
const EV = { id: 'e2e-next-choices', recordKind: 'host_event', type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '15:00', startTimeSource: 'host', guestMode: 'count',
  guestEstimate: 40, guestCount: 40, guestCountSource: 'host', totalBudget: 2400, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20',
  venue: '', venueKind: '', venueCity: 'Anytown', venueState: 'MD' };

for (const look of ['&neu=1', '']) for (const theme of ['light', 'dark']) for (const [width, height] of [[390, 844], [834, 1194], [1194, 834]]) {
  test(`${look ? 'the depth look' : 'classic'}, ${theme} ${width}x${height}: every answer to "Where is it?" carries its line, whole`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(([e, th]) => { sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-theme', th);
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
    await page.goto('?elegant=1' + look); await settled(page);
    const go = page.locator('[data-neu-calm-go]');
    if (await go.count()) await go.first().click();
    for (const k of VENUE_KINDS) {
      const key = look ? page.locator(`[data-vn-key="${k.value}"]:visible`).first() : page.locator('.kind-keys > button:visible', { hasText: k.sheetLabel }).first();
      await expect(key, k.value).toContainText(look ? k.label : k.sheetLabel, { timeout: 15_000 });
      await expect(key, k.value).toContainText(k.sub);
      // The line is whole inside its key, and the key keeps a full tap.
      const g = await key.evaluate((b, sub) => {
        const line = [...b.querySelectorAll('*')].find((x) => x.textContent === sub);
        const r = b.getBoundingClientRect(); const l = line.getBoundingClientRect();
        return { inside: l.left >= r.left - 0.5 && l.right <= r.right + 0.5 && l.top >= r.top - 0.5 && l.bottom <= r.bottom + 0.5, cut: line.scrollWidth > line.clientWidth + 1 && getComputedStyle(line).display !== 'inline', tall: r.height >= 44 };
      }, k.sub);
      expect(g, k.value).toEqual({ inside: true, cut: false, tall: true });
    }
    await page.screenshot({ path: `test-results/next-choices/${look ? 'neu' : 'classic'}-${theme}-${width}.png`, animations: 'disabled' });
  });
}
