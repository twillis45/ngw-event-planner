// ─── WATCH PARTY MAJOR-EVENT — the differentiation reaches the host ─────────
//
// The 2026-09-13 session built a 16-event, 6-format differentiation system for
// Watch Party (major_event decision, whenChoice-gated purchases/tasks/risks/
// heartMoments, choiceShown()'s new {not:[...]} form, per-row whenChoice on
// timed schedule rows) entirely through direct engine calls
// (playbookFoodPlan/playbookRunOfShow/playbookChecklist/playbookHeartMoments/
// playbookRisks) — this sandbox had no working browser for most of that work.
// Three real, host-visible bugs were found ONLY by reading full engine output
// (ungated risks leaking onto every event; an impossible "halftime" heartMoment
// on no-halftime formats; a missing purchase caused by an unrelated decision
// collision) and none of them had a permanent test guarding against a repeat.
//
// This is that guard, driven through the ACTUAL rendered screen — not the
// engine directly — so a future refactor that breaks the wiring (not just the
// data) fails here instead of silently reaching nobody, the exact failure
// mode `checklistFollowsDecisions.spec.mjs` and `dayOfChecklist.spec.mjs` were
// each written to catch for other engines.
import { test, expect, settled, openSectionByName, partSurface, partTitle, openPartMore, openAllPhases, quietDateIn, pinToday } from './fixtures.mjs';

const WP_EVENT = {
  id: 'wp-e2e', name: 'Watch Party E2E', type: 'watch party', createdAt: '2026-09-01',
  guestMode: 'count', guestCount: 14, venueKind: 'home', venueCity: 'Baltimore', venueState: 'MD',
  guests: [], vendors: [], timeline: [], budget: [], totalBudget: 400,
};

const localISO = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Seeds a real Watch Party event, optionally pre-answering major_event (and
 * any other foodChoices) the way a stored patch would carry a host's picks. */
