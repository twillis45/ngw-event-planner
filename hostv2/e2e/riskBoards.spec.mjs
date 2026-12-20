// ─── RISKS, THE BOARDS: RK1 Worth a plan, RK2 the next one (?neu=1) ─────────────────────────────────────────────
// The lead risk is a card with its tier, its name, its mitigation, its own act ("Plan for this" or "Add to checklist")
// and "I've covered this"; covering it moves the count down by one and brings the next risk up. The rows under it stand
// by tier. Measured: controls 44px, text 4.5:1, nothing covered, no sideways scroll. Made-up friendsgiving.
// Phone and desktop projects (past 1100px the two-pane BX-risks board has its own spec). NOT red-proofed yet.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-risks', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('RK1/RK2 the lead risk card has its own act, covering it brings the next one up', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'past 1100px the two-pane BX-risks board owns the lead risk');
  await bootNeu(page, PLAN, { section: /What could go wrong|Risks/ });
  const card = page.locator('[data-lead-risk]').first();
  await expect(card).toBeVisible();
  // The page's own count, the hero's: the path's tier rows and the plan home behind the page also say "N open", and come first in the document.
  const count = async () => Number((await page.locator('[data-parts-kit="risks"] [data-part-hero] .fig').first().innerText()).match(/\d+/)[0]);
  const before = await count();
  const lead = (await card.locator('h3').innerText()).trim();
  await expect(card.getByRole('button', { name: /^(Plan for this|Add to checklist)$/ })).toBeVisible();
  await expect(card.getByRole('button', { name: 'I’ve covered this' })).toBeVisible();
  await tapTargets(page, '[data-lead-risk]');
  await inkAndLight(page, '[data-lead-risk]');
  await noSideScroll(page);
  await card.getByRole('button', { name: 'I’ve covered this' }).click();
  await expect.poll(count).toBe(before - 1);
  expect((await page.locator('[data-lead-risk] h3').first().innerText()).trim()).not.toBe(lead);
});
