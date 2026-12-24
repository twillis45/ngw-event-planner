// ─── THE DINNER INSIDE THE TRIP (owner decision 11/21/2026, "B with A's money") ─
//
// Driven through the REAL creation flow on the owner's exact Santa Fe sentence.
// A destination multi-day event with a celebration carries the dinner as its
// own planned moment: a board card whose button asks the night (Jun 15
// suggested), a dinner sheet that only links out, the meals around it day by
// day in Your days, and the Spread's money in two layers. The night pick is the
// one source for which day the dinner is: Your days and the invite read it.
import { test, expect, settled, goToStage, openSectionByName, partSurface, partTitle, openWholeSheet, openSpacePage } from './fixtures.mjs';
import { SANTA_FE, SANTA_FE_DATES, daysIn } from './tripDatesKit.mjs';
import { openSpaceSheet } from './spaceSheetFixture.mjs';

const GROUP_TRIP = 'Girls trip to Nashville for 8 people flying in June 4 2027 for 3 nights';
const API = 'https://e2e-mock.invalid';

const create = async (page, sentence, { card = true, theme = null } = {}) => {
  await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(() => {
    try { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); } } catch { /* fresh */ }
  });
  await page.goto('?elegant=1' + (theme ? '&theme=' + theme : ''));
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(sentence);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  if (card) await expect(page.locator('[data-trip-card]')).toBeAttached({ timeout: 15_000 });
};
const sheet = (page) => partSurface(page);
// The trip and dinner cards are on the board under the question. In the new
// shell (the default since 12/1/2026) Next step is the question alone and the
// board lives in Your plan.
const toBoard = async (page) => {
  if (await page.locator('[data-shell-side], [data-shell-tabs]').count()) {
    await goToStage(page, 'Your plan');
    await settled(page);
  }
};
// The Spread and Your choices are on Food's whole sheet, one tap down (kit: openWholeSheet).
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);
const openDinner = async (page) => {
  await toBoard(page);
  const go = page.locator('[data-dinner-go]');
  await go.scrollIntoViewIfNeeded();
  await settled(page);
  await go.click();
  await expect(partTitle(page)).toHaveText('Mom’s 80th dinner');
};
const pickNight = async (page, re) => {
  await sheet(page).getByRole('radio', { name: re }).click();
  await settled(page);
};
const openPlanTab = async (page) => {
  await openSectionByName(page, 'Food, drinks & supplies');
  // One food page (owner, 11/24/2026): no Plan tab; Your choices is on the page.
  await page.waitForTimeout(400);
  await openWholeSheet(page, 'food', 'Food, drinks & supplies');
};
const planMeals = async (page) => {
  await openSectionByName(page, 'Your days');
  await expect(partTitle(page)).toHaveText('Your days');
  const meals = sheet(page).locator('[data-trip-meals]');
  await meals.scrollIntoViewIfNeeded();
  await meals.getByRole('radio', { name: /A group dinner each night/ }).click();
  await settled(page);
  await meals.getByRole('radio', { name: 'A house we rent' }).click();
  await settled(page);
  return meals;
};

test('the board carries the dinner as its own card, and its button asks the night with Jun 15 suggested', async ({ page }) => {
  await create(page, SANTA_FE);
  await toBoard(page);
  const card = page.locator('[data-dinner-card]');
  await expect(card).toContainText('Mom’s 80th dinner');
  await expect(card).toContainText('0 of 6 set');
  await expect(card).toContainText('Night not picked');
  await expect(card).toContainText('an adobe courtyard');
  await expect(page.locator('[data-dinner-go]')).toHaveText('Pick the night of the dinner');
  // The board's Your days row opens Your days, its own sheet.
  await page.locator('[data-trip-days]').click();
  await expect(partTitle(page)).toHaveText('Your days');
  await expect(sheet(page).locator('[data-meals-count]')).toHaveText('0 of 7');
  await expect(sheet(page).locator('[data-days-dinner]')).toContainText('Mom’s 80th dinner');
  await page.keyboard.press('Escape');
  await settled(page);
  await openDinner(page);
  await expect(sheet(page).getByText('Which night is the dinner?')).toBeVisible();
  await expect(sheet(page).getByRole('radio', { name: /Tue, Jun 15 — suggested/ })).toBeVisible();
  await expect(sheet(page).getByText(/late flights land on arrival night/)).toBeVisible();
  // The day everyone leaves is not a dinner night.
  await expect(sheet(page).getByRole('radio', { name: /Thu, Jun 17/ })).toHaveCount(0);
});

