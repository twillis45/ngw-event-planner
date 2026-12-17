// Planned meals are tied to the Budget (owner 12/17/2026). A hotel trip with a confirmed guest count: tap "A group
// dinner each night", then "You cover them", and Your money shows "Meals out (planned)" and a higher expected
// total; tap "Everyone pays for their own" and the line is gone. Real taps, 390 and 1440.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openMoneySheet, openSectionByName, partSurface, partTitle } from './fixtures.mjs';
const OUT = path.join(process.cwd(), 'review-artifacts', 'trip-meals-budget');
for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`planned meals reach the budget ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Birthday', name: 'Mom’s 80th Birthday', honoree: 'Mom', isDestination: true, date: e.d1, endDate: e.d2, guestCount: 12, guestEstimate: 12, guestMode: 'count', venueCity: 'Santa Fe', state: 'NM', stayType: 'hotel', celebration: { place: 'adobe courtyard' }, totalBudget: 1500, vendors: [], guests: [], budget: [], foodChoices: {} }]));
      localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, { d1: dateIn(60), d2: dateIn(63) });
    await page.goto('?elegant=1'); await settled(page);
    fs.mkdirSync(OUT, { recursive: true });
    const money = async (tag) => {
      await openMoneySheet(page); await settled(page); await page.waitForTimeout(900);
      const text = await page.evaluate(() => document.body.innerText);
      fs.writeFileSync(path.join(OUT, `${w}-${tag}.txt`), text);
      await page.screenshot({ path: path.join(OUT, `${w}-${tag}.png`) });
      return text;
    };
    const days = async () => {
      await openSectionByName(page, 'Your days');
      await expect(partTitle(page)).toHaveText('Your days');
      const meals = partSurface(page).locator('[data-trip-meals]');
      await meals.scrollIntoViewIfNeeded();
      return meals;
    };
    // 1. before: no plan
    const before = await money('1-before');
    expect(before).not.toMatch(/Meals out \(planned\)/);
    // 2. plan dinners, pay: nobody picked yet -> no dollars, the row asks
    let meals = await days();
    await meals.getByRole('radio', { name: /A group dinner each night/ }).click(); await settled(page);
    await page.screenshot({ path: path.join(OUT, `${w}-2-days-nopick.png`) });
    expect(await page.evaluate(() => document.body.innerText)).toMatch(/who pays/i);
    const noPick = await money('3-planned-nopick');
    expect(noPick).not.toMatch(/Meals out \(planned\)/);
    // 3. You cover them
    meals = await days();
    await meals.getByRole('radio', { name: /You cover them/ }).click(); await settled(page);
    await page.screenshot({ path: path.join(OUT, `${w}-4-days-host.png`) });
    const host = await money('5-host-pays');
    expect(host).toMatch(/Meals out \(planned\)/);
    // 4. Everyone pays for their own -> gone
    meals = await days();
    await meals.getByRole('radio', { name: /Everyone pays for their own/ }).click(); await settled(page);
    const each = await money('6-each-pays');
    expect(each).not.toMatch(/Meals out \(planned\)/);
  });
}
