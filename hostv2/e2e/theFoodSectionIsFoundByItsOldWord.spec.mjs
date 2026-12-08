// ─── "FOOD & DRINKS", AND THE OLD WORD STILL FINDS IT (owner, 11/29/2026) ───
// A host found "The spread & shopping" confusing, and the section was renamed.
// A host who types a word that is on the section's own row still lands on it
// ("menu"). Since 12/6/2026 the old word "spread" is off every screen (owner:
// "the food" or "the menu"), and Search matches only words a host can read on
// the row, so "spread" is no longer a word that finds Food. Made-up plan.
import { test, expect, settled, dateIn, goToStage, partTitle } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = { id: 'cust-food-name', name: 'Pie night at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(18),
  guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

for (const word of ['menu'])
test(`Search "${word}" lands on ${PART_NAME.food}`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  // The new shell's phone: Search is the round button at the top right of
  // every tab (owner, 12/4/2026), on Your plan as on the rest.
  await goToStage(page, 'Your plan');
  await page.locator('[data-phone-search]').click();
  await page.getByRole('combobox', { name: 'Search places and plans' }).fill(word);
  const row = page.locator('.palette-row', { hasText: PART_NAME.food });
  await expect(row).toHaveCount(1);
  await row.click();
  // Food is a part page: its title is the page's h1 (partTitle), #sheet-title
  // under ?parts=old.
  await expect(partTitle(page)).toHaveText(PART_NAME.food);
});
