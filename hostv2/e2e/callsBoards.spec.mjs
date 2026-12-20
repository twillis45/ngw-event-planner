// ─── CALLS, THE BOARDS: CL2 an open call and CL5 the ⋯ sheet (?neu=1) ─────────────────────────────────────────
// CL2: the open call is a card with its answers as keys, our pick chosen and the one lit key; settling it takes one row off the open calls. CL5: the ⋯ sheet lists Pin a call to the top, Note why you chose, Every call on one page, each with its line.
// Measured: controls 44px, text 4.5:1, nothing covered. Made-up friendsgiving. Phone and desktop projects. NOT red-proofed yet.
// CL3 (every call made) is not covered here.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-calls', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('CL2 an open call: the card, its answers as keys with our pick chosen, one lit key; one tap on it settles the call', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Calls to make' });
  const kit = page.locator('[data-parts-kit="calls"]').first();
  const rows = kit.locator('.neu-calls-row');
  const before = await rows.count();
  expect(before).toBeGreaterThan(0);
  await expect(kit.getByText('Our pick').first()).toBeVisible();
  // option C (12/17/2026): our pick is already chosen, and "Go with our pick" is the one lit key; tapping an answer only chooses it
  await expect(kit.locator('.neu-calls-card [aria-checked="true"]')).toHaveCount(1);
  await expect(kit.locator('[data-calls-go]')).toHaveText('Go with our pick');
  await tapTargets(page, '[data-parts-kit="calls"]');
  await inkAndLight(page, '[data-parts-kit="calls"]');
  await noSideScroll(page);
  if (await kit.locator('[data-calls-go]').count()) { await kit.locator('[data-calls-go]').click(); await expect(rows).toHaveCount(before - 1); }
});

test('CL5 the ⋯ sheet: the board\'s three rows in its order, each with what it does', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Calls to make' });
  await page.locator('[data-parts-kit="calls"]').getByRole('button', { name: 'More', exact: true }).first().click();
  const sheet = page.locator('[data-more="calls"]');
  await expect(sheet).toBeVisible();
  const rows = await sheet.locator('button').evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t && t !== 'Done'));
  expect(rows).toEqual(['Pin a call to the top it leads until it’s settled', 'Note why you chose on any settled call', 'Every call on one page open, closer to the date, settled']);
  await tapTargets(page, '[data-more="calls"]');
  await inkAndLight(page, '[data-more="calls"]');
});
