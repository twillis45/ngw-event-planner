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

test('"Push the rest" holds the countdown at midnight and moves the other 12:00 AM step', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date('2026-12-31T20:30:00'));
  const ros = [{ id: 'a', time: '21:00', segment: 'Snacks out', owner: 'Host' },
    { id: 'c', time: '00:00', dayShift: 1, countdown: true, segment: 'Midnight: the count', owner: 'Host' },
    { id: 'd', time: '00:00', dayShift: 1, segment: 'Dessert', owner: 'Host' }];
  await bootNeu(page, { ...EV, ros, rosEdited: true }, { query: '&neu=1' });
  await goToStage(page, 'The Day'); await settled(page);
  await page.locator('[data-neu-stand-up]').click();
  await page.locator('[data-neu-board-push]').click();
  const times = () => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].ros.map((r) => [r.id, r.time])));
  await expect.poll(async () => (await times()).d).toBe('00:30');
  expect(await times()).toEqual({ a: '21:30', c: '00:00', d: '00:30' });
});
