// ─── CALLS, THE BOARDS: CL2 an open call and CL5 the ⋯ sheet (?neu=1) ─────────────────────────────────────────
// CL2: the open call is a plate with its answers as keys and one lit pick; tapping an answer settles it and the open count
// falls by one. CL5: the ⋯ sheet lists Pin a call to the top, Note why you chose, Every call on one page, each with its line.
// Measured: controls 44px, text 4.5:1, nothing covered. Made-up friendsgiving. Phone and desktop projects. NOT red-proofed yet.
// CL3 (every call made) is not covered here.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-calls', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('CL2 an open call: the plate, its answers as keys, the pick lit, one tap settles it', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Calls to make' });
  const kit = page.locator('[data-parts-kit="calls"]').first();
  const open = async () => Number((await kit.getByText(/^\d+ open$/).first().innerText()).match(/\d+/)[0]);
  const before = await open();
  await expect(kit.getByText('The lit one is our pick. Tap an answer to settle it.').first()).toBeVisible();
  await expect(kit.getByText('Our pick').first()).toBeVisible();
  await tapTargets(page, '[data-parts-kit="calls"]');
  await inkAndLight(page, '[data-parts-kit="calls"]');
  await noSideScroll(page);
  const answers = kit.locator('.neu-calls-ans');
  if (await answers.count()) { await answers.first().click(); await expect.poll(open).toBe(before - 1); }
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
