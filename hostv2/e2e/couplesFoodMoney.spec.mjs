// The budget's food line on a Couples Trip, per stay (owner question 12/16/2026). Records only.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openMoneySheet } from './fixtures.mjs';
const OUT = path.join(process.cwd(), 'review-artifacts', 'couples-food-walk');
const STAYS = [['hotel', { stayType: 'hotel' }], ['allinclusive', { stayType: 'allInclusive' }], ['rental', { stayType: 'rental' }], ['cruise', { stayType: 'cruise' }], ['family', { stayType: 'family' }], ['unset', {}]];
for (const [id, extra] of STAYS) for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`couples money ${id} ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Couples Trip', name: 'Charleston for two', isDestination: true, date: e.d1, endDate: e.d2, guestCount: 2, venueCity: 'Charleston', state: 'SC', totalBudget: 3000, guestMode: 'count', vendors: [], guests: [], budget: [], foodChoices: {}, ...e.x }]));
      localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, { d1: dateIn(60), d2: dateIn(63), x: extra });
    await page.goto('?elegant=1'); await settled(page);
    await openMoneySheet(page); await settled(page); await page.waitForTimeout(900);
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, `${id}-${w}-4-budget.txt`), await page.evaluate(() => document.body.innerText));
    await page.screenshot({ path: path.join(OUT, `${id}-${w}-4-budget.png`) });
    expect(true).toBe(true);
  });
}
