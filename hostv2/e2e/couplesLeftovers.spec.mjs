// ─── THE COUPLES-MEALS LEFTOVERS (neighbor check of 12/16/2026, after the couples-meals merge) ───
//   2. an all-inclusive stay says "Meals included": its Food page asks no menu question and no Dietary needs row, only what the stay leaves to the host;
//   3. a rental before any meal is planned: the Food hero prints no figure at all (not a $0, not a bare dash: the dash is the Money sheet's row), and there is no "How it's sourced / Grocery"
//      row and no "Nothing to buy yet" until a meal cooked in is planned (then the sourcing row is back);
//   4. at 390px the meal-plan rows ("A table for two each night", "We cook together") keep the label on one line and clip nothing, measured not eyeballed.
//   (1, the "guests" in the Make it yours door, is in test/tripCopyLeaksAtTheSource.test.mjs and e2e/tripCopyLeak.spec.mjs.)
// Captures: review-artifacts/couples-left/<CL_TAG: before|after>/. Not a recording: every capture is asserted.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName, openMoneySheet, openPartMore, partSurface } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'couples-left', process.env.CL_TAG || 'after');
const boot = async (page, extra, search = '?elegant=1') => {
  await page.addInitScript((e) => {
    localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', type: 'Couples Trip', name: 'Charleston for two', isDestination: true, date: e.d1, endDate: e.d2, guestCount: 2, venueCity: 'Charleston', state: 'SC', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', totalBudget: 3000, vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e.x }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { d1: dateIn(60), d2: dateIn(63), x: extra });
  await page.goto(search); await settled(page);
};
const rec = async (page, tag) => {
  fs.mkdirSync(OUT, { recursive: true });
  await page.waitForTimeout(900);
  const text = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(path.join(OUT, tag + '.txt'), text);
  await page.screenshot({ path: path.join(OUT, tag + '.png') });
  return text;
};
const VPS = [[1440, 900], [390, 844]];
// A trip at a hotel offers no diet choices; a rented house and a cabin keep them; the allergy steppers stay and work on all (owner 12/25/2026, ruling 8).
// One boot per test: three more boots inside test 3 ran it past its 30 s budget (12/25/2026).
const dietChoicesByStay = async (page, stayType) => {
  await boot(page, { stayType });
  await openSectionByName(page, 'Meals & groceries'); await settled(page);
  await openPartMore(page, 'food', 'Everything on one page');
  const sheet = partSurface(page);
  await sheet.locator('.fstat').filter({ hasText: 'Dietary needs' }).first().click();
  const allergies = sheet.locator('[data-diet-group="Allergies"]');
  await expect(allergies, `${stayType}: the allergies are asked`).toBeVisible();
  const none = stayType === 'hotel';
  await expect(sheet.locator('[data-diet-group]'), `${stayType}: meal type and diet groups`).toHaveCount(none ? 1 : 3);
  await expect(sheet.getByRole('button', { name: '+ Other' })).toHaveCount(none ? 0 : 1);
  const more = allergies.locator('button[aria-label^="More "]');
  const name = (await more.first().getAttribute('aria-label')).slice('More '.length);
  await more.first().scrollIntoViewIfNeeded(); await more.first().click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].dietCounts), `${stayType}: an allergy tap is stored`).toEqual({ [name]: 1 });
};

