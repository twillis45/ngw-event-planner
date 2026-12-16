// What a host sees on the FOOD page for the playbook-audit cases (owner 12/15/2026). Not a gate: it records the page text and a
// screenshot per case and width, into review-artifacts/playbooks-r1/<PHASE>/ (PHASE=before|after), for the side-by-side.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const PHASE = process.env.PHASE || 'before';
const OUT = path.join(process.cwd(), 'review-artifacts', 'playbooks-r1', PHASE);
const trip = (type, extra) => ({ type, isDestination: true, date: dateIn(60), endDate: dateIn(63), guestCount: type === 'Couples Trip' ? 2 : 8, venueCity: 'Nashville', state: 'TN', ...extra });
const CASES = [
  ['group-trip', trip('Group Trip', { name: 'Nashville weekend' })],
  ['group-rental', trip('Group Trip', { name: 'Nashville house', foodChoices: { dest_lodging: 'A host-arranged Airbnb' } })],
  ['group-hotel', trip('Group Trip', { name: 'Nashville hotel', foodChoices: { dest_lodging: 'A room block, no commitment' } })],
  ['group-allinclusive', trip('Group Trip', { name: 'Resort week', stayType: 'allInclusive' })],
  ['group-cabin', trip('Group Trip', { name: 'Cabin weekend', stayType: 'cabin' })],
  ['couples-cruise', trip('Couples Trip', { name: 'Cruise for two', stayType: 'cruise' })],
  ['couples-trip', trip('Couples Trip', { name: 'Charleston for two', foodChoices: { trip_kind: 'An all-inclusive resort' } })],
  ['wedding', { type: 'Wedding', name: 'Our wedding', date: dateIn(200), guestCount: 120, venueCity: 'Baltimore', state: 'MD', foodChoices: { catering_style: 'Buffet' } }],
  ['team-lunch-pick', { type: 'Team Retreat', name: 'Team lunch', date: dateIn(40), guestCount: 25, venueCity: 'Baltimore', state: 'MD', foodChoices: { sourcing: 'caterer' } }],
  ['team-lunch-truck', { type: 'Team Retreat', name: 'Team lunch', date: dateIn(40), guestCount: 25, venueCity: 'Baltimore', state: 'MD', foodChoices: { sourcing: 'caterer', serve_style: 'Food truck' } }],
  ['corporate-lunch', { type: 'Team Retreat', name: 'Team lunch', date: dateIn(40), guestCount: 25, venueCity: 'Baltimore', state: 'MD', foodChoices: { sourcing: 'caterer' } }],
  ['brunch', { type: 'Brunch', name: 'Sunday brunch', date: dateIn(30), guestCount: 12, venueCity: 'Baltimore', state: 'MD' }],
];
const WIDTHS = [[1440, 900], [390, 844]];
const boot = async (page, ev) => {
  await page.addInitScript((e) => {
    localStorage.clear();
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};
for (const [id, ev] of CASES) for (const [w, h] of WIDTHS) {
  test(`${id} at ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, ev);
    const isTrip = /trip/i.test(ev.type);
    const shoot = async (suffix, door) => {
      await openSectionByName(page, door);
      await settled(page);
      fs.mkdirSync(OUT, { recursive: true });
      const text = await page.evaluate(() => (document.querySelector('.sheet:last-of-type, [data-part-surface], main') || document.body).innerText);
      fs.writeFileSync(path.join(OUT, `${id}-${w}${suffix}.txt`), text);
      await page.screenshot({ path: path.join(OUT, `${id}-${w}${suffix}.png`), fullPage: false });
    };
    await shoot('', isTrip ? 'Meals & groceries' : 'Food, drinks & supplies');
    if (isTrip) { await boot(page, ev); await shoot('-days', 'Your days'); }
    else if (ev.foodChoices && (ev.foodChoices.sourcing || ev.foodChoices.catering_style)) {
      const go = page.getByRole('button', { name: /Start to finish/ }).first();
      if (await go.count()) { await go.click(); await settled(page); await page.screenshot({ path: path.join(OUT, `${id}-${w}-path.png`) }); fs.writeFileSync(path.join(OUT, `${id}-${w}-path.txt`), await page.evaluate(() => document.body.innerText)); }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
