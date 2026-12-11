import { test, expect, settled, openSectionByName, checklistText, partSurface } from './fixtures.mjs';

// ─── A COUPLES TRIP IS ITS OWN PLAN (owner approval 12/10/2026) ──────────────
// Typed the way a host types it. A trip for two becomes a Couples Trip, not a
// Group Trip: no date poll, no deposits, no rooming, and the first call is the
// budget the two of you decide together. Page clock pinned so "Oct 10-13" is
// October 2027 whenever CI runs.
// Screenshot runs: 390 wide at density 2.
if (process.env.COUPLES_SHOTS) test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const TEXT = 'Couples getaway to Napa Oct 10-13';
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));

test('typed in one sentence, a couples getaway becomes a plan of its own, not a group trip', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(TEXT);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });

  // Set COUPLES_SHOTS=<dir> to keep screenshots of the plan being made.
  const shots = process.env.COUPLES_SHOTS;
  const snap = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${process.env.COUPLES_SHOTS_PREFIX || "couples"}-${name}.png`, fullPage: false }); };
  await snap('1-created');
  const ev = await savedEvent(page);
  expect(ev.type).toBe('Couples Trip');

  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  await snap('2-plan');
  // No family-fallback estimate for two people: no tiers, no per-head figure; the host types the number.
  await expect(page.getByText('Type the number you want to plan with.')).toBeVisible();
  await expect(page.getByText(/a head/i)).toHaveCount(0);
  await expect(page.getByText(/Mid.range/)).toHaveCount(0);

  await openSectionByName(page, 'Calls to make');
  const kit = page.locator('[data-parts-kit="calls"]');
  const calls = (await kit.count()) ? kit : partSurface(page);
  await snap('3-calls');
  await expect(calls).toContainText(/budget/i);
  await expect(calls).not.toContainText('How does the money work');
  await expect(calls).not.toContainText('Are you playing golf');

  await openSectionByName(page, 'Your checklist');
  await snap('4-checklist');
  const text = await checklistText(page);
  expect(text).toMatch(/decide the budget/i);
  expect(text).not.toMatch(/firm yes/i);
  // (the insurance step names the first deposit, a different thing from collecting deposits from everyone)
  expect(text).not.toMatch(/each person.s deposit|deposit from (?:everyone|each)|everyone.s deposit/i);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
