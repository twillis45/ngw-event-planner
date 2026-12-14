// Reviewer check 1 (12/14/2026): on every seeded row, each leg reads in time order left to right (the left time is the departure, the right time the arrival).
// 14 rows: Compare's four kept fares and the owner's ten-option Drafts paste, both legs, 1440x900.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, KEPT4, withOptions, DESKTOP } from './flightsBuildKit.mjs';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const legs = (page) => page.evaluate(() => [...document.querySelectorAll('[data-fare-row],[data-paste-draft]')].flatMap((row) => [...row.querySelectorAll('[data-route-leg]')].map((leg) => {
  const sr = leg.querySelector('.neu-fl-sr').textContent; const m = /(\d{1,2}:\d{2}[ap]) → (\d{1,2}:\d{2}[ap])/.exec(sr);
  const seen = [...leg.querySelectorAll('[data-route-time]')].sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x).map((e) => e.textContent.trim().replace(/ \+\d$/, ''));
  return { air: (row.querySelector('.neu-fl-air') || {}).textContent, dir: leg.getAttribute('data-route-leg'), dep: m && m[1], arr: m && m[2], seen }; })));
const check = async (page, open, min) => { await open(); const L = await legs(page); expect(L.length, 'legs measured').toBeGreaterThanOrEqual(min);
  const bad = L.filter((l) => l.seen[0] !== l.dep || l.seen[1] !== l.arr); expect(bad.map((b) => `${b.air} ${b.dir}: reads ${b.seen.join(' then ')}, flies ${b.dep} then ${b.arr}`), 'legs whose left-to-right times are not departure then arrival').toEqual([]); };
test('Compare: every leg reads departure then arrival, left to right', async ({ page }) => { await check(page, () => boot(page, { ...DESKTOP, trip: withOptions(KEPT4) }), 8); });
test('Drafts: every leg reads departure then arrival, left to right', async ({ page }) => { await check(page, async () => { const fl = await boot(page, DESKTOP); await pasteDrafts(page, fl); }, 16); });
