// ─── VENUE, THE BOARDS: VN1 Where, VN6 a venue, VN5 parked (?neu=1) ──────────────────────────────────────────────
// The venue page's first question in the depth look: the two kinds as keys, the field, the way to sort it later,
// every control 44px, text 4.5:1, nothing covered; "I'll sort this" parks the part and "Put it back" restores it.
// Made-up plan with no venue. Phone and desktop projects. NOT red-proofed yet. VN2, VN3, VN4 (address, space, set) are not covered here.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-venue', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: '', venueKind: '', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

test('VN1 Where is it?: two kinds as keys, then the field, nothing lit but the one step', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Venue' });
  const kit = page.locator('[data-parts-kit="venue"]').first();
  await expect(kit.getByText('Where is it?')).toBeVisible();
  await expect(kit.getByRole('button', { name: /^A private home/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /^A venue/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /I’ll sort this/ })).toBeVisible();
  await tapTargets(page, '[data-parts-kit="venue"]');
  await inkAndLight(page, '[data-parts-kit="venue"]');
  await noSideScroll(page);
});

test('VN6 A venue: the place field, Save, the inquiry, and I’ll sort this', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Venue' });
  const kit = page.locator('[data-parts-kit="venue"]').first();
  await kit.getByRole('button', { name: /^A venue/ }).click();
  await expect(kit.getByRole('button', { name: /Write my venue inquiry/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /^Save/ })).toBeVisible();
  await expect(kit.getByRole('button', { name: /I’ll sort this/ })).toBeVisible();
  const field = kit.locator('input[type="text"], input:not([type])').first();
  expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await tapTargets(page, '[data-parts-kit="venue"]');
  await inkAndLight(page, '[data-parts-kit="venue"]');
  await noSideScroll(page);
});

test('VN5 Parked: I’ll sort this parks the venue steps and Put it back restores them', async ({ page }) => {
  await bootNeu(page, PLAN, { section: 'Venue' });
  const kit = page.locator('[data-parts-kit="venue"]').first();
  await kit.getByRole('button', { name: /I’ll sort this/ }).first().click();
  await expect(kit.getByRole('button', { name: /Put it back/ })).toBeVisible();
  await tapTargets(page, '[data-parts-kit="venue"]');
  await inkAndLight(page, '[data-parts-kit="venue"]');
  await kit.getByRole('button', { name: /Put it back/ }).click();
  await expect(kit.getByText('Where is it?')).toBeVisible();
});
