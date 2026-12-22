// ─── SIXTEEN STEPPERS, OR TWO AND A DOOR ────────────────────────────────────
//
// The same dietary control renders on two surfaces and they disagreed.
// Measured on the Santa Fe 80th: the food sheet showed "Vegetarian · Vegan ·
// + 11 more", the Calls editor showed all thirteen −/+ rows expanded. Thirteen
// steppers is most of a phone screen spent on questions nobody asked.
//
// Engine proof: src/lib/__tests__/thirteenSteppersOrTwoAndADoor.test.js. What
// is driven HERE is the thing jest cannot see — that both SCREENS now read it.
import { test, expect, settled, sheetSettled, openSectionByName, openPartMore, turnTo, dateIn, toFoodSheet } from './fixtures.mjs';

const tapText = (page, src) => page.evaluate((s) => {
  const rx = new RegExp(s, 'i');
  // Inside the open sheet when there is one: the phone's pill has its own
  // "Plan" (owner ruling 4, 11/23/2026), and these taps mean the sheet's.
  const root = [...document.querySelectorAll('.sheet')].pop() || document;
  const el = [...root.querySelectorAll('button,[role="button"],a')]
    .find((x) => rx.test((x.innerText || x.textContent || '').trim()));
  if (!el) return null;
  el.click();
  return (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60);
}, src);
const bodyText = (page) => page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));

