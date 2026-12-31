// New Year's Eve at 8:30 PM (review of audit batch 2, round 2): a step at midnight is later tonight, not missed.
import { test, expect, goToStage, settled } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const EV = { id: 'e2e-nye', name: 'Test New Year', type: "New Year's Eve Party", date: '2026-12-31', startTime: '8:00 PM', startTimeSource: 'host', venue: 'Elm Court Hall', venueKind: 'venue', venueConfirmed: true,
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
for (const [name, q] of [['depth', '&neu=1'], ['flat', '&neu=0']]) {
  test(`midnight is not behind at 8:30 PM (${name})`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-31T20:30:00'));
    await bootNeu(page, EV, { query: q });
    await goToStage(page, 'The Day'); await settled(page);
    await expect(page.getByText('Midnight: the count', { exact: false }).first()).toBeAttached();
    const more = page.locator('[data-neu-live-more]').first();
    if (await more.count()) { await more.click(); await settled(page); }
    const late = await page.locator('.neu-more-row.is-late, .then-row.is-behind').allInnerTexts();
    expect(late.filter((t) => /(^|\D)(12|1):\d\d ?AM/i.test(t))).toEqual([]);
  });
}
