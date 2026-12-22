// ─── THE DIETS ROW HOLDS NO ALLERGEN, AND NOTING THE DIETS NEVER SETTLES THE ALLERGIES (owner, 12/13 and 12/22/2026: "Allergies are dangerous") ──
//
// Two things, said twice on Calls to make. (1) Birthday's "Diets and preferences" is the stepper row (its playbook options are []), and its
// "+ N more" door listed the allergens (Nut, Shellfish, Egg, Soy, Fish, Sesame, Milk) among the diets. The allergies are the separate
// Allergies call's, eight chips never behind a fold; the diets' door now lists diets only. (2) "That's everyone — noted" on the diets row wrote
// the one flag the Allergies call also read, so it moved the Allergies call to Settled with nobody having answered it.
//
// Measured at 390x844 and 1440x900, dark AND light (the theme asserted on <html data-theme> and the page ground, never assumed), Birthday and
// Dinner Party. Dinner Party's diets are authored chips (no stepper row, no door), so it guards the same two rules from the other shape.
// The unit twins are src/lib/__tests__/dietGroupsFor.test.js and aDietsNoteDoesNotSettleAllergies.test.js. Made-up plan, nothing is sent.
import { test, expect, settled, sheetSettled, openSectionByName, openPartMore, dateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { ALLERGY_OPTIONS } = await loadRootLib('dietOptions.js');
const VIEWPORTS = [{ w: 390, h: 844 }, { w: 1440, h: 900 }];
const THEMES = ['dark', 'light'];
const TYPES = ['Birthday', 'Dinner Party'];

const boot = async (page, { type, vp, theme, extra = {} }) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(({ date, endDate, type, theme, extra }) => {
    const ev = {
      id: 'e2e-diets-no-allergens', name: 'Mom’s 80th', type, date, endDate,
      isDestination: true, venueCity: 'Santa Fe', state: 'NM',
      guestMode: 'count', guestCount: 10, totalBudget: 4000, budget: [], vendors: [], guests: [], ...extra,
    };
    try { localStorage.setItem('ngw-theme', theme); } catch { /* private */ }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { date: dateIn(30), endDate: dateIn(34), type, theme, extra });
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const lum = await page.evaluate(() => {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g).map(Number);
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
  });
  if (theme === 'light') expect(lum, 'a light page paints a light ground').toBeGreaterThan(0.6); else expect(lum, 'a dark page paints a dark ground').toBeLessThan(0.4);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Calls to make');
  await openPartMore(page, 'calls', 'Every call on one page');
  await sheetSettled(page);
};

const sheet = (page) => page.locator('.sheet').last();
const stepperNames = (page) => sheet(page).locator('button[aria-label^="More "]').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label').slice(5)).filter((k) => k !== 'for this call' && k !== 'guests'));
const doorLabel = (page) => sheet(page).locator('button').evaluateAll((bs) => {
  const b = bs.find((x) => /^\+ \d+ more — /.test((x.innerText || '').trim()));
  return b ? (b.innerText || '').replace(/\s+/g, ' ').trim() : null;
});
const row = (page, name) => sheet(page).locator('button', { hasText: new RegExp('^' + name) });
const chipTexts = (page) => sheet(page).locator('button').evaluateAll((bs) => bs.map((b) => (b.innerText || '').trim()));

