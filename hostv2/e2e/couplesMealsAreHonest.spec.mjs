// ─── A COUPLES TRIP'S MEALS ARE HONEST (couples food walk, 12/16/2026; gaps 1-4) ───
// Reads the screens of a Couples Trip per stay, at 1440 and 390, and asserts (not records):
//   1. no kitchen (hotel, all-inclusive) -> the Food page has no "How it's sourced / Grocery - one-stop" row; a rental with a meal cooked in still has it (the control; before one is planned it has none: e2e/couplesLeftovers.spec.mjs);
//   2. "Food across the trip" never prints a $0 nobody entered: a dash (—) until the meals are planned, "Included" when the stay serves them;
//   3. Your days says no "group dinner", "group meal" or "at the house" on a trip for two;
//   4. the stay card's intro and list say "A hotel or resort", never "room block".
// The captures are the evidence: review-artifacts/couples-meals/<tag>.txt|png. Unit twin: test/couplesMealsAreHonest.test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, openMoneySheet } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'couples-meals', process.env.CM_TAG || 'after');
const GROUPY = /group (?:dinner|meal)|at the house/i;
const STAYS = [['hotel', { stayType: 'hotel' }], ['allinclusive', { stayType: 'allInclusive' }], ['rental', { stayType: 'rental', tripMeals: { plan: 'house' } }]];
const boot = async (page, extra) => {
  await page.addInitScript((e) => {
    localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Couples Trip', name: 'Charleston for two', isDestination: true, date: e.d1, endDate: e.d2, guestCount: 2, venueCity: 'Charleston', state: 'SC', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', totalBudget: 3000, vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e.x }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { d1: dateIn(60), d2: dateIn(63), x: extra });
  await page.goto('?elegant=1'); await settled(page);
};
const rec = async (page, tag) => {
  fs.mkdirSync(OUT, { recursive: true });
  await page.waitForTimeout(900);
  const text = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(path.join(OUT, tag + '.txt'), text);
  await page.screenshot({ path: path.join(OUT, tag + '.png') });
  return text;
};
for (const [id, extra] of STAYS) for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`couples ${id} at ${w}: food page, days, budget`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const tag = `${id}-${w}`;
    await boot(page, extra);
    await openSectionByName(page, 'Meals & groceries'); await settled(page);
    const food = await rec(page, tag + '-1-food');
    if (id === 'rental') expect(food, 'a kitchen with a meal cooked in keeps its sourcing row').toMatch(/How it.s sourced/);
    else { expect(food, 'no kitchen, no sourcing row').not.toMatch(/How it.s sourced/); expect(food, 'no grocery tier on a stay with no kitchen').not.toMatch(/Grocery\s*·\s*one-stop/); }
    await boot(page, extra);
    await openSectionByName(page, 'Your days'); await settled(page);
    await page.locator('[data-trip-meals]').scrollIntoViewIfNeeded().catch(() => {});
    const days = await rec(page, tag + '-2-days');
    expect(days, 'no group words on a trip for two').not.toMatch(GROUPY);
    expect(days, 'the stay card says "room block"').not.toMatch(/room block/i);
    if (id === 'hotel') expect(days).toMatch(/A hotel or resort\./);
    await boot(page, extra);
    await openMoneySheet(page); await settled(page);
    const money = await rec(page, tag + '-4-budget');
    if (id === 'allinclusive') expect(money, 'the stay serves the meals').toMatch(/Food across the trip\s*\n\s*Included\n/);
    else expect(money, 'nothing planned is a dash, not $0').toMatch(/Food across the trip\s*\n\s*—/);
    expect(money, 'no fake zero under the food heading').not.toMatch(/Food across the trip\s*\n\s*\$0\b/);
  });
}