const seed = async (page, dietCounts) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // THIRTY DAYS OUT, NOT A FIXED DATE (12/22/2026). The dietary call is "Diets and
  // preferences" now (the 12/13 allergy split) and the Calls board only OPENS a
  // call inside its window: open at 3-45 days out, deferred at 60+, and a
  // deferred row is plain text with no steppers. The seed's 2027-06-17 was 177
  // days out on 12/22, so the premise went quietly while the fold rule it
  // guards was fine. dateIn(30) keeps the call open on any day this runs.
  await page.addInitScript(({ d, date, endDate }) => {
    const ev = {
      id: 'e2e-diet', name: 'Mom’s 80th', type: 'Birthday',
      date, endDate,
      isDestination: true, venueCity: 'Santa Fe', state: 'NM',
      guestMode: 'count', guestCount: 10, totalBudget: 4000,
      budget: [], vendors: [], guests: [],
      ...(d ? { dietCounts: d } : {}),
    };
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', 'e2e-diet');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, { d: dietCounts, date: dateIn(30), endDate: dateIn(34) });
  await page.goto('?elegant=1');
  await settled(page);
};

const openCalls = async (page, dietCounts) => {
  await seed(page, dietCounts);
  // Calls to make is a part page (the default since 12/1/2026); every call's
  // own editor, the dietary card among them, is on its ⋯ "Every call on one
  // page", one tap down (flip triage C3). openPartMore is a no-op on ?parts=old.
  await openSectionByName(page, 'Calls to make');
  await openPartMore(page, 'calls', 'Every call on one page');
  await sheetSettled(page);
};

// Steppers are the −/+ pair; the "More <tag>" button is the stepper's own, so
// counting those counts rows, and it does not depend on how a row is worded.
const steppers = (page) => page.evaluate(() => [...document.querySelectorAll('button[aria-label^="More "]')]
  .map((b) => b.getAttribute('aria-label').slice(5))
  .filter((k) => k !== 'for this call' && k !== 'guests'));

test('(premise) the Calls screen really does carry the dietary steppers', async ({ page }) => {
  await openCalls(page, null);
  expect(await bodyText(page)).toMatch(/Diets and preferences/);
  // Birthday has no authored options, so its dietary call is the stepper editor.
  expect(await steppers(page)).toContain('Vegetarian');
});

test('THE FIX: Calls to make no longer dumps every tag', async ({ page }) => {
  await openCalls(page, null);
  // Two rows, and nothing else as a row of its own.
  expect(await steppers(page)).toEqual(['Vegetarian', 'Vegan']);
  const t = await bodyText(page);
  expect(t).toMatch(/Vegetarian\s*−\s*0\s*\+/);
  expect(t).toMatch(/Vegan\s*−\s*0\s*\+/);
});

test('the door is there, and it says what is behind it', async ({ page }) => {
  await openCalls(page, null);
  // Diets only (12/22/2026): the seven allergens are the Allergies call's, never in this door. 16 tags less 7 allergens, less two shown.
  expect(await bodyText(page)).toMatch(/\+ 7 more — Pescatarian/i);
});

test('opening the door brings the rest back', async ({ page }) => {
  // A fold that cannot be opened is a deletion.
  await openCalls(page, null);
  await tapText(page, '\\+ 7 more');
  await sheetSettled(page);
  const rows = await steppers(page);
  expect(rows).toHaveLength(9);   // the nine diets; the allergens are the Allergies call's (theDietsRowHoldsNoAllergens.spec.mjs)
  expect(rows).toEqual(expect.arrayContaining(['Kosher', 'Diabetic-friendly']));
  expect(await bodyText(page)).toMatch(/Kosher\s*−\s*0\s*\+/);
});

test('A COUNT IS AN ANSWER: an answered tag leads, however far down the list', async ({ page }) => {
  // Kosher sits 9th and would vanish behind a plain slice(0, 2). It is the
  // host's own input, so it must be on screen without opening anything.
  await openCalls(page, { Kosher: 3 });
  expect(await steppers(page)).toEqual(['Kosher', 'Vegetarian', 'Vegan']);
  const t = await bodyText(page);
  expect(t).toMatch(/Kosher\s*−\s*3\s*\+/);
  expect(t).toMatch(/\+ 6 more/i);
});

// The food sheet's copy, the other half of "one rule, both surfaces". It has
// no tabs now (one scroll, 12/2/2026): Food, drinks & supplies > one page >
// Your choices > Dietary needs, and the editor has had three groups since
// 12/12 and 12/13: Allergies, Meal types, Diets and preferences.
const toDietaryNeeds = async (page) => {
  await openSectionByName(page, /Food, drinks & supplies/);
  await toFoodSheet(page);
  await sheetSettled(page);
  await page.waitForTimeout(500);
  await page.locator('.sheet').last().locator('[data-food-section="choices"]').getByText('Dietary needs').first().click();
  await page.locator('[data-diet-group="Diets and preferences"]').waitFor({ state: 'visible' });
};

test('NEGATIVE CONTROL: the food sheet still folds exactly as it did', async ({ page }) => {
  await seed(page, null);
  await toDietaryNeeds(page);
  const groups = await page.evaluate(() => [...document.querySelectorAll('[data-diet-group]')].map((g) => g.getAttribute('data-diet-group')));
  expect(groups).toEqual(['Allergies', 'Meal types', 'Diets and preferences']);
  const t = await bodyText(page);
  // Vegetarian, Vegan and Pescatarian are their own group, always shown.
  expect(t).toMatch(/Meal types\s*Vegetarian\s*−\s*0\s*\+\s*Vegan\s*−\s*0\s*\+\s*Pescatarian/);
  // The diets keep two and a door: the six that are not a meal type or an
  // allergy (Gluten-free, Dairy-free, Halal, Kosher, Alcohol-free, Diabetic-friendly), less two.
  // Gluten-free moved here from the Allergies group on 12/22/2026 (the 12/13 ruling: Gluten-free and Dairy-free are
  // DIETS; a celiac guest is the Allergies call's Celiac chip): the group is seven allergens now, was eight.
  const diets = page.locator('[data-diet-group="Diets and preferences"]');
  await expect(diets.locator('button[aria-label^="More "]')).toHaveCount(2);
  await expect(diets).toContainText('+ 4 more — Halal');
  await expect(page.locator('[data-diet-group="Allergies"] button[aria-label^="More "]')).toHaveCount(7);
});

test('ONE SOURCE: a count set on Calls is the same count on the food sheet', async ({ page }) => {
  await openCalls(page, null);
  await tapText(page, '\\+ 7 more');
  await sheetSettled(page);
  const more = page.locator('.sheet').last().locator('button[aria-label="More Kosher"]');
  for (let i = 0; i < 3; i++) await more.click();
  expect(await bodyText(page)).toMatch(/Kosher\s*−\s*3\s*\+/);
  await tapText(page, '^Done$');
  await sheetSettled(page);
  await toDietaryNeeds(page);
  // Read the food sheet's own group, not the page: a Calls page still mounted
  // underneath would satisfy a body-wide match with the very value being checked.
  const group = page.locator('[data-diet-group="Diets and preferences"]');
  await expect(group).toHaveCount(1);
  expect((await group.innerText()).replace(/\s+/g, ' ')).toMatch(/Kosher\s*−\s*3\s*\+/);
});

// Owner's phone, 11/19/2026 (9:09 PM): "Copy and counters clipped." With two
// tags answered, the door read "+ 9 more — Gluten-free · Dairy-free · Nut
// allergy · Halal …" on ONE line it could not wrap (.mini is nowrap), so the
// card grew past the screen and every + button, the "noted" button and the
// note under them were cut off at the right. Measured at 390 and 412 wide.
for (const width of [390, 412]) test(`at ${width}px nothing in the dietary card runs off the screen`, async ({ page }) => {
  await openCalls(page, { Pescatarian: 1, Kosher: 1 });
  await turnTo(page, { width, height: 900 });
  const over = await page.evaluate(() => {
    const noted = [...document.querySelectorAll('button')].find((b) => /That’s everyone — noted/.test(b.innerText || ''));
    const card = noted && noted.closest('.hc-row');
    if (!card) return ['no card'];
    const vw = document.documentElement.clientWidth;
    return [...card.querySelectorAll('button, p, span')]
      .filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > vw + 0.5)
      .map((el) => (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 40));
  });
  expect(over, 'past the right edge of the screen').toEqual([]);
});
