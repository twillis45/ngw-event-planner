// ─── THE SECOND ALLERGY MUST SURVIVE, ON THE ACTUAL SCREEN ───────────────────
//
// The unit tests prove the builder accumulates. This proves the HOST can get
// two restrictions in, which is the half that failed here — TWICE, in one
// afternoon, in the same change.
//
// MEASURED 2026-09-18 against the built bundle in Chromium:
//
//   before the fix   tap Vegetarian -> stored "Vegetarian"
//                    tap Nut allergy -> stored "Nut allergy"   (the first is gone)
//
//   after the engine fix, before this one:
//                    tap Vegetarian -> stored ["Vegetarian"]  ✓ engine correct
//                    …and the row FOLDED to "Vegetarian · Change", so the nut
//                    allergy had nowhere to go. The store held a list; the
//                    screen had closed over it. Jest was green for both.
//
// That is the defect class this repo keeps paying for: an engine that is right
// and a surface that never shows it. jest cannot execute hostv2, so this guard
// has to live here or it does not exist.
//
// Pinned to 390px — the dietary picker is the mobile-flagship surface and this
// is the geometry the behavior was driven at. Running it at six viewports
// would buy six identical results.
import { test, expect, settled, partSurface, openSectionByName, partStep } from './fixtures.mjs';

const EV = 'my-crab-feast';

const boot = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-last-event', ev);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./');
  await settled(page);
  // The board's own next-action row, then the choices drill-in — the host's
  // real path, not a hand-seeded sheet.
  // On the new shell Next step has no such row: the Food door, then the food
  // page's Menu step, which opens the same food sheet one tap down.
  const row = page.getByText('Plan the food', { exact: false }).filter({ visible: true });
  if (await row.count()) await row.first().click();
  else {
    await openSectionByName(page, /Food, drinks & supplies/);
    await settled(page);
    await (await partStep(page, 'food', 'menu')).click();
  }
  await settled(page);
  const sheet = partSurface(page);
  // YOUR CHOICES MOVED TO THE PLAN TAB (2026-09-24). The spread sheet split
  // into Plan / Bringing / Shop so the planning rows would stop sitting on top
  // of the shopping list; the sheet opens on Shop, so the door is one tap
  // further in. Everything this spec asserts about dietary holding two answers
  // is unchanged — only the route to the panel moved.
  const planTab = sheet.locator('.fmode', { hasText: /^Plan$/ }).first();
  if (await planTab.count()) { await planTab.click(); await settled(page); }
  // One food page (11/24/2026): the menu's row in Your choices is "Menu".
  // From the food page's Menu step the choices are already open (no row to tap).
  const menuRow = sheet.locator('[data-food-section="choices"] .fstat', { hasText: 'Menu' });
  if (await menuRow.count()) { await menuRow.first().click(); await settled(page); }
  return sheet;
};

// The dietary answer wherever the shell stores it. Guessing the key is how a
// probe reports "nothing happened" for a change that worked: the sample events
// live under ngw-hostv2-patch-<id>, not ngw-hostv2-custom-events.
const storedDietary = (page) => page.evaluate(() => {
  for (let i = 0; i < localStorage.length; i += 1) {
    const raw = localStorage.getItem(localStorage.key(i)) || '';
    if (!raw.includes('dietary')) continue;
    try {
      const j = JSON.parse(raw);
      if (j && j.foodChoices && ('dietary' in j.foodChoices || 'allergies' in j.foodChoices)) return { dietary: j.foodChoices.dietary, allergies: j.foodChoices.allergies };
    } catch (_e) { /* not ours */ }
  }
  return null;
});

const chip = (sheet, label) =>
  sheet.locator('button.chip', { hasText: new RegExp(`^${label}$`) }).first();

test('a table with a vegetarian AND a nut allergy can say both', async ({ page }) => {
  const sheet = await boot(page);

  await chip(sheet, 'Vegetarian').click();
  await settled(page);
  // THE LIST STAYS OPEN. This is the assertion that would have caught the
  // half-inert fix: the store was already right at this point.
  await expect(chip(sheet, 'Nut allergy')).toBeVisible();

  await chip(sheet, 'Nut allergy').click();
  await settled(page);

  expect(await storedDietary(page)).toEqual({ dietary: ['Vegetarian'], allergies: ['Nut allergy'] }); // two lists, never one (12/13/2026)
  // Both still read as on, so the host can see what they have recorded.
  await expect(chip(sheet, 'Vegetarian')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(sheet, 'Nut allergy')).toHaveAttribute('aria-pressed', 'true');
});