test('picking the night moves the dinner in Your days and on the invite', async ({ page, context }) => {
  await create(page, SANTA_FE);
  await openDinner(page);
  await pickNight(page, /Wed, Jun 16/);
  await expect(partTitle(page)).toHaveText('Mom’s 80th dinner');
  await expect(sheet(page).locator('[data-dinner-night]')).toBeAttached();
  // The dinner sheet's own link opens Your days, its own sheet.
  await sheet(page).locator('[data-dinner-sheet] .trip-link').click();
  await expect(partTitle(page)).toHaveText('Your days');
  const row = sheet(page).locator('[data-itin-celebration]');
  await row.scrollIntoViewIfNeeded();
  await expect(row).toContainText('Wednesday evening');
  await expect(row).toContainText('Mom’s 80th dinner');
  await expect(sheet(page).getByText(/The main event/)).toHaveCount(0);

  // The invite reads the same pick.
  const ev = await stored(page);
  expect(ev.celebration.night).toBe('2027-06-16');
  const guest = await context.newPage();
  await guest.route(API + '/**', (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await guest.route(API + '/api/public/invite/' + ev.rsvpCode, (r) => r.fulfill({ status: 200, json: { ok: true, event: ev } }));
  await guest.goto('?rsvp=' + ev.rsvpCode);
  await expect(guest.getByText('The plan', { exact: true })).toBeVisible({ timeout: 15_000 });
  const plan = guest.locator('.inv2-val', { hasText: 'Mom’s 80th dinner' });
  await expect(plan).toContainText('Wednesday');
  await expect(plan).toContainText('evening — Mom’s 80th dinner');
});

test('the dinner sheet only links out, and shows the step-free check', async ({ page }) => {
  await create(page, SANTA_FE);
  await openDinner(page);
  const parts = sheet(page).locator('[data-dinner-parts]');
  await expect(parts.locator('[data-stepfree-check]')).toContainText('You said “she uses a walker”: a step-free path to the adobe courtyard');
  await expect(parts.locator('[data-part="place"]')).toContainText('You wrote “an adobe courtyard” — which one?');
  // No editor of its own: nothing to type and no lit button.
  await expect(sheet(page).locator('input, textarea, select')).toHaveCount(0);
  const lit = await sheet(page).evaluate((root) => {
    const probe = document.createElement('div'); probe.style.backgroundImage = 'var(--cta-grad)';
    document.body.appendChild(probe); const g = getComputedStyle(probe).backgroundImage; probe.remove();
    return [...root.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundImage === g).length;
  });
  expect(lit, 'the dinner sheet lights nothing: it only links out').toBe(0);
  const goes = { place: 'Venue', seats: 'Who sits where', food: 'Food, drinks & supplies', drinks: 'Food, drinks & supplies', cake: 'Food, drinks & supplies' };
  for (const [part, title] of Object.entries(goes)) {
    const t = partTitle(page);
    // one read that does not wait: count() then innerText() let the title detach between the two (a page change), and innerText then waited out the whole test timeout (measured on 45b5363ac: 4 of 7 runs)
    if (!(await t.allInnerTexts()).join(' ').includes('80th dinner')) await openDinner(page);
    await sheet(page).locator(`[data-part="${part}"]`).click();
    await expect(partTitle(page)).toHaveText(title);
    await page.keyboard.press('Escape');
    await settled(page);
  }
});

test('the Spread shows "The celebration" and "Around it" with one calculation', async ({ page }) => {
  await create(page, SANTA_FE);
  await planMeals(page);
  await openPlanTab(page);
  const layers = sheet(page).locator('[data-trip-layers="spread"]');
  await expect(layers).toBeVisible();
  // The celebration is priced by the Spread's own estimate (the hero above it).
  await page.waitForTimeout(1200); // the hero's number ticks into place
  const text = await sheet(page).innerText();
  const m = text.match(/(\$[\d,]+–\$[\d,]+)\s*estimate, all in/);
  expect(m, 'the Spread hero reads a range').toBeTruthy();
  m[0] = m[1];
  const cel = layers.locator('[data-layer="celebration"]');
  await expect(cel).toContainText('Mom’s 80th dinner');
  await expect(cel).toContainText(m[0]);
  await expect(layers.locator('[data-trip-total]')).toHaveText(m[0]);
  const around = layers.locator('[data-layer="around"]');
  await expect(around).toContainText('7 meals · 1 out together · 4 at the house · 2 on your own');
  // No payer picked yet: the app asks ("who pays?"), it no longer reads "$0 to you" (12/17/2026, D6: a pool funds the trip, it does not say who pays a restaurant bill).
  await expect(around).toContainText('who pays?');
  await expect(layers.locator('[data-around-rows]')).toContainText('needs a price source');

  // You cover the meals out: one dinner for 30 at $25–$75 a head joins the total.
  await openSectionByName(page, 'Your days');
  const meals = sheet(page).locator('[data-trip-meals]');
  await meals.getByRole('radio', { name: /You cover them/ }).scrollIntoViewIfNeeded();
  await meals.getByRole('radio', { name: /You cover them/ }).click();
  await settled(page);
  await openPlanTab(page);
  const nums = m[0].replace(/[$,]/g, '').split('–').map(Number);
  const want = `$${(nums[0] + 750).toLocaleString('en-US')}–$${(nums[1] + 2250).toLocaleString('en-US')}`;
  await expect(sheet(page).locator('[data-trip-total]')).toHaveText(want);
  await expect(sheet(page).locator('[data-layer="around"]')).toContainText('$750–$2,250 to you');
});

// A question does not wall the host off from the rest of the part (ruling,
// 12/2/2026): while Food asks "How is the food happening?" its ⋯ stays in the
// header, quiet, and opens the whole sheet with the Spread. The answer is still
// the one lit action.
test('while Food asks its question, ⋯ stays, quiet, and opens the whole sheet with the Spread', async ({ page }) => {
  await create(page, SANTA_FE);
  await openSectionByName(page, 'Food, drinks & supplies');
  const kit = page.locator('[data-parts-kit="food"]');
  await expect(kit.locator('[data-question]')).toBeVisible();
  const more = kit.getByRole('button', { name: 'More', exact: true });
  await expect(more).toBeVisible();
  const lit = await page.evaluate(() => {
    const probe = document.createElement('div'); probe.style.backgroundImage = 'var(--cta-grad)';
    document.body.appendChild(probe); const g = getComputedStyle(probe).backgroundImage; probe.remove();
    return [...document.querySelectorAll('[data-parts-kit="food"] button')].filter((b) => b.getClientRects().length && getComputedStyle(b).backgroundImage === g)
      .map((b) => b.getAttribute('aria-label') || b.innerText.trim());
  });
  expect(lit, 'the answer is the one lit action, ⋯ is not').toEqual([await kit.locator('[data-part-action="question"]').innerText()]);
  await openWholeSheet(page, 'food', 'Food, drinks & supplies');
  await expect(sheet(page).locator('[data-trip-layers="spread"]')).toBeVisible();
});

test('"decided" on the Spread counts food decisions only', async ({ page }) => {
  await create(page, SANTA_FE, { card: false });
  await openPlanTab(page);
  // The one bar counts what she buys (11/24/2026); the two food calls are
  // counted on Your choices' Menu row, still two and no more.
  const menu = sheet(page).locator('[data-food-section="choices"] .fstat', { hasText: 'Menu' });
  await expect(menu).toContainText(/2 open|1 open · 1 later|2 later/);
  await menu.click();
  await expect(sheet(page).getByText('How are guests staying?')).toHaveCount(0);
});

test('nothing known is re-asked, and the kitchen is asked once', async ({ page }) => {
  await create(page, SANTA_FE);
  await openDinner(page);
  const dinner = await sheet(page).innerText();
  for (const re of [/how many guests/i, /what date/i, /which city/i, /where is (the|it)/i, /what time/i, /does anyone need/i]) {
    expect(dinner, `the dinner sheet re-asks ${re}`).not.toMatch(re);
  }
  expect(dinner).toMatch(/30 guests/);
  expect(dinner).toMatch(/an adobe courtyard/);
  expect(dinner).toMatch(/evening/);
  const meals = await planMeals(page);
  await expect(meals.locator('[data-kitchen-ask]')).toHaveCount(0);
  const ev = await stored(page);
  expect(ev.foodChoices.dest_lodging).toBe('A host-arranged Airbnb');
  const days = await meals.innerText();
  for (const re of [/how many guests/i, /what date/i, /where is/i]) expect(days).not.toMatch(re);
  // Your days reads the dates and never edits them.
  await expect(sheet(page).locator('input[type="date"], .day-crud')).toHaveCount(0);
  // One home: Your days holds the days and reads their count; Space (opened by the kit, which also checks it holds no days row) has no second editor of them.
  await expect(sheet(page).locator('[data-days-sheet]')).toContainText(daysIn(SANTA_FE_DATES.date, SANTA_FE_DATES.endDate) + ' days');
  await openSpaceSheet(page);
  await expect(sheet(page).locator('[data-trip-meals], #days-plan')).toHaveCount(0);
});

test('a Group Trip has no single celebration: it shows only the trip meals', async ({ page }) => {
  await create(page, GROUP_TRIP);
  await expect(page.locator('[data-dinner-card]')).toHaveCount(0);
  await expect(page.locator('[data-trip-days]')).toContainText('meals on the trip');
  await openSectionByName(page, 'Your days');
  const meals = sheet(page).locator('[data-trip-meals]');
  await meals.scrollIntoViewIfNeeded();
  await expect(partTitle(page)).toHaveText('Your days');
  await expect(sheet(page).locator('[data-meals-count]')).toHaveText('0 of 8');
  await expect(sheet(page)).toContainText('meals planned on the trip');
  await expect(meals.locator('[data-days-dinner]')).toHaveCount(0);
});

// Moved from dayCrud.spec.mjs when the dates branch removed Space's day controls
// (and that spec with them). Space Option 2 (owner, 12/18/2026) then took the days
// and dates rows out of Space's whole sheet; its part page keeps one link row for
// each (data-row="days", "dates"). Your days is the days' one home: it reads the
// count and has no day controls; a single-day event has no such row or door.
test('Space\'s "Your days" row opens the sheet, with no day controls; a single-day event has no row', async ({ page }) => {
  await create(page, SANTA_FE);
  await openSpaceSheet(page);   // the whole sheet holds no days row, no date row, no day editor
  await page.keyboard.press('Escape');
  await settled(page);
  const row = (await openSpacePage(page)).locator('[data-row="days"]');
  await expect(row).toContainText('Your days');
  await row.click();
  await expect(partTitle(page)).toHaveText('Your days');
  await expect(sheet(page).locator('[data-days-sheet]')).toContainText(daysIn(SANTA_FE_DATES.date, SANTA_FE_DATES.endDate) + ' days');
  await expect(sheet(page).locator('.day-crud')).toHaveCount(0);
});

test('a single-day event has no "Your days" row in Space', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'my-crab-feast');
  });
  await page.goto('?elegant=1');
  await settled(page);
  // The whole sheet holds neither row (the kit checks that); Space's part page, where the rows live, has its Dates row and no Your days row.
  await openSpaceSheet(page);
  await page.keyboard.press('Escape');
  await settled(page);
  const kit = await openSpacePage(page);
  await expect(kit.locator('[data-row="dates"]'), 'the page drew its Dates row').toHaveCount(1);
  await expect(kit.locator('[data-row="days"]')).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
  test(`Your days lights at most one button, and its controls clear the tap floor — ${theme}`, async ({ page }) => {
    await create(page, SANTA_FE, { theme });
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe(theme);
    await planMeals(page);
    const r = await sheet(page).evaluate((root) => {
      const probe = document.createElement('div'); probe.style.backgroundImage = 'var(--cta-grad)';
      document.body.appendChild(probe); const g = getComputedStyle(probe).backgroundImage; probe.remove();
      const lit = [...root.querySelectorAll('button')].filter((b) => b.getClientRects().length && getComputedStyle(b).backgroundImage === g).length;
      const small = [...root.querySelectorAll('[data-days-sheet] .meal-seg, [data-days-sheet] .optrow, [data-days-sheet] .trip-link, [data-days-sheet] .meal-cel, [data-days-sheet] .trip-card-link')]
        .map((b) => b.getBoundingClientRect()).filter((b) => b.height && b.height < 44).length;
      return { lit, small };
    });
    expect(r.lit, 'lit buttons in Your days').toBeLessThanOrEqual(1);
    expect(r.small, 'Your days controls under 44px tall').toBe(0);
  });
}
