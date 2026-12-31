// ─── SKIP A SUPPLY, BRING IT BACK (owner approved 12/31/2026: e.g. folding chairs) ───────────────────────────────
// On the Space page's What to bring: swipe left (touch) or the open row's button skips; the line stays gray and a tap brings it
// back; Undo works. Made-up cookout. Every width runs the part page or the sheet the page opens.
import { test, expect, quietDateIn, openSection } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import { swipe } from './_swipe.mjs';

const PLAN = { id: 'e2e-skip', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Our place', venueKind: 'home', venueConfirmed: true, guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('a finger swipes folding chairs off, the row stays gray, and it comes back', async ({ page }) => {
  await bootNeu(page, PLAN, { section: /Space, seats|Space & helpers/, neu: false });
  const rows = page.locator('[data-part-rows="bring"]');
  const chairs = rows.locator('[data-supply-swipe]', { hasText: 'Folding chairs' });
  await chairs.scrollIntoViewIfNeeded();
  const b = await chairs.boundingBox();
  await swipe(page, { from: { x: b.x + b.width - 30, y: b.y + b.height / 2 }, to: { x: b.x + b.width - 200, y: b.y + b.height / 2 } });
  await expect(page.getByText(/skipped and out of the total\./)).toBeVisible();
  const gray = rows.locator('.supply-skipped', { hasText: 'Folding chairs' });
  await expect(gray).toContainText('skipped — tap to restore');
  await gray.click();
  await expect(chairs).toBeVisible();
});

test('the open row has a Skip button, and Undo puts the line back', async ({ page }) => {
  await bootNeu(page, PLAN, { section: /Space, seats|Space & helpers/, neu: false });
  await page.locator('[data-part-rows="bring"] [data-row]', { hasText: 'Folding chairs' }).click();
  await page.getByRole('button', { name: /^Skip .*chairs$/i }).click();
  await expect(page.locator('[data-supply-skipped]', { hasText: /chairs/i })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-supply-skipped]')).toHaveCount(0);
});
