// ─── A FULL BAR BUYS THE LIQUOR (owner, 12/1/2026) ──────────────────────────
//
// "Add liquor but make sure change is systematic and has complete coverage."
// Watch Party's "Full cooler bar" priced exactly like "Beer + soda + water":
// no liquor, no mixers. It now buys the shared bar lines (src/lib/playbooks/
// barSpirits.js). On screen, at 390 and 1194:
//   • the host buying: the liquor and the mixers are on the list, and Your
//     money's Bar / Beverage line is above the beer pick's;
//   • BYOB: no liquor anywhere;
//   • the guests bringing the drinks: the liquor is in Bringing with the
//     beer, not on her list, and her bar line does not move.
// Jest twin: src/lib/__tests__/everyDrinksPromiseIsBought.test.js.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName, toFoodSheet, openMoneySheet } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const SIZES = [[390, 844], [1194, 834]];
const seed = (id, foodChoices) => ({
  id, name: 'Game day', type: 'Watch Party', date: dateIn(12), startTime: '16:00', startTimeSource: 'host',
  createdAt: new Date(Date.now() - 5 * 864e5).toISOString(), venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], totalBudget: 3000, foodChoices, timeline: [],
});
const boot = async (page, e, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, e);
  await page.goto('?elegant=1');
  await settled(page);
};
const sheet = (page) => page.locator('.sheet').last();
// The food sheet: on the part pages it is one tap down from the food page
// (flip triage, 12/2/2026); under ?parts=old the Food door opens it.
const openFood = async (page) => {
  await openSectionByName(page, nameRe(PART_NAME.food));
  await toFoodSheet(page);
  await sheetSettled(page);
  await expect(sheet(page).locator('[data-food-section]').first(), 'premise: the food sheet is open').toBeVisible();
};
// The list's Drinks group, opened (a group is folded until tapped).
const drinksGroup = async (page) => {
  const g = sheet(page).locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Drinks/ }) }).first();
  if (!(await g.count())) return '';
  if (!(await g.evaluate((n) => n.classList.contains('open')))) await g.locator('.fg-head').click();
  await expect(g).toHaveClass(/\bopen\b/);
  return (await g.innerText()).replace(/\s+/g, ' ');
};
const bringingText = async (page) => {
  const b = sheet(page).locator('[data-food-section="bringing"]').first();
  return (await b.count()) ? (await b.innerText()).replace(/\s+/g, ' ') : '';
};
// Budget's Bar / Beverage line: on the part pages the money sheet is the
// money page's ⋯ "Everything on one page" (openMoneySheet); a no-op past the
// door under ?parts=old.
const barLine = async (page) => {
  await openMoneySheet(page);
  // "Drinks" is the host's word for the bar row (moneyPartLabel, budget audit H, 12/5/2026).
  const row = page.locator('.sheet').last().getByRole('button', { name: 'Open Drinks' });
  if (!(await row.count())) return 0;
  const m = (await row.innerText()).replace(/,/g, '').match(/\$(\d+)/);
  return m ? Number(m[1]) : 0;
};

for (const size of SIZES) {
  test(`${size[0]}: the host buying a full cooler bar sees the liquor and the mixers, and the bill moves`, async ({ page }) => {
    await boot(page, seed(`e2e-fullbar-${size[0]}`, { potluck: 'Host provides all', alcohol: 'Full cooler bar' }), size);
    await openFood(page);
    const drinks = await drinksGroup(page);
    expect(drinks).toContain('Liquor for the bar');
    expect(drinks).toContain('Mixers for the bar');
    // A cooler bar pours from the can: no garnish line.
    expect(drinks).not.toContain('Garnish for the bar');
    await page.keyboard.press('Escape');
    const full = await barLine(page);

    await page.evaluate(() => {
      const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
      l[0].foodChoices.alcohol = 'Beer + soda + water';
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l));
    });
    await page.reload();
    await settled(page);
    const beer = await barLine(page);
    expect(beer).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(beer);
  });

  test(`${size[0]}: BYOB buys no liquor`, async ({ page }) => {
    await boot(page, seed(`e2e-fullbar-byob-${size[0]}`, { potluck: 'Host provides all', alcohol: 'BYOB' }), size);
    await openFood(page);
    expect(await drinksGroup(page)).not.toContain('Liquor for the bar');
    await expect(sheet(page).getByText('Liquor for the bar')).toHaveCount(0);
  });

  test(`${size[0]}: when the guests bring the drinks, the liquor is theirs, not on her list`, async ({ page }) => {
    await boot(page, seed(`e2e-fullbar-guests-${size[0]}`, { potluck: 'Host feeds, guests bring drinks', alcohol: 'Full cooler bar' }), size);
    await openFood(page);
    expect(await bringingText(page)).toContain('Liquor for the bar');
    expect(await drinksGroup(page)).not.toContain('Liquor for the bar');
    await page.keyboard.press('Escape');
    const theirs = await barLine(page);
    await page.evaluate(() => {
      const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
      l[0].foodChoices.alcohol = 'Beer + soda + water';
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l));
    });
    await page.reload();
    await settled(page);
    expect(await barLine(page)).toBe(theirs);
  });
}
