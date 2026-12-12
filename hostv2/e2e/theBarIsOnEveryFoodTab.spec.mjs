// ─── EVERY FOOD TAB REPORTS ITS OWN PROGRESS, AND SAYS IT ONCE ─────────────
//
// HOST, 2026-09-27: "do bar for plan and bringing".
//
// The pinned bar was Shop-only. That made it the answer to one question
// ("how far through the shopping am I") and left the other two tabs with no
// running account of their own work — and, because the drill-in exit had just
// moved INTO the bar, it also left the Plan tab as the one place a host could
// open a section and find no way out of it. Extending the bar closes that at
// its source rather than special-casing it.
//
// ── WHAT EACH TAB COUNTS, AND WHY IT IS NOT THE SAME THING ────────────────
//
//   Plan       N of M decided        the choices that size the plan
//   Shop       N of M bought         the tick-off through the list
//   Bringing   N of M spoken for     dishes with somebody's name against them
//
// The words are the surfaces' own — "spoken for" is lifted off the Bringing
// screen, not invented beside it.
//
// ── THE RULE THAT COST A ROUND TRIP ───────────────────────────────────────
//
// Say each fact ONCE per screen. The bar's own source comment cites this as
// the reason its right-hand slot stays empty on Plan and Bringing (the
// estimate is the Plan headline; "nothing here costs you anything" is already
// the Bringing grounding). Driving it caught me breaking that rule in the
// LEFT slot instead: the Bringing grounding read "0 of 11 spoken for ·
// nothing here costs you anything" and the new bar, four inches below, read
// "0 of 11 spoken for". The grounding gave the count up — the bar does not
// scroll away and the grounding does — and kept the fact the bar cannot
// carry, that none of it is the host's bill.
//
// This gate pins both halves: each tab's own count, and no tab saying its
// count twice.
import { test, expect, settled, partSurface, openSectionByName, toFoodSheet } from './fixtures.mjs';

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

const barText = (page) => page.evaluate(() => {
  const b = document.querySelector('.ftotal');
  return b ? (b.innerText || '').replace(/\s+/g, ' ').trim() : null;
});

// Everything on the sheet EXCEPT the bar — so "is this said twice" compares
// the bar against the screen rather than against itself.
const sheetTextWithoutBar = (page) => page.evaluate(() => {
  const sheet = document.querySelector('.sheet');
  if (!sheet) return '';
  const clone = sheet.cloneNode(true);
  clone.querySelectorAll('.ftotal').forEach((n) => n.remove());
  return (clone.innerText || '').replace(/\s+/g, ' ').trim();
});

// A Repast defaults to the committee carrying the meal, which is what
// produces `broughtByCommunity` rows and therefore the Bringing tab at all.
// Taken from playbooks/__tests__/communityBringsIsAttributedNotDeleted.
const openSpread = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    if (localStorage.getItem('ngw-hostv2-last-event') === 'e2e-bar3') return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
      id: 'e2e-bar3', name: 'My repast', type: 'Repast', date: '2027-03-14',
      venueCity: 'Annapolis', state: 'MD',
      guestMode: 'count', guestCount: 40, totalBudget: 1200,
      budget: [], vendors: [], guests: [],
    }]));
    localStorage.setItem('ngw-hostv2-last-event', 'e2e-bar3');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
  // The board's food row on the old shell; on the new shell Next step has no
  // such row, so the Food door, then the food sheet one tap down.
  if (!(await tapText(page, 'Plan the food|what you.?re serving|\\? · \\d+ open|dietary needs on the food plan'))) {
    await openSectionByName(page, /Food, drinks & supplies/);
    await settled(page);
    await toFoodSheet(page);
  }
  await settled(page);
  // The tap can land on the food page itself (the new shell's "? · N open"
  // row): its sheet is one tap down. A no-op once the sheet is open.
  await toFoodSheet(page);
  await page.waitForTimeout(1500);
  await settled(page);
};

// ONE FOOD PAGE (owner, 11/24/2026): the Plan / Bringing / Shop tabs are gone.
// There is one bar, and it counts what she buys ("N of M bought", which the
// owner kept); the menu's calls are counted on Your choices' Menu row and who
// is spoken for on the Bringing section's head. Each count is still said once.
const section = (page, name) => partSurface(page).locator(`[data-food-section="${name}"]`);

