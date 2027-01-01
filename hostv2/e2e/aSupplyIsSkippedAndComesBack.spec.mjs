// ─── SKIP A SUPPLY, BRING IT BACK (owner approved 12/31/2026: e.g. folding chairs) ───────────────────────────────
// On Gear: swipe left (touch) or the open item's button skips; the line stays gray and a tap brings it back; Undo works.
// Made-up cookout. Phone: the item is a sheet; wider: the pane.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import { swipe } from './_swipe.mjs';

const PLAN = { id: 'e2e-skip', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const boot = (page) => bootNeu(page, PLAN, { section: /^Gear/, query: '' });

test('a finger swipes folding chairs off, the row stays gray, and it comes back', async ({ page }) => {
  await boot(page);
  const chairs = page.locator('[data-supply-swipe]', { hasText: 'Folding chairs' });
  await chairs.scrollIntoViewIfNeeded();
  const b = await chairs.boundingBox();
  await swipe(page, { from: { x: b.x + b.width - 20, y: b.y + b.height / 2 }, to: { x: b.x + 20, y: b.y + b.height / 2 } });
  await expect(page.getByText(/skipped and out of the total\./).first()).toBeVisible();   // said on the page and to a screen reader
  const gray = page.locator('[data-supply-skipped]', { hasText: 'Folding chairs' });
  await expect(gray).toContainText('skipped — tap to restore');
  await gray.click();
  await expect(chairs).toBeVisible();
});

test('the open item has a Skip button, and Undo puts the line back', async ({ page }) => {
  await boot(page);
  await page.locator('[data-gear]', { hasText: 'Folding chairs' }).click();
  await page.getByRole('button', { name: /^Skip .*chairs$/i }).click();
  await expect(page.locator('[data-supply-skipped]', { hasText: /chairs/i })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-supply-skipped]')).toHaveCount(0);
});

test('Gear says the swipe once, above what there is to bring', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-swipe-hint="gear"]')).toHaveText('Swipe left to skip.');
});
