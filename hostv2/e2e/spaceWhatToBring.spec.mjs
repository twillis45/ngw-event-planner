// ─── SPACE, THE BOARDS: SS2 What to bring, SS4 one item (?neu=1) ─────────────────────────────────────────────────
// The Space page shows one row, "What to bring · N still needed"; it opens the list (the board's copy: the item, "still need 11 · rent",
// the price range as "$22–$44 est.", the footer), an item opens its own view with the four ways to cover it, and "You have it" covers it
// (the sheet's own write) and returns to the list one shorter. Made-up cookout, 12 guests. Phone and tablet (past 1100px the
// two-pane board has its own spec). Measured: controls 44px, text 4.5:1, nothing covered, no sideways scroll.
// "A helper brings it", "Find rentals nearby" and "On your shopping list" open the places that already own them; their screens are not these boards.
// NOT red-proofed until the commit says so.
// UPDATED 12/28/2026 (owner approved: Gear replaces Space & gear). The boards' list is Gear's groups and the item is its detail.
// Removed: the footer's second sentence, "Rows are the app’s own for this cookout." (the first is kept, in Gear's words); obsolete per HELPERS-proposed.png (owner approved 12/29 EST).
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const NAMES = ['Tasha Reed', 'Jordan Lee', 'Aunt Dee', 'Ray West', 'Kim Park', 'Sam Oak', 'Bea Fox', 'Max Lin', 'Lou Ray', 'Gus Hall', 'Ivy Moss', 'Neil Vale'];
const PLAN = { id: 'e2e-ss2', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes' })), timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const KIT = '[data-view="space"]';

test('SS2 the list and SS4 an item: the board\'s copy, the four ways, one tap covers it', async ({ page }) => {
  test.skip(page.viewportSize().width >= 1100, 'the two-pane board has its own spec');
  await bootNeu(page, PLAN, { section: /^Gear/ });
  const kit = page.locator(KIT).first();
  const stat = kit.locator('[data-gear-stat="toget"]');
  await expect(stat).toContainText('Still to get');
  const left = Number(await stat.locator('b').innerText());
  expect(left).toBeGreaterThan(1);
  // SS2
  await expect(kit.locator('[data-gear-list="toget"] [data-gear]')).toHaveCount(left);
  const chairs = kit.locator('[data-gear-list="toget"] [data-gear]', { hasText: 'Folding chairs' });
  await expect(chairs.getByText('Rent · Need 11')).toBeVisible();
  await expect(chairs.getByText('$22–$44 est.')).toBeVisible();
  await expect(kit.locator('[data-bring-source]')).toContainText('Sized for 12 guests; prices are our estimate.');
  await tapTargets(page, KIT);
  await inkAndLight(page, KIT);
  await noSideScroll(page);
  // SS4
  const canopies = kit.locator('[data-gear]', { hasText: 'Canopies' });
  await expect(canopies.getByText('Rent · Need 1')).toBeVisible();
  await canopies.click();
  const item = page.locator('[data-gear-detail="canopies"]');
  await expect(page.locator('[data-gear-name]')).toHaveText('Canopies');
  await expect(item.getByText('Rent · about $45–$120 · our estimate, sized from your guest count.')).toBeVisible();
  await expect(item.getByLabel(/Who’s got it/)).toBeVisible();   // a helper brings it: pick who
  for (const [t, sub] of [['You have it', 'counts it covered'], ['Find rentals nearby', 'and buy links']]) {
    const k = item.getByRole('button', { name: new RegExp('^' + t) });
    await expect(k).toBeVisible();
    await expect(k.getByText(sub)).toBeVisible();
  }
  await tapTargets(page, '[data-gear-detail="canopies"]');
  await inkAndLight(page, '[data-gear-detail="canopies"]');
  // "You have it" covers it: canopies are under Covered, one fewer to get
  await item.getByRole('button', { name: /^You have it/ }).click();
  await expect(stat.locator('b')).toHaveText(String(left - 1));
  await expect(kit.locator('[data-gear-list="covered"] [data-gear]', { hasText: 'Canopies' }).getByText('Covered')).toBeVisible();
});
