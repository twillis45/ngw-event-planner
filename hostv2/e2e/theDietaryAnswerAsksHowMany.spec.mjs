// ─── THE DIETARY ANSWER ASKS HOW MANY (owner ruling, 12/12/2026) ────────────
//
// "App should be adding veg and pesc dishes when the app says what type for
// guests." Ticking Vegetarian on the Dietary decision said a need exists but
// not how many, so the plan added no dish and the list never changed. The
// answer now asks "How many?" with one stepper; once answered the real, priced
// dish is on the list ("for 2 vegetarian guests"). It never invents a count.
//
// "Allergy separate from meal etc in food": the decision shows meal types and
// allergies as two groups; an allergy names the lines it flags and never
// touches the meal count.
//
// Pinned to 390px (the flagship), plus the depth look at 390.
import { test, expect, settled, partSurface, openSectionByName, partStep } from './fixtures.mjs';

const EV = 'my-crab-feast';

const boot = async (page, query = '') => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-last-event', ev);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, EV);
  await page.goto('./' + query);
  await settled(page);
  const row = page.getByText('Plan the food', { exact: false }).filter({ visible: true });
  if (await row.count()) await row.first().click();
  else {
    await openSectionByName(page, /Food, drinks & supplies|Food/);
    await settled(page);
    await (await partStep(page, 'food', 'menu')).click();
  }
  await settled(page);
  const sheet = partSurface(page);
  const planTab = sheet.locator('.fmode', { hasText: /^Plan$/ }).first();
  if (await planTab.count()) { await planTab.click(); await settled(page); }
  const menuRow = sheet.locator('[data-food-section="choices"] .fstat', { hasText: 'Menu' });
  if (await menuRow.count()) { await menuRow.first().click(); await settled(page); }
  return sheet;
};

const chip = (sheet, label) => sheet.locator('button.chip', { hasText: new RegExp(`^${label}$`) }).first();
const stored = (page) => page.evaluate(() => {
  for (let i = 0; i < localStorage.length; i += 1) {
    try {
      const j = JSON.parse(localStorage.getItem(localStorage.key(i)) || '');
      if (j && j.foodChoices && ('dietary' in j.foodChoices || 'allergies' in j.foodChoices)) return { dietary: j.foodChoices.dietary, allergies: j.foodChoices.allergies, dietCounts: j.dietCounts || {} };
    } catch (_e) { /* not ours */ }
  }
  return null;
});

for (const [name, query] of [['classic', ''], ['depth look', '?neu=1']]) {
  test(`${name}: meal types and allergies are two groups; a meal type asks how many, and the answer is the count`, async ({ page }) => {
    const sheet = await boot(page, query);
    const meal = sheet.locator('[data-dietary-group="Meal types"]');
    const allergy = sheet.locator('[data-allergy-decision]');
    await expect(meal.locator('button.chip', { hasText: /^Vegetarian$/ })).toBeVisible();
    await expect(allergy.locator('button.chip', { hasText: /^Shellfish$/ })).toBeVisible();
    await expect(meal.locator('button.chip', { hasText: /^Shellfish$/ })).toHaveCount(0);

    await chip(sheet, 'Vegetarian').click();
    await settled(page);
    const ask = sheet.locator('[data-meal-count="Vegetarian"]');
    await expect(ask).toContainText('How many vegetarian guests?');
    // No count yet: nothing invented.
    expect((await stored(page)).dietCounts.Vegetarian).toBeUndefined();

    // An allergy ticked beside it keeps the meal type and names its lines.
    await chip(sheet, 'Shellfish').click();
    await settled(page);
    await expect(sheet.locator('[data-allergy="Shellfish"]')).toContainText(/check .*crabs/i);
    expect(await stored(page)).toMatchObject({ dietary: ['Vegetarian'], allergies: ['Shellfish'] });

    // The stepper is a tap-sized key.
    const plus = ask.getByRole('button', { name: 'More vegetarian guests' });
    const box = await plus.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    await plus.click();
    await settled(page);
    await plus.click();
    await settled(page);
    await expect(ask).toContainText('Vegetarian guests');
    await expect(ask.locator('output')).toHaveText('2');
    expect((await stored(page)).dietCounts.Vegetarian).toBe(2);
    expect(await stored(page)).toMatchObject({ dietary: ['Vegetarian'], allergies: ['Shellfish'] });
  });
}
