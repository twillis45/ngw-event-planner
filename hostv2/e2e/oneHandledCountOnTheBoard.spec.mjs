// ─── ONE HANDLED COUNT ON THE BOARD (owner's phone, 12/6/2026) ─────────────────
// The owner's winter cookout, 390 dark, Next step: the ribbon read "All 8
// handled" and, directly under the headline, "1 more handled since you were
// here · 7 of 8 now". Two counts of the same plan parts on one screen. The
// "since you were here" line kept a COPY of the count taken once at mount; when
// the plan moved after it, the ribbon followed and the line did not. Every
// "N of M" now reads the one reader (planParts), live, and the baseline the
// next visit counts from is that same reader's count.
//
// Reproduced with a made-up plan: a return (a snapshot three hours old), then the
// rain backup added from another tab, which the board adopts while it is open
// (the same path as an edit arriving from another device). Every request that is
// not a GET is aborted. Self-pinned: 390x844, dark.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'one-count', name: 'Winter Cookout', type: 'The Cookout', createdAt: dateIn(-30), date: dateIn(6),
  startTime: '13:00', startTimeSource: 'host', venue: 'Our place', venueAddress: '12 Oak St, Springfield, VA 22150',
  venueCity: 'Springfield, VA', venueKind: 'home', guestMode: 'list', guestCount: 20, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Sam Lee', email: 'sam@example.com', phone: '555-0142', rsvp: 'Yes' }],
  totalBudget: 5000, budget: [], vendors: [], timeline: [],
};
const SNAP = 'ngw-return-snap-' + EV.id;

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'dark' });

test('the "since you were here" count is the ribbon’s count, and stays it', async ({ page, context }, testInfo) => {
  await context.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript(({ e, key }) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    // Her last visit, three hours ago, saw 3 of the 7 parts handled.
    localStorage.setItem(key, JSON.stringify({ seenAt: Date.now() - 3 * 3600e3, phase: 'pre_event', ready: { done: 3, total: 7 } }));
  }, { e: EV, key: SNAP });
  await page.goto('?elegant=1');
  await settled(page);
  const ribbon = page.locator('[data-pp-line]').first();
  const since = page.locator('.returnbeat').first();
  // PREMISE: a return, one more handled than last time, both counts agreeing.
  await expect(ribbon).toContainText('4 of 7 handled');
  await expect(since).toHaveText(/1 more handled since you were here · 4 of 7 now/);
  await page.screenshot({ path: testInfo.outputPath('one-count-390-dark-at-load.png') });

  // The rain backup is added in another tab; this board adopts it while open.
  const other = await context.newPage();
  await other.goto('catfish-hero.png');
  await other.evaluate(() => {
    const evs = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    evs[0] = { ...evs[0], rainPlan: 'Move it into the garage' };
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs));
  });
  await other.close();
  await expect(ribbon).toContainText('5 of 7 handled');

  // ONE COUNT: the line under the headline says the ribbon's number, and the
  // delta is counted from what she saw last time (3), not from the mount.
  await expect(since).toHaveText(/2 more handled since you were here · 5 of 7 now/);
  const counts = async () => (await page.locator('body').innerText()).match(/\b\d+ of \d+(?= (?:handled|now|parts))/g) || [];
  expect(new Set(await counts()), 'every "N of M" on the board is one count').toEqual(new Set(['5 of 7']));
  await page.screenshot({ path: testInfo.outputPath('one-count-390-dark-after-change.png') });

  // The next visit counts from the number she saw, read by the ribbon's reader.
  const snap = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SNAP);
  expect(snap.ready).toEqual({ done: 5, total: 7 });
});
