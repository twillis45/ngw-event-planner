// L7 (lodging audit 2026-12-14, C3/G7/D2): DATES. (a) a created plan never has a step dated before today, and the hero
// does not say "The date is close" at 178 days ("close" = under 60% of the type's usual lead time). (b) the money
// dates the host typed (refund, payment, headcount, rate deadline) are on the Calendar.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { groupBooked, dateIn, dateAfter } from './lodgingFixesSeed.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

// Four DISTINCT days: dateIn skips premium days, so dateIn(50) and dateIn(55) both land on 2/17/2027 when run on 12/24/2026 and the
// Calendar folds the second into "+ 1 more" (measured 12/24/2026, run 51475404034, which started 12/24 00:41 UTC). dateAfter counts
// from one real day, so the four cannot meet.
const RATE = dateIn(45);
const ISO = { rate: RATE, pay: dateAfter(RATE, 5), head: dateAfter(RATE, 10), refund: dateAfter(RATE, 15) };
// a group HOTEL (a rented house has no headcount date or group rate: see lodgingFixesR2RentalIsAHouse)
const SEED = () => groupBooked({ foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodgingOptions: [], moneyDates: { refundDeadline: ISO.refund, installmentDue: ISO.pay, headcountDue: ISO.head }, lodging: { hotelName: 'The Grand', rate: 149, code: 'GRAND27', from: 'typed off the confirmation', totalCost: 3200, deadline: ISO.rate } });

test('L7b the Calendar lists the refund, payment, headcount and rate-deadline dates the host typed', async ({ page }) => {
  expect(new Set(Object.values(ISO)).size, 'premise: four typed days, four different days').toBe(4);
  await bootNeu(page, SEED(), { section: 'Calendar' });
  await page.waitForTimeout(800);
  // the Calendar lists by day; every typed day carries its label. (ICS export is the one dated list; read the page text.)
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  for (const re of [/Refund window closes/, /Next payment due/, /Final headcount due/, /Group rate ends/]) expect(text, String(re)).toMatch(re);
});

test('L7a a plan created 178 days out: no step dated before today, and the hero does not say the date is close', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill('Anniversary trip to Charleston June 10-14 for 2');
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  const run = Math.round((Date.parse(ev.date + 'T00:00:00') - Date.parse('2026-12-14T00:00:00')) / 86400000);
  expect(run).toBeGreaterThan(170);
  const early = (ev.timeline || []).filter((t) => t.leadDays != null && t.leadDays <= 0 && -t.leadDays > run);
  expect(early.map((t) => t.task)).toEqual([]);
  await page.goto('./?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/The date is close/);
});
