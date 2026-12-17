// Records the Meals part of a Couples Trip per stay type, per width (owner question 12/16/2026). Records only; the walk is read from these.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'couples-food-walk');
const STAYS = [['hotel', { stayType: 'hotel' }], ['allinclusive', { stayType: 'allInclusive' }], ['rental', { stayType: 'rental' }], ['cruise', { stayType: 'cruise' }], ['family', { stayType: 'family' }], ['unset', {}]];
const boot = async (page, extra) => {
  await page.addInitScript((e) => {
    localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Couples Trip', name: 'Charleston for two', isDestination: true, date: e.d1, endDate: e.d2, guestCount: 2, venueCity: 'Charleston', state: 'SC', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e.x }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { d1: dateIn(60), d2: dateIn(63), x: extra });
  await page.goto('?elegant=1'); await settled(page);
};
const rec = async (page, tag, name) => {
  fs.mkdirSync(OUT, { recursive: true });
  await page.waitForTimeout(900);
  fs.writeFileSync(path.join(OUT, `${tag}-${name}.txt`), await page.evaluate(() => document.body.innerText));
  await page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) });
};
for (const [id, extra] of STAYS) for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`couples ${id} ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const tag = `${id}-${w}`;
    await boot(page, extra);
    await rec(page, tag, '0-home');
    await openSectionByName(page, 'Meals & groceries'); await settled(page); await rec(page, tag, '1-food');
    await boot(page, extra);
    await openSectionByName(page, 'Your days'); await settled(page);
    await page.locator('[data-trip-meals]').scrollIntoViewIfNeeded().catch(() => {}); await rec(page, tag, '2-days');
    await boot(page, extra);
    await openSectionByName(page, 'Your money').catch(() => openSectionByName(page, 'money')); await settled(page); await rec(page, tag, '3-money');
    expect(true).toBe(true);
  });
}
