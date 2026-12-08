// Kept draft text was keyed by draft TITLE alone, and switching events did not
// clear it (Nielsen re-run 2026-11-02, N5, P2 — H5 error prevention). Every
// event has a "Your shopping list" draft, so words a host typed for one event
// reappeared in another event's draft, labeled as hers, one tap from sending.
// The key now carries the event too. Red-proofed by restoring the title-only key.
//
// Self-pinned (390px, runs once): the event switch below is the phone path —
// the masthead opens "Jump to", and "This event" inside it opens the list.
import { test, expect, openSectionByName, openEventsSheet, partSurface, partTitle, openPartMore } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

// The board's header (the tall header on a phone since owner ruling 1, 11/23/2026).
// The event's name: the new shell's plan switcher (the default since 12/1/2026),
// or the old shell's board header.
const HEAD = '[data-shell-plan] .srail-l b, [data-tt-head] [data-tt-title], .ev-eyebrow';

const MARK = 'ZQX words typed for the first event only';

const boot = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await page.waitForFunction(() => {
    const s = document.querySelector('.splash');
    if (s && parseFloat(getComputedStyle(s).opacity) > 0.01) return false;
    const a = document.querySelector('.app');
    return !!a && (a.innerText || '').trim().length > 120;
  }, null, { timeout: 20000 });
};

const openShoppingDraft = async (page) => {
  await openSectionByName(page, PART_NAME.food);
  // A part page (the default since 12/1/2026); the whole sheet is its ⋯.
  await openPartMore(page, 'food', 'Everything on one page');
  // One food page, no tabs (owner, 11/24/2026, 0a5dc641): the copy action
  // sits at the list's head on the same page. Was: tap the Shop tab first.
  // Since 12/4/2026: the list's Share, then Copy (the same draft).
  await partSurface(page).locator('[data-shop-share]').first().click({ timeout: 10_000 });
  await page.locator('[data-share-act="Copy"]').click({ timeout: 10_000 });
  await expect(partTitle(page)).toHaveText(/shopping list/i, { timeout: 8000 });
  return partSurface(page).getByRole('textbox', { name: 'Edit the draft' });
};

const closeAllSheets = async (page) => {
  for (let i = 0; i < 4; i += 1) {
    const btn = partSurface(page).getByRole('button', { name: /^(Done|Back)$/ }).first();
    if (!(await btn.count()) || !(await btn.isVisible().catch(() => false))) break;
    await btn.click();
    await page.waitForTimeout(400);
  }
};

test("a host's typed words stay with the event she typed them for", async ({ page }) => {
  await boot(page);
  const first = await openShoppingDraft(page);
  await first.fill(MARK);
  await expect(first).toHaveValue(MARK);   // premise: the edit is held
  await closeAllSheets(page);

  // PREMISE: in the SAME event, reopening keeps her words (the August fix).
  const again = await openShoppingDraft(page);
  await expect(again, 'premise: kept text no longer survives reopening in the same event').toHaveValue(MARK);
  await closeAllSheets(page);

  // Switch to a different event, the phone way.
  const before = (await page.locator(HEAD).first().innerText()).trim();
  await openEventsSheet(page);
  await expect(page.getByRole('heading', { name: 'Your plans' })).toBeVisible({ timeout: 15000 });
  await page.locator('.sheet .frow').filter({ hasNotText: 'current' }).first().click();
  await expect.poll(async () => (await page.locator(HEAD).first().innerText()).trim(),
    { timeout: 10_000, message: 'premise: the event really changed' }).not.toBe(before);
  await closeAllSheets(page);

  const other = await openShoppingDraft(page);
  await expect(other, "another event's draft carries words she typed for the first event")
    .not.toHaveValue(new RegExp(MARK));
});

// N6 (P2, user control): picking a Voice rewrote the draft and threw her typed
// words away with no confirmation and no undo. The rewrite stays — that is what
// picking a voice means — and an Undo now brings her words back.
// Red-proofed by removing the Undo toast from the voice picker.
test('picking a voice after typing can be undone, and her words come back', async ({ page }) => {
  await boot(page);
  const box = await openShoppingDraft(page);
  await box.fill(MARK);
  // The shopping list is a note to herself, so it offers As written and Tighter
  // only (lib/draftVoice, 11/19/2026); Tighter is the voice picked here.
  await partSurface(page).getByRole('radio', { name: 'Tighter' }).click();
  await expect(box, 'premise: picking a voice rewrites the draft').not.toHaveValue(MARK);
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click({ timeout: 5000 });
  await expect(box, 'her typed words did not come back').toHaveValue(MARK);
});
