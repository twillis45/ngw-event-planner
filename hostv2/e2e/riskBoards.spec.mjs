// ─── RISKS, THE BOARDS: RK1 Worth a plan, RK2 the next one (?neu=1) ─────────────────────────────────────────────
// The lead risk is a card with its tier, its name, its mitigation, its own act ("Plan for this" or "Add to checklist")
// and "I've covered this"; covering it moves the count down by one and brings the next risk up. The rows under it stand
// by tier. Measured: controls 44px, text 4.5:1, nothing covered, no sideways scroll. Made-up friendsgiving.
// Phone and desktop projects (past 1100px the two-pane BX-risks board has its own spec). NOT red-proofed yet.
import { test, expect, quietDateIn, hasRail } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-risks', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

// ONE COLUMN (phones, 768): the lead risk is a card on the page. From 1024 (hasRail) it docks beside the list as the open risk sheet
// (RisksPartPage `split`; whatCouldGoWrongHasItsPage.spec.mjs "the lead risk docks beside the list from 1024"): the same measures, asserted on that card.
// Owner 12/25/2026: the 1024 cells assert the docked card instead of skipping; the count assertion is the same on both.
test('RK1/RK2 the lead risk card has its own act, covering it brings the next one up', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'past 1100px the two-pane BX-risks board owns the lead risk');
  const docked = hasRail(page.viewportSize());
  const scope = docked ? '.sheet[role="dialog"]' : '[data-lead-risk]';
  await bootNeu(page, PLAN, { section: /What could go wrong|Risks/ });
  const card = page.locator(scope).last();
  await expect(card).toBeVisible();
  const count = async () => Number((await page.locator('[data-part-hero] .fig', { hasText: /^\d+ open$/ }).first().innerText()).match(/\d+/)[0]);
  const before = await count();
  const leadName = async () => (await (docked ? card.locator('[data-risk-row]').first().innerText() : card.locator('h3').innerText())).trim();
  const lead = await leadName();
  if (docked) await expect(card.locator('[data-risk-row]')).toHaveCount(1);
  await expect(card.getByRole('button', { name: docked ? /^(Plan for this ›|Add it to my checklist)$/ : /^(Plan for this|Add to checklist)$/ })).toBeVisible();
  await expect(card.getByRole('button', { name: 'I’ve covered this' })).toBeVisible();
  await tapTargets(page, scope);
  await inkAndLight(page, scope);
  await noSideScroll(page);
  await card.getByRole('button', { name: 'I’ve covered this' }).click();
  await expect.poll(count).toBe(before - 1);
  expect(await leadName()).not.toBe(lead);
});