for (const [w, h] of VPS) {
  test(`2. all-inclusive couples at ${w}: Meals included, and no menu question beside it`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { stayType: 'allInclusive' });
    await openSectionByName(page, 'Meals & groceries'); await settled(page);
    const food = await rec(page, `allinclusive-${w}-food`);
    expect(food).toMatch(/Meals included/);
    expect(food, 'no menu call when the stay serves the meals').not.toMatch(/menu call|The menu\b/i);
    expect(food, 'no Dietary needs row: the stay is told by its own question').not.toMatch(/Dietary needs/);
    expect(food, 'no "typical guess" sizing beside a figure that is not a size').not.toMatch(/Sized to a typical guess/);
    expect(food, 'the stay’s questions are still the host’s').toMatch(/Answer the 3 meal questions/);
    if (w === 1440) expect(food).toMatch(/Meal questions/);   // at 390 the path is folded under "0 of 1 done"
  });

  test(`3. rental couples at ${w}: one reading of the food, sourcing only once a meal is cooked in`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, { stayType: 'rental' });
    await openSectionByName(page, 'Meals & groceries'); await settled(page);
    const food = await rec(page, `rental-${w}-food-unplanned`);
    // Not set is a row's word: with nothing planned the hero prints no figure at all, never a "$0" and never a bare dash that reads like a rule (owner 12/16/2026).
    await expect(page.locator('[data-part-hero]'), 'no hero figure when nothing is set').toHaveCount(0);
    expect(food, 'no sourcing before a meal is planned').not.toMatch(/How it.s sourced/);
    expect(food).not.toMatch(/Grocery\s*·\s*one-stop/);
    expect(food, 'nothing to buy is not said before a meal is planned').not.toMatch(/Nothing to buy yet/);
    expect(food, 'a count of 2 is not a "typical guess"').not.toMatch(/Sized to a typical guess/);
    await boot(page, { stayType: 'rental' });
    await openMoneySheet(page); await settled(page);
    const money = await rec(page, `rental-${w}-money-unplanned`);
    expect(money, 'Money reads the same fact the same way').toMatch(/Food across the trip\s*\n\s*—/);
    // the control: a meal cooked in brings the sourcing row back
    await boot(page, { stayType: 'rental', tripMeals: { plan: 'house' } });
    await openSectionByName(page, 'Meals & groceries'); await settled(page);
    const planned = await rec(page, `rental-${w}-food-planned`);
    expect(planned, 'a planned meal cooked in keeps its sourcing row').toMatch(/How it.s sourced/);
  });

  for (const stay of ['rental', 'cabin', 'hotel']) {
    test(`5. ${stay} couples at ${w}: the diet choices this stay offers, and the allergies asked`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await dietChoicesByStay(page, stay);
    });
  }
}

// the depth look (?neu=1) stacks these rows itself (neu-sections.css); openSectionByName cannot open Your days there, so only the shipped look is measured
for (const [label, search] of [['elegant', '?elegant=1']]) {
  test(`4. 390 ${label}: meal-plan rows keep the label on one line and clip nothing`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await boot(page, { stayType: 'rental' }, search);
    await openSectionByName(page, 'Your days'); await settled(page);
    const list = page.locator('.optlist[aria-label="How do the other meals work?"]');
    await list.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const rows = await list.locator('.optrow').evaluateAll((els) => els.map((r) => {
      const lines = (el) => { if (!el) return 0; const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return Math.round(el.getBoundingClientRect().height / lh); };
      const lab = r.querySelector('.optlabel'); const sub = r.querySelector('.optsub');
      const rr = r.getBoundingClientRect();
      const inside = (el) => !el || (el.getBoundingClientRect().left >= rr.left - 0.5 && el.getBoundingClientRect().right <= rr.right + 0.5);
      return { label: lab.textContent, labelLines: lines(lab), sub: sub ? sub.textContent : '', subLines: lines(sub), rowH: Math.round(rr.height), noClip: r.scrollWidth <= r.clientWidth + 1 && inside(lab) && inside(sub) };
    }));
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, `mealplan-rows-390-${label}.json`), JSON.stringify(rows, null, 2));
    await list.screenshot({ path: path.join(OUT, `mealplan-rows-390-${label}.png`) });
    expect(rows.length).toBeGreaterThanOrEqual(3);
    for (const r of rows) {
      expect(r.labelLines, `"${r.label}" on one line`).toBe(1);
      expect(r.subLines, `"${r.sub}" on at most two lines`).toBeLessThanOrEqual(2);
      expect(r.noClip, `"${r.label}" clips nothing`).toBe(true);
    }
  });
}
