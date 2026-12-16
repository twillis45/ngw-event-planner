// Where a host meets the caterer's questions (round 1 follow-up). Records, per width, the Food page's "Start to finish" and "Open the food plan".
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
const OUT = path.join(process.cwd(), 'review-artifacts', 'playbooks-r1', 'after');
const CASES = [['team-lunch-pick', {}], ['team-lunch-truck', { serve_style: 'Food truck' }]];
for (const [id, extra] of CASES) for (const [w, h] of [[1440, 900], [390, 844]]) for (const door of ['Start to finish', 'Open the food plan']) {
  test(`${id} ${w} ${door}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      localStorage.clear();
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Team Retreat', name: 'Team lunch', date: e.date, guestCount: 25, venueCity: 'Baltimore', state: 'MD', startTime: '12:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', vendors: [], guests: [], budget: [], timeline: [], foodChoices: { sourcing: 'caterer', ...e.extra } }]));
      localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, { date: dateIn(40), extra });
    await page.goto('?elegant=1'); await settled(page);
    await openSectionByName(page, 'Food, drinks & supplies'); await settled(page);
    await page.getByText(door, { exact: false }).last().click(); await settled(page);
    fs.mkdirSync(OUT, { recursive: true });
    const tag = `${id}-${w}-${door.startsWith('Start') ? 'path' : 'plan'}`;
    fs.writeFileSync(path.join(OUT, tag + '.txt'), await page.evaluate(() => document.body.innerText));
    await page.screenshot({ path: path.join(OUT, tag + '.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
