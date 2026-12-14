import { test } from '@playwright/test';
import { boot, pasteDrafts, KEPT4, withOptions, PHONE, NOCOUNT, REAL } from './flightsBuildKit.mjs';
const OUT = new URL('../review-artifacts/flights-build-score-2/', import.meta.url).pathname;
const OLD = 'http://127.0.0.1:4298/ngw-event-planner/hostv2/';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
for (const side of ['new', 'old']) test.describe(`p3 ${side}`, () => {
  if (side === 'old') test.use({ baseURL: OLD });
  test(`phone states ${side}`, async ({ page }) => {
    const mk = async (fn, name) => { const p = await page.context().newPage(); await p.clock.setFixedTime(new Date('2026-12-14T12:00:00-05:00')); const fl = await fn(p); await p.waitForTimeout(500); await p.screenshot({ path: OUT + `ph3-${side}-${name}.png`, fullPage: true }); await p.close(); };
    await mk(async (p) => { const fl = await boot(p, { ...PHONE, trip: withOptions([KEPT4[0]]) }); return fl; }, 'compare1');
    await mk(async (p) => { const fl = await boot(p, { ...PHONE, trip: withOptions([{ ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' }, KEPT4[1], KEPT4[2]]) }); return fl; }, 'expired');
    await mk(async (p) => { const fl = await boot(p, { ...PHONE, trip: withOptions(KEPT4) }); await fl.locator('[data-fare-row], .neu-fl-card').first().getByRole('button', { name: /Use this one/ }).click(); await p.waitForTimeout(300); return fl; }, 'choose');
    await mk(async (p) => { const fl = await boot(p, PHONE); await pasteDrafts(p, fl, NOCOUNT); return fl; }, 'nocount');
    await mk(async (p) => { const fl = await boot(p, PHONE); await pasteDrafts(p, fl, REAL); await fl.locator('[data-filters-toggle]').click().catch(() => {}); return fl; }, 'drafts-full');
    await mk(async (p) => { const fl = await boot(p, PHONE); await pasteDrafts(p, fl, REAL); await fl.getByRole('button', { name: /Keep this one/ }).first().click(); await p.waitForTimeout(300); return fl; }, 'keepone');
  });
});
