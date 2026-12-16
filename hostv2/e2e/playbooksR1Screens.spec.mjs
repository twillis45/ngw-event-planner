// The four screens the round-1 composites compare (BEFORE on the base build, AFTER on this branch). Records only.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const PHASE = process.env.PHASE || 'after';
const OUT = path.join(process.cwd(), 'review-artifacts', 'playbooks-r1', PHASE);
const trip = (type, extra) => ({ type, isDestination: true, date: dateIn(60), endDate: dateIn(63), guestCount: type === 'Couples Trip' ? 2 : 8, venueCity: 'Nashville', state: 'TN', ...extra });
const boot = async (page, ev) => {
  await page.addInitScript((e) => {
    localStorage.clear();
    localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};
// BEFORE has no stayType field: the same trip is told by its lodging pick, so both builds draw the same host.
const CRUISE = trip('Couples Trip', { name: 'Cruise for two', stayType: 'cruise', foodChoices: { trip_kind: 'A cruise' } });
const RENTAL = trip('Group Trip', { name: 'Nashville house', foodChoices: { dest_lodging: 'A host-arranged Airbnb' } });
const LUNCH = { type: 'Team Retreat', name: 'Team lunch', date: dateIn(40), guestCount: 25, venueCity: 'Baltimore', state: 'MD', foodChoices: { sourcing: 'caterer' } };
const shot = async (page, w, name) => {
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, `${name}-${w}.png`) });
  fs.writeFileSync(path.join(OUT, `${name}-${w}.txt`), await page.evaluate(() => document.body.innerText));
};
for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`cruise food ${w}`, async ({ page }) => { await page.setViewportSize({ width: w, height: h }); await boot(page, CRUISE); await openSectionByName(page, 'Meals & groceries'); await settled(page); await shot(page, w, 'cruise-food'); });
  test(`stay card ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await boot(page, RENTAL); await openSectionByName(page, 'Your days'); await settled(page);
    await page.locator('[data-trip-meals]').scrollIntoViewIfNeeded().catch(() => {}); await shot(page, w, 'stay-card');
  });
  test(`caterer food ${w}`, async ({ page }) => { await page.setViewportSize({ width: w, height: h }); await boot(page, LUNCH); await openSectionByName(page, 'Food, drinks & supplies'); await settled(page); await shot(page, w, 'caterer-food'); });
  test(`style picker ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await boot(page, LUNCH); await openSectionByName(page, 'Food, drinks & supplies'); await settled(page);
    const key = page.locator('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]').first();
    await key.click(); await settled(page); await page.waitForTimeout(1200);
    // measure the picker as the host sees it: every option's height, whether it sits inside the viewport, and the lit key's place
    const m = await page.evaluate(() => {
      const labels = ['Drop-off or delivery', 'Pickup', 'Buffet', 'Plated and seated', 'Family-style', 'Stations', 'Passed hors', 'Full service with staff', 'Boxed lunches', 'Food truck', 'BBQ or pit master', 'Potluck, guests bring it', 'Bar and drinks service', 'Dessert or cake only'];
      const btns = [...document.querySelectorAll('button')].filter((b) => labels.some((l) => (b.textContent || '').trim().startsWith(l)));
      const keyEl = document.querySelector('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]');
      const r = (e) => { const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
      return { vh: innerHeight, options: btns.length, minH: Math.min(...btns.map((b) => r(b).h)), lastBottom: Math.max(...btns.map((b) => r(b).bottom)), key: keyEl ? { ...r(keyEl), text: keyEl.textContent.trim() } : null };
    });
    fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `style-picker-${w}.json`), JSON.stringify(m));
    await shot(page, w, 'style-picker');
  });
}