for (const type of TYPES) for (const theme of THEMES) for (const vp of VIEWPORTS) {
  const tag = type + ' ' + vp.w + ' ' + theme;

  test('the diets hold no allergen, and the Allergies call still shows all eight — ' + tag, async ({ page }) => {
    expect(ALLERGY_OPTIONS).toHaveLength(8);
    await boot(page, { type, vp, theme });
    if (type === 'Birthday') {
      // THE STEPPER ROW: two diets and a door, and no allergen name anywhere in them.
      const names = await stepperNames(page);
      expect(names).toEqual(['Vegetarian', 'Vegan']);
      const door = await doorLabel(page);
      expect(door, 'the diets keep a door').toBe('+ 7 more — Pescatarian · Gluten-free · Dairy-free · Halal …');
      for (const a of ALLERGY_OPTIONS) expect(door, a + ' is not in the door').not.toContain(a);
      // The door opens and brings every diet, and still no allergen.
      await sheet(page).locator('button', { hasText: /^\+ 7 more/ }).click();
      await sheetSettled(page);
      const opened = await stepperNames(page);
      expect(opened).toHaveLength(9);
      expect(opened).toEqual(expect.arrayContaining(['Pescatarian', 'Gluten-free', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free', 'Diabetic-friendly']));
      for (const a of ALLERGY_OPTIONS) expect(opened, a + ' is not a diet row').not.toContain(a);
      expect(await doorLabel(page)).toBeNull();
    } else {
      // THE CHIP CALL: open the diets row, and no allergen is among its chips.
      await row(page, 'Diets and preferences').first().click();
      await sheetSettled(page);
      const chips = await chipTexts(page);
      for (const a of ALLERGY_OPTIONS) expect(chips, a + ' is not a diets chip').not.toContain(a);
      expect(chips).toEqual(expect.arrayContaining(['Vegetarian', 'Halal']));
    }
    // THE ALLERGIES CALL: all eight, every one a visible key, none behind a fold.
    await row(page, 'Allergies').first().click();
    await sheetSettled(page);
    for (const a of ALLERGY_OPTIONS) await expect(sheet(page).getByRole('button', { name: a, exact: true }), a + ' is a chip on the Allergies call').toBeVisible();
  });

  test('"That\u2019s everyone \u2014 noted" on the diets leaves the Allergies call open — ' + tag, async ({ page }) => {
    // TAPPED, never seeded: Birthday taps "That's everyone — noted" on the diets row; Dinner Party answers its diets call by tapping a diets chip.
    await boot(page, { type, vp, theme });
    if (type === 'Birthday') {
      await sheet(page).getByRole('button', { name: /^That’s everyone — noted/ }).click();
    } else {
      await row(page, 'Diets and preferences').first().click();
      await sheetSettled(page);
      await sheet(page).getByRole('button', { name: 'Vegetarian', exact: true }).click();
    }
    await page.waitForTimeout(700);
    await expect(row(page, 'Allergies'), 'the Allergies call is still an open call').toHaveCount(1);
    expect(await sheet(page).innerText()).not.toMatch(/Allergies: .* settled/);
    await row(page, 'Allergies').first().click();
    await sheetSettled(page);
    for (const a of ALLERGY_OPTIONS) await expect(sheet(page).getByRole('button', { name: a, exact: true })).toBeVisible();
  });

  test('"Nobody has an allergy \u2014 noted" on the Allergies call settles it; where one is known the key says so — ' + tag, async ({ page }) => {
    await boot(page, { type, vp, theme });
    await row(page, 'Allergies').first().click();
    await sheetSettled(page);
    await expect(sheet(page).getByRole('button', { name: 'Those are all of them — noted' }), 'nothing known: no "all of them"').toHaveCount(0);
    await sheet(page).getByRole('button', { name: 'Nobody has an allergy — noted' }).click();
    await page.waitForTimeout(700);
    await expect(row(page, 'Allergies'), 'the Allergies call is settled by its own answer').toHaveCount(0);
  });

  test('an allergy a host counted hides "Nobody" and offers "Those are all of them" — ' + tag, async ({ page }) => {
    await boot(page, { type, vp, theme, extra: { dietCounts: { 'Peanut allergy': 1 } } });
    await row(page, 'Allergies').first().click();
    await sheetSettled(page);
    await expect(sheet(page).getByRole('button', { name: 'Nobody has an allergy — noted' }), 'Nobody is false where an allergy is counted').toHaveCount(0);
    await sheet(page).getByRole('button', { name: 'Those are all of them — noted' }).click();
    await page.waitForTimeout(700);
    await expect(row(page, 'Allergies'), 'settled by its own answer').toHaveCount(0);
  });
}
