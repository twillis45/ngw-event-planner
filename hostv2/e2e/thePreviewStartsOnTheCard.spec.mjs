// ─── THE PREVIEW STARTS ON THE CARD (coordinator, 12/4/2026: on live .7 at 390
// the Your invite preview showed a dark strip ~15px tall above the cream card)
// ─────────────────────────────────────────────────────────────────────────────
// In the framed guest page (?invite-preview), the first painted row is the
// card's own background, at every width and in every kind of look: today's
// cream, a light palette, a dark paper, and a paper card.
// Made-up names only; nothing leaves the browser (every non-GET is aborted).
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EVENT = (inviteStyle) => ({
  id: 'cust-preview-top', rsvpCode: 'preview-top-code-0000001', name: 'Sample Spring Dinner', type: 'Dinner',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Example', guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [], inviteStyle,
});

for (const style of ['', 'cloud-clay', 'midnight-gold:4', 'plum-suede', 'ivory-paper']) {
  test(`the preview's first row is the card (${style || 'today’s cream'})`, async ({ page }) => {
    await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EVENT(style));
    await page.goto('?open=invite');
    await settled(page);
    const frame = page.frameLocator('[data-preview-frame] [data-invite-preview]').first();
    await expect(frame.locator('.inv2-sheet')).toBeVisible({ timeout: 15_000 });
    const top = await frame.locator('body').evaluate(() => {
      const sheet = document.querySelector('.inv2-sheet');
      const r = sheet.getBoundingClientRect();
      const hit = document.elementFromPoint(Math.round(innerWidth / 2), 0);
      return { sheetTop: r.top, onCard: !!(hit && hit.closest('.inv2-sheet')), hit: hit ? hit.className : null };
    });
    expect(top.sheetTop, 'the card starts at the frame’s top edge').toBeLessThanOrEqual(0);
    expect(top.onCard, `the first row is the card, not ${top.hit}`).toBe(true);
  });
}