const bootWatchParty = async (page, foodChoices = {}, date = null) => {
  const d = new Date(); d.setDate(d.getDate() + 7);
  await page.addInitScript(([ev, patch, iso]) => {
    localStorage.setItem('ngw-events', JSON.stringify([{ ...ev, date: iso }]));
    if (Object.keys(patch.foodChoices || {}).length) {
      localStorage.setItem('ngw-hostv2-patch-wp-e2e', JSON.stringify(patch));
    }
    localStorage.setItem('ngw-hostv2-last-event', 'wp-e2e');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [WP_EVENT, { foodChoices }, date || localISO(d)]);
  await page.goto('?elegant=1');
  await settled(page);
};

// Calls to make, What could go wrong and Food are part pages (the default since
// 12/1/2026); every call, every risk and the whole spread are on their sheets,
// the page's ⋯. No-ops on ?parts=old.
const SHEET_OF = { 'Calls to make': ['calls', 'Every call on one page'], 'What could go wrong': ['risks', 'Every risk on one page'] };
const readSheet = async (page, sectionName, sheetTitleMatch) => {
  await openSectionByName(page, sectionName, { timeout: 8000 });
  if (SHEET_OF[sectionName]) await openPartMore(page, ...SHEET_OF[sectionName]);
  await expect(partTitle(page)).toHaveText(sheetTitleMatch, { timeout: 8000 });
  // The decided calls are one green row until reopened (DoneFold, owner 11/24/2026).
  const fold = partSurface(page).locator('[data-done-fold]', { hasText: /Settled · all \d+ decided/ });
  if (await fold.count()) { await fold.click(); await page.waitForTimeout(300); }
  // What could go wrong folds its quiet groups ("Keep an eye on it", "Minor";
  // cohesion G1, owner 11/24/2026). Every group is opened first, so a risk that
  // must be there is found and one that must be gone is not merely folded away.
  const folded = partSurface(page).locator('details.risk-g:not([open]) > summary');
  while (await folded.count()) { await folded.first().click(); await page.waitForTimeout(150); }
  return partSurface(page).innerText();
};

/** The spread sheet shows category summary rows ("Food · 0 of 4 bought ›")
 * behind "The list" disclosure, and each category is itself collapsed behind
 * its own ".fg-label" row — item names (the actual test surface) only render
 * once every category is individually expanded. */
const readSpread = async (page) => {
  await openSectionByName(page, 'Food & supplies', { timeout: 8000 });
  await openPartMore(page, 'food', 'Everything on one page');
  await expect(partTitle(page)).toHaveText('Food & supplies', { timeout: 8000 });
  const sheet = partSurface(page);
  // The section door opens on Plan while a menu question is open (foodSheetKind);
  // the list this reads is on Shop, so tap Shop.
  // One food page (owner, 11/24/2026): no Shop tab, and the list is always open.
  await settled(page);
  const listRow = sheet.locator('text=The list').first();
  if (await listRow.count()) {
    await listRow.click();
    await settled(page);
  }
  const labels = sheet.locator('.fg-label');
  const categoryCount = await labels.count();
  for (let i = 0; i < categoryCount; i++) {
    await labels.nth(i).click();
    await page.waitForTimeout(300);
  }
  return sheet.innerText();
};

/** The checklist sheet sometimes needs an explicit "Draft my checklist from
 * the playbook" tap before any task text renders — the sheet otherwise shows
 * only a "catch up" prompt with no items to assert against. */
const readChecklist = async (page) => {
  await openSectionByName(page, 'Your checklist', { timeout: 8000 });
  // The checklist is a part page; every step is on ⋯ "Every step on one page".
  await openPartMore(page, 'checklist', 'Every step on one page');
  await expect(partTitle(page)).toHaveText(/checklist/i, { timeout: 8000 });
  const sheet = partSurface(page);
  const draftBtn = sheet.locator('button', { hasText: 'Draft my checklist from the playbook' }).first();
  if (await draftBtn.count()) {
    await draftBtn.click();
    await settled(page);
  }
  // Later groups are folded: open every one, so a step is read whichever group holds it (1/2/2027).
  await openAllPhases(page);
  return partSurface(page).innerText();
};

test.describe('Watch Party — Super Bowl default reaches the host untouched', () => {
  test('the spread has the plain default items, nothing event-specific', async ({ page }) => {
    await bootWatchParty(page);
    const spread = await readSpread(page);
    expect(spread).toMatch(/wings/i);
    expect(spread).toMatch(/beer|soda/i);
    expect(spread).not.toMatch(/mint julep/i);
    expect(spread).not.toMatch(/team colors/i);
    expect(spread).not.toMatch(/pimento cheese/i);
  });

  test('no irrelevant risks leak onto the default path (the bug found 2026-09-13)', async ({ page }) => {
    await bootWatchParty(page);
    const risks = await readSheet(page, 'What could go wrong', /wrong/i);
    // r_derby_time and r_rivalry showed on EVERY event, including this one,
    // before playbookRisks() gained a whenChoice gate — this is the guard.
    expect(risks).not.toMatch(/over in about two minutes/i);
    expect(risks).not.toMatch(/two schools/i);
    expect(risks).toMatch(/food not ready/i);
  });
});

test.describe('Watch Party — a named event genuinely reshapes the plan', () => {
  test('Kentucky Derby: mint julep in the spread, the right risk, the wrong one gone', async ({ page }) => {
    await bootWatchParty(page, { major_event: 'Kentucky Derby' });
    const spread = await readSpread(page);
    expect(spread).toMatch(/mint julep/i);

    const risks = await readSheet(page, 'What could go wrong', /wrong/i);
    expect(risks).toMatch(/over in about two minutes/i);
    expect(risks).not.toMatch(/two schools/i);
  });

  // The stream-payment call is removed (owner, 1/2/2027). What is left to check: the sheet holds the fight as the event, asks nothing about paying for it, and there is no halftime step.
  test('UFC / Boxing: no stream-payment call, and no halftime step', async ({ page }) => {
    await bootWatchParty(page, { major_event: 'UFC / Boxing' });
    const decisions = await readSheet(page, 'Calls to make', /calls to make/i);
    expect(decisions).toMatch(/UFC \/ Boxing/);
    expect(decisions).not.toMatch(/covering the cost|pays for the stream/i);

    const tasks = await readChecklist(page);
    expect(tasks).not.toMatch(/halftime refresh/i);
  });

  test('NFL Playoffs following the whole run: the repeatable-list task fires', async ({ page }) => {
    await bootWatchParty(page, { major_event: 'NFL Playoffs', tourney_span: 'Following the whole run' });
    const decisions = await readSheet(page, 'Calls to make', /calls to make/i);
    expect(decisions).toMatch(/how much of the tournament/i);

    const tasks = await readChecklist(page);
    expect(tasks).toMatch(/repeatable shopping list/i);
  });
});

// ── THE WIRING PROOF — driven through the decision board, not seeded data ───
// Mirrors checklistFollowsDecisions.spec.mjs's crab-swap test: everything above
// seeds foodChoices directly, which proves the DATA reaches the screen but not
// that a host can actually GET there by tapping. This walks the real path —
// open the board, pick one — for the one event
// whose content differs the most (Kentucky Derby), so a break in the decision
// board's own click-through wiring fails here even if every seeded-data test
// above still passes.
test('the major_event pick, made on the board itself, reaches the spread', async ({ page }) => {
  // A fixed Tuesday, and the party seven days on: run on a Friday, the next quiet date was 11 days out, and "What are we
  // watching?" (10 days out) was still folded (1/1/2027).
  await pinToday(page, '2027-03-02');
  await bootWatchParty(page, {}, quietDateIn(7, new Date('2027-03-02T12:00:00')));   // a midweek date, so never Super Bowl Sunday
  await openSectionByName(page, 'Calls to make', { timeout: 8000 });
  await openPartMore(page, ...SHEET_OF['Calls to make']);
  await expect(partTitle(page)).toHaveText(/calls to make/i, { timeout: 8000 });
  const board = partSurface(page);

  // Super Bowl is our pick only on its own Sunday (batch 2 item 13, 12/29/2026):
  // any other day no pick is made for her, so every event shows at once, with
  // nothing behind "Other ways". The card is a `[data-flip="major_event"]` row, not an <article>.
  const card = board.locator('[data-flip="major_event"]');
  await expect(card.locator('button', { hasText: /^Super Bowl$/ })).toBeVisible();
  await expect(card.locator('button', { hasText: 'Other ways' })).toHaveCount(0);
  await expect(card).not.toContainText(/Go with|Our pick is first/);
  await card.locator('button', { hasText: 'Kentucky Derby' }).first().click();
  await settled(page);

  // Close the board explicitly rather than relying on openSectionByName's
  // Escape-then-reopen fallback: below the rail band (mobile/landscape/tablet
  // in CI's full matrix) Escape did not dismiss THIS sheet after a decision
  // pick, so the next section's eyebrow click landed on its scrim instead and
  // timed out. At rail widths this sheet's Close is a no-op on the outcome —
  // the next section opens via the rail regardless — so it's safe everywhere.
  await board.locator('.sheet-done').click();
  await page.waitForTimeout(250);

  const spread = await readSpread(page);
  expect(spread, 'the board pick never reached the spread').toMatch(/mint julep/i);
});
