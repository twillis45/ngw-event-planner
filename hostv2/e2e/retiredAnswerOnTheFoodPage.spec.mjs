// A saved answer whose option was removed for safety reads as its safe wording
// on the food page too, not only in the plan the engine builds (12/31/2026).
import { test, expect, settled, dateIn, openSectionByName, sheetSettled, partSurface, toFoodSheet } from './fixtures.mjs';

test('a saved "Carport / open garage" never shows on the food page', async ({ page }) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'e2e-retired-pick', name: 'Friday fry', type: 'Fish Fry', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
    venue: 'Home', venueKind: 'home', guestMode: 'count', guestCount: 20, guestEstimate: 20, guestCountSource: 'host', totalBudget: 2000,
    guests: [], budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(),
    foodChoices: { cooklocation: 'Carport / open garage (door up)' },
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, /Food, drinks & supplies/);
  await toFoodSheet(page);
  await sheetSettled(page);
  const sheet = partSurface(page);
  // Every question answered folds to one green line: open it to read the answers.
  const fold = sheet.locator('[data-food-section="choices"] [data-done-fold]');
  if (await fold.count()) await fold.click();
  const choices = sheet.locator('[data-food-section="choices"]');
  const saved = choices.locator('.line, .fstat, .settled-card').filter({ hasText: 'Backyard / driveway' });
  await expect(saved.first()).toBeVisible();
  await expect(sheet).not.toContainText(/open garage|carport/i);
});
