// "Your money" rows go to their own content (owner, 1/1/2027). Food, Drinks and Supplies opened How we got this, which shows no items; each now
// opens the shopping list unfolded on a line of its group. "Not in this total" rows land on their own section, and Back returns to the same spot.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { atRest, dateIn, settled, sheetSettled } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_BASE_PORT || 5233));
const ev = { id: 'ev-money', name: 'Backyard supper', type: 'Dinner Party', date: dateIn(30), startTime: '18:00', startTimeSource: 'host', venue: 'My house', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', totalBudget: 600, guestMode: 'count', guestCount: 8, guestEstimate: 8, guestCountSource: 'host', guestCountLocked: true };

const openApp = async (page, event = ev) => {
  await page.addInitScript((e) => {
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-theme', 'light');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, event);
  await page.goto(`${BASE}?neu=1`);
  await page.getByRole('button', { name: 'Open the plan' }).click();
  await expect(page.locator('[data-neu-calm]')).toHaveCount(0);
  await settled(page);
};
const openMoney = async (page, event = ev) => {
  await openApp(page, event);
  await page.getByRole('button', { name: 'Your plan', exact: true }).click();
  await atRest(page);
  await page.getByRole('button', { name: /^Your money|^Money/ }).first().click();
  await expect(page.locator('.view[data-view="money"]')).toBeVisible();
  await atRest(page);
};
// Beside the sidebar, Your plan's money key puts its plate up.
const openPlate = async (page) => {
  await openApp(page);
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click();
  await atRest(page);
  await page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="budget"], .board[data-shell-view="plan"] .yp-row[data-yp-part="money"]').click();
  await expect(page.locator('[data-dp-money]')).toBeVisible();
  await atRest(page);
};
const title = (page) => page.locator('#sheet-title');
const back = async (page) => { await page.locator('.sheet').getByRole('button', { name: /^(Done|Back)/ }).first().click(); await expect(page.locator('.view[data-view="money"]')).toBeVisible(); };

test.use({ viewport: { width: 390, height: 844 } });

// The depth look files lines under its own shelves (Mains, Sides, Drinks, Supplies): the row's line sits on a shelf of its part.
for (const [row, part, shelfName] of [[/^Food/, 'Food', /^(?!.*(drink|suppl|ice))/i], [/^Drinks/, 'Drinks', /drink|bar|ice/i], [/^Supplies/, 'Supplies', /suppl/i]]) {
  test(`the ${part} row opens the shopping list on a ${part} line`, async ({ page }) => {
    await openMoney(page);
    await page.locator('.neu-costrow', { hasText: row }).click();
    await sheetSettled(page);
    await expect(title(page)).not.toHaveText('Your money');
    const open = page.locator('[data-food-open]').first();
    await expect(open).toBeInViewport();
    const id = await open.getAttribute('data-food-open');
    const shelf = page.locator('[data-shop-cat]', { has: page.locator(`[data-food-row="${id}"]`) });
    expect(await shelf.getAttribute('data-shop-cat')).toMatch(shelfName);
  });
}

for (const k of ['nice', 'head', 'real', 'from']) {
  test(`"Not in this total": the ${k} row lands on its own section, and Back returns to the same spot`, async ({ page }) => {
    await openMoney(page);
    const row = page.locator(`[data-notin-row="${k}"]`);
    await row.scrollIntoViewIfNeeded();
    await atRest(page);
    const y = (await row.boundingBox()).y;
    await row.click();
    await sheetSettled(page);
    const section = page.locator(`[data-money-section="${k}"]`);
    await expect(section).toBeInViewport();
    await expect(section).toBeFocused();
    if (k === 'nice') await expect(section.locator('[data-money-nice-names] li').first()).toBeVisible();
    await back(page);
    await expect.poll(async () => Math.abs((await row.boundingBox()).y - y)).toBeLessThan(4);
  });
}

test('the Rentals row opens What to bring, and Back returns to the same spot', async ({ page }) => {
  await openMoney(page);
  const row = page.locator('.neu-costrow', { hasText: /^Rentals/ });
  await row.scrollIntoViewIfNeeded();
  await atRest(page);
  const y = (await row.boundingBox()).y;
  await row.click();
  await sheetSettled(page);
  await expect(page.locator('[data-space-bring]')).toBeInViewport();
  await page.getByRole('button', { name: /^Back/ }).first().click();
  await expect(page.locator('.view[data-view="money"]')).toBeVisible();
  await expect.poll(async () => Math.abs((await row.boundingBox()).y - y)).toBeLessThan(4);
});

// Every plan the three sentence rows are offered on lands on its sentence: a booked caterer takes the estimated Food row away, not the food plan.
const plan = (over) => ({ ...ev, ...over });
const booked = [{ id: 'v-cat', name: 'Rosa Catering', category: 'Catering', status: 'Booked', cost: 900 }];
const PLANS = [
  ['a booked caterer', plan({ vendors: booked })],
  ['a wedding', plan({ type: 'Wedding', date: dateIn(200), guestCount: 80, guestEstimate: 80, totalBudget: 20000 })],
  ['a wedding with a caterer', plan({ type: 'Wedding', date: dateIn(200), guestCount: 80, guestEstimate: 80, totalBudget: 20000, vendors: booked })],
  ['a bachelorette', plan({ type: 'Bachelorette Party', date: dateIn(90) })],
  ['a crab feast', plan({ type: 'Crab Feast' })],
  ['her own Food line', plan({ budget: [{ id: 'b-food', category: 'Food', budgeted: 300 }] })],
];
for (const [what, event] of PLANS) {
  test(`"Not in this total" on ${what}: every sentence row lands on a section`, async ({ page }) => {
    await openMoney(page, event);
    for (const k of ['head', 'real', 'from']) {
      const row = page.locator(`[data-notin-row="${k}"]`);
      if (!(await row.count())) continue;
      await row.scrollIntoViewIfNeeded();
      await atRest(page);
      await row.click();
      await sheetSettled(page);
      const section = page.locator(`[data-money-section="${k}"]`);
      await expect(section, k).toBeInViewport();
      await expect(section, k).toBeFocused();
      await back(page);
      await atRest(page);
    }
  });
}

// ONE LANDING MAP: the desktop Money plate and the How we got this rows go where the Money page's rows go.
const onDrinksLine = async (page) => {
  await sheetSettled(page);
  const open = page.locator('[data-food-open]').first();
  await expect(open).toBeInViewport();
  const id = await open.getAttribute('data-food-open');
  expect(await page.locator('[data-shop-cat]', { has: page.locator(`[data-food-row="${id}"]`) }).getAttribute('data-shop-cat')).toMatch(/drink|bar|ice/i);
};
for (const viewport of [{ width: 1194, height: 834 }, { width: 1440, height: 900 }]) {
  test.describe(`the Money plate at ${viewport.width}px`, () => {
    test.use({ viewport });
    test('"Open drinks" opens the shopping list on a drinks line', async ({ page }) => {
      await openPlate(page);
      await page.locator('[data-dp-money] button', { hasText: /^Drinks/ }).first().click();
      await page.locator('[data-dp-money] .neu-wq-open').click();
      await onDrinksLine(page);
    });
  });
}
test('How we got this: the Drinks row opens the shopping list on a drinks line', async ({ page }) => {
  await openMoney(page);
  await page.locator('[data-notin-row="from"]').click();
  await sheetSettled(page);
  await page.locator('.sheet button', { hasText: /^Drinks/ }).first().click();
  await onDrinksLine(page);
});

// A hotel trip with no kitchen leaves food out on purpose, so no sentence about a food plan stands beside that.
test('a hotel trip with no kitchen says food is not in this total, and prices no food plan', async ({ page }) => {
  await openMoney(page, plan({ type: 'Birthday', date: dateIn(60), endDate: dateIn(62), isDestination: true, guestCount: 10, guestEstimate: 10, foodChoices: { dest_lodging: 'A room block I guarantee fills' } }));
  await page.getByRole('button', { name: 'How we got this' }).first().click();
  await sheetSettled(page);
  await expect(page.locator('.sheet').getByText('Food is not in this total.')).toBeVisible();
  await expect(page.locator('.sheet').getByText('Full food and drink plan')).toHaveCount(0);
  for (const k of ['head', 'real', 'from']) await expect(page.locator(`[data-money-section="${k}"]`)).toHaveCount(0);
});