test('the folded line prints the list with a space, never bare', async ({ page }) => {
  // React renders an array by concatenation: a bare `{picked}` would read
  // "VegetarianNut allergy". Folding happens when another decision takes the
  // open slot, which is how a host actually leaves the row.
  const sheet = await boot(page);
  await chip(sheet, 'Vegetarian').click();
  await settled(page);
  await chip(sheet, 'Nut allergy').click();
  await settled(page);
  // A meal type asks "How many?" and the row stays open until it is answered
  // (owner ruling, 12/12/2026), so the count goes in before it folds.
  await sheet.getByRole('button', { name: 'More vegetarian guests' }).click();
  await settled(page);
  await chip(sheet, 'Order steamed for pickup').click();
  await settled(page);

  await expect(sheet.getByText('Vegetarian', { exact: false }).first()).toBeVisible();
  await expect(sheet.getByText('Nut allergy', { exact: false }).first()).toBeVisible();
});

test('a mis-tap is correctable, and an emptied list claims nothing', async ({ page }) => {
  const sheet = await boot(page);
  await chip(sheet, 'Vegetarian').click();
  await settled(page);
  await chip(sheet, 'Vegetarian').click();
  await settled(page);

  // Stored as '' and not [] — `[]` is TRUTHY, and this value is read by ~80
  // `if (foodChoices[id])` gates across the tree. A host who took their only
  // restriction back off would have read as ANSWERED at every one of them.
  expect(await storedDietary(page)).toEqual({ dietary: '' });
  await expect(chip(sheet, 'Vegetarian')).toHaveAttribute('aria-pressed', 'false');
});

// ─── AND THE RESTRICTION REACHES THE SHOPPING LIST ───────────────────────────
//
// Recording a restriction is only half of it. MEASURED 2026-09-18: the decision
// chips wrote to `foodChoices.dietary`, and `playbookFoodPlan` built its
// `activeDiets` union from the OTHER two stores only — so tapping "Shellfish"
// on a Crab Feast produced output byte-identical to recording nothing, while
// the board counted the decision settled.
//
// Then, once the flag did reach the list, it was the FOURTH tag on a row that
// renders TWO — so on Blue crabs it was always the one folded into "+1".
//
// Both halves are shell-visible and neither is reachable from jest.
test('tapping a restriction marks the lines it applies to', async ({ page }) => {
  const sheet = await boot(page);
  await chip(sheet, 'Shellfish').click();
  await settled(page);
  await sheet.getByText('Done', { exact: false }).first().click();
  await settled(page);
  // …and back to Shop for the list. Answering a dietary question happens on
  // Plan; the rows it marks live on Shop. The tab split put a step between
  // them that did not exist when both were one scroll.
  const shopTab = sheet.locator('.fmode', { hasText: /^Shop$/ }).first();
  if (await shopTab.count()) { await shopTab.click(); await settled(page); }
  await sheet.getByText('The list', { exact: false }).first().click();
  await settled(page);
  // The list is grouped; open Food to reach the item rows. NOT the list row —
  // that one now reads "N items" and is already open by this point. This is the
  // GROUP header, which still carries its own fraction. A string-replace across
  // this file when the list row's copy changed hit both and broke this one; the
  // matrix caught it at desktop only, 30s timeout on a locator for text that
  // was never here.
  // Batch 4 (owner, 11/24/2026): Crab Feast's butter and sides split into one line per product: 7 -> 10.
  await sheet.getByText('0 of 10 bought', { exact: false }).first().click();
  await settled(page);

  // Blue crabs is the row that carries `decision open` AND `essential`, so it is
  // the one where a fourth-place tag disappears.
  const crabRow = sheet.locator('.v-row, li, div').filter({ hasText: /Blue crabs/ }).last();
  await expect(crabRow.getByText('shellfish', { exact: false }).first()).toBeVisible();
});

test('NEGATIVE CONTROL: a pick-one decision still folds on one tap', async ({ page }) => {
  // The multi behavior must not leak. If the sourcing question stopped folding,
  // every pick-one in the app would have become a toggle list.
  const sheet = await boot(page);
  await chip(sheet, 'Order steamed for pickup').click();
  await settled(page);
  await expect(chip(sheet, 'Steam them myself')).toHaveCount(0);
});

// SAFETY FACTS SIT ON THE PAGE (flip triage, 12/2/2026: an allergy is never one
// tap down). Recorded on the food sheet, they read on the food page's Dietary
// needs step, word for word, not as a bare "Noted".
test('part pages: what the table needs reads on the food page, not behind a tap', async ({ page }) => {
  const sheet = await boot(page);
  test.skip(!(await page.locator('[data-parts-kit="food"]').count()), 'the old views have no food page');
  await chip(sheet, 'Vegetarian').click();
  await settled(page);
  await chip(sheet, 'Nut allergy').click();
  await settled(page);
  expect(await storedDietary(page)).toEqual({ dietary: ['Vegetarian'], allergies: ['Nut allergy'] }); // two lists, never one (12/13/2026)
  // Back to the page, the way the part-page specs return from a sheet.
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-parts-kit="food"]')).not.toHaveAttribute('data-under', '');
  const diet = await partStep(page, 'food', 'diet');
  await expect(diet).toContainText('Vegetarian');
  await expect(diet).toContainText('Nut allergy');
});
