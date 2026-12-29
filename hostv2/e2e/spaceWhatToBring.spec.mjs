// ─── SPACE, THE BOARDS: SS2 What to bring, SS4 one item (?neu=1) ─────────────────────────────────────────────────
// The Space page shows one row, "What to bring · N still needed"; it opens the list (the board's copy: the item, "still need 11 · rent",
// the price range as "$22–44 est.", the footer), an item opens its own view with the four ways to cover it, and "You have it" covers it
// (the sheet's own write) and returns to the list one shorter. Made-up cookout, 12 guests. Phone and tablet (past 1100px the
// two-pane board has its own spec). Measured: controls 44px, text 4.5:1, nothing covered, no sideways scroll.
// "A helper brings it", "Find rentals nearby" and "On your shopping list" open the places that already own them; their screens are not these boards.
// NOT red-proofed until the commit says so.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const NAMES = ['Tasha Reed', 'Jordan Lee', 'Aunt Dee', 'Ray West', 'Kim Park', 'Sam Oak', 'Bea Fox', 'Max Lin', 'Lou Ray', 'Gus Hall', 'Ivy Moss', 'Neil Vale'];
const PLAN = { id: 'e2e-ss2', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes' })), timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const KIT = '[data-parts-kit="space"]';

test('SS2 the list and SS4 an item: the board\'s copy, the four ways, one tap covers it', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'the two-pane board has its own spec');
  await bootNeu(page, PLAN, { section: /Space & seats|Space & helpers/ });
  const kit = page.locator(KIT).first();
  const door = kit.locator('[data-sp-bring-door]');
  await expect(door.getByText('What to bring', { exact: true })).toBeVisible();
  const left = Number((await door.innerText()).match(/(\d+) still needed/)[1]);
  expect(left).toBeGreaterThan(1);
  await door.click();
  // SS2
  await expect(kit.getByText(left + ' still needed')).toBeVisible();
  const chairs = kit.locator('[data-sp-bring-row]', { hasText: 'Folding chairs' });
  await expect(chairs.getByText('still need 11 · rent')).toBeVisible();
  await expect(chairs.getByText('$22–44 est.')).toBeVisible();
  await expect(kit.getByText('Counts from 12 guests; prices are our estimate. Rows are the app’s own for this cookout.')).toBeVisible();
  await tapTargets(page, KIT);
  await inkAndLight(page, KIT);
  await noSideScroll(page);
  // SS4
  await kit.locator('[data-sp-bring-row]', { hasText: 'Canopies' }).click();
  await expect(kit.getByText('What to bring · canopies')).toBeVisible();
  await expect(kit.getByText('Still need 1')).toBeVisible();
  await expect(kit.getByText('Rent · about $45–$120 · our estimate, sized from your guest count.')).toBeVisible();
  for (const [t, sub] of [['You have it', 'counts it covered'], ['A helper brings it', 'pick who'], ['Find rentals nearby', 'and buy links']]) {
    const k = kit.getByRole('button', { name: new RegExp('^' + t) });
    await expect(k).toBeVisible();
    await expect(k.getByText(sub)).toBeVisible();
  }
  await tapTargets(page, KIT);
  await inkAndLight(page, KIT);
  // "You have it" covers it: back on the list, canopies covered, one fewer to get
  await kit.getByRole('button', { name: /^You have it/ }).click();
  await expect(kit.getByText((left - 1) + ' still needed')).toBeVisible();
  await expect(kit.locator('[data-sp-bring-row]', { hasText: 'Canopies' }).getByText('covered')).toBeVisible();
});