test('(premise) a repast really does carry Your choices, Bringing and the list, with no tabs', async ({ page }) => {
  // Without this, a missing Bringing section would make the assertions below
  // pass by never running the case they exist for.
  await openSpread(page);
  await expect(section(page, 'choices')).toBeVisible();
  await expect(section(page, 'bringing')).toBeVisible();
  await expect(section(page, 'list')).toBeVisible();
  expect(await page.locator('.sheet .fmodes, .sheet [role="tab"]').count()).toBe(0);
});

test('the bar counts what is bought', async ({ page }) => {
  await openSpread(page);
  expect(await barText(page)).toMatch(/\d+ of \d+ bought/);
});

test('the menu’s calls are counted on Your choices', async ({ page }) => {
  await openSpread(page);
  await expect(section(page, 'choices').locator('.fstat', { hasText: 'Menu' })).toContainText(/\d+ open|\d+ later|all set/);
});

test('Bringing counts who is spoken for, on its own head', async ({ page }) => {
  await openSpread(page);
  await expect(section(page, 'bringing').locator('.shelf-label').first()).toHaveText(/\d+ of \d+ spoken for/i);
});

test('THE DUPLICATION: the bar does not state its count twice', async ({ page }) => {
  await openSpread(page);
  const bar = await barText(page);
  expect(bar, 'no bar').toBeTruthy();
  const count = (bar.match(/\d+ of \d+ \w+( \w+)?/) || [])[0];
  expect(count, `bar has no count: ${bar}`).toBeTruthy();
  expect(await sheetTextWithoutBar(page), `"${count}" is said twice`).not.toContain(count);
});

test('at completion Bringing is one green row, and says it once', async ({ page }) => {
  // Every dish driven to a name: the section shrinks to "✓ Bringing · all N
  // spoken for" (the finished-group rule, 11/24/2026). It was "Everyone is
  // spoken for" in the Bringing tab's bar, which is gone with the tab.
  await openSpread(page);

  for (let guard = 0; guard < 40; guard += 1) {
    const opened = await page.evaluate(() => {
      const sec = document.querySelector('[data-food-section="bringing"]');
      const row = sec && [...sec.querySelectorAll('.fstat')]
        .find((b) => b.tagName === 'BUTTON' && /add a name/i.test(b.innerText || ''));
      if (!row) return false;
      row.click();
      return true;
    });
    if (!opened) break;                       // every dish is named
    // Once Aunt Rose has one dish she is a helper, and the picker offers her
    // by name (helpers join the guest list there, 11/21/2026).
    const pick = page.locator('select[id^="bringer-"]').first();
    if (await pick.count()) {
      await pick.selectOption('Aunt Rose');
    } else {
      const box = page.locator('input[id^="bringer-"]').first();
      await box.fill('Aunt Rose');
      await box.press('Enter');
    }
    await page.waitForTimeout(150);
  }
  await settled(page);

  const fold = section(page, 'bringing').locator('[data-done-fold]');
  // The check is the tick glyph (an <svg>), not a "✓" character in the text.
  await expect(fold.locator('svg[data-glyph="tick"]')).toBeVisible();
  await expect(fold).toHaveText(/^\s*Bringing · all \d+ spoken for/);
  // …and it is not said twice.
  expect((await sheetTextWithoutBar(page)).match(/all \d+ spoken for/g) || []).toHaveLength(1);
});

test('THE EXIT: a drill-in open makes the bar its one exit, and closing it takes the exit away', async ({ page }) => {
  await openSpread(page);
  const doneOnBar = () => page.evaluate(() => [...document.querySelectorAll('.ftotal button')]
    .some((x) => /^done$/i.test((x.innerText || '').trim())));
  expect(await doneOnBar()).toBe(false);
  await section(page, 'choices').locator('.fstat', { hasText: 'Dietary needs' }).click();
  await page.waitForTimeout(600);
  expect(await doneOnBar(), 'premise: the open drill-in offers the exit').toBe(true);
  await page.locator('.ftotal').getByRole('button', { name: 'Done' }).click();
  await page.waitForTimeout(600);
  expect(await doneOnBar()).toBe(false);
  // …and the bar is still there doing its other job.
  expect(await barText(page)).toMatch(/bought/);
});

test('and the Bringing section keeps the fact the bar cannot carry', async ({ page }) => {
  // The reassurance a host reading other people's dishes needs.
  await openSpread(page);
  expect(await section(page, 'bringing').innerText()).toMatch(/nothing here costs you anything/i);
});
