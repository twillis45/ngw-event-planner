import { test } from '@playwright/test';
import fs from 'fs';
import { boot, pasteDrafts, PHONE, NOCOUNT, REAL } from './flightsBuildKit.mjs';
const OLD = 'http://127.0.0.1:4298/ngw-event-planner/hostv2/';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const OUT = new URL('../review-artifacts/flights-build-score-2/phone-heights.json', import.meta.url).pathname; const J = {};
for (const side of ['new', 'old']) test.describe(`p4 ${side}`, () => {
  if (side === 'old') test.use({ baseURL: OLD });
  test(`heights ${side}`, async ({ page }) => {
    for (const [name, text] of [['nocount', NOCOUNT], ['real', REAL]]) {
      const p = await page.context().newPage(); await p.clock.setFixedTime(new Date('2026-12-14T12:00:00-05:00')); const fl = await boot(p, PHONE); await pasteDrafts(p, fl, text); await p.waitForTimeout(500);
      J[side + '-' + name] = await p.evaluate(() => { const r = document.querySelector('[data-neu-flights]'); const kids = [...r.children].map((c) => ({ cls: (c.className || c.tagName).toString().slice(0, 40), h: Math.round(c.getBoundingClientRect().height * 10) / 10 })); return { h: r.getBoundingClientRect().height, scrollH: document.documentElement.scrollHeight, kids }; });
      await p.close();
    }
    fs.writeFileSync(OUT, JSON.stringify(J, null, 1));
  });
});
