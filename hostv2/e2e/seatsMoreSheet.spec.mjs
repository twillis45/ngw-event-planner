// ─── WHO SITS WHERE, THE BOARD: SE5 the ⋯ sheet (?neu=1) ────────────────────────────────────────────────────────
// The four rows of the board, in its order, each with the line it says: The floor plan, Spread everyone across tables
// evenly, Where the table count came from (what the count rests on), and A buffet? Measured: controls 44px, text
// 4.5:1, nothing covered. Made-up friendsgiving with 12 guests who said yes. Phone and desktop. NOT red-proofed until the commit says so.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, inkAndLight } from './neuBoardMeasure.mjs';

const NAMES = ['Tasha Reed', 'Jordan Lee', 'Aunt Dee', 'Ray West', 'Kim Park', 'Sam Oak', 'Bea Fox', 'Max Lin', 'Lou Ray', 'Gus Hall', 'Ivy Moss', 'Neil Vale'];
const PLAN = { id: 'e2e-se5', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes' })), timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('SE5 the ⋯ sheet: the board\'s four rows in its order, each with its line', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'phone only: on a wide screen the More key is not a button on this page');
  await bootNeu(page, PLAN, { section: /Who sits where/ });
  await page.locator('[data-parts-kit="seating"]').getByRole('button', { name: 'More', exact: true }).first().click();
  const sheet = page.locator('[data-more="seating"]');
  await expect(sheet).toBeVisible();
  const rows = await sheet.locator('button').evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t && t !== 'Done'));
  expect(rows[0]).toBe('The floor plan pucks, the door, the honoree');
  expect(rows[1]).toBe('Spread everyone across tables evenly households stay together');
  expect(rows[2]).toMatch(/^Where the table count came from (seats 8 a table, your 12|what a friendsgiving this size usually needs|a starting point, not a read of your room)$/);
  expect(rows[3]).toBe('A buffet? a seat for each guest, not a place at a table');
  expect(rows).toHaveLength(4);
  await tapTargets(page, '[data-more="seating"]');
  await inkAndLight(page, '[data-more="seating"]');
});
