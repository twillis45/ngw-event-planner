// ─── MONEY / THE DAY / RISKS boards, group A (?neu=1): TD1 source line, TD8, TD10, TD11, TA3, MN8, RK1/RK2, RK4 ───
// Made-up plans. Each test opens the screen and checks the board's distinctive copy and structure.
import { test, expect, quietDateIn, goToStage, pinToday } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const BASE = { id: 'e2e-ga', name: 'Test Cookout', type: 'Cookout', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };

test('TD1 the pencil prompt names its source: "Doors at 3 PM, from the cookout playbook" + a sample chip', async ({ page }) => {
  await bootNeu(page, { ...BASE, date: quietDateIn(4), startTime: '' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const ask = page.locator('[data-day-question="start-time"]').first();
  await ask.scrollIntoViewIfNeeded();
  const src = ask.locator('[data-day-ask-source]');
  await expect(src).toHaveText(/^Doors at \d{1,2}(:\d\d)? ?[AP]M, from the cookout playbook\s*sample\. Every line below reads from this start time\.$/);
  await expect(src.locator('[data-day-ask-sample]')).toHaveText('sample');
});

test('TD1 a group trip never says doors in the pencil prompt', async ({ page }) => {
  await bootNeu(page, { ...BASE, type: 'Group Trip', name: 'Lake weekend', date: quietDateIn(30), endDate: quietDateIn(32), startTime: '' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const ask = page.locator('[data-day-question="start-time"]').first();
  await ask.scrollIntoViewIfNeeded();
  await expect(ask.locator('[data-day-ask-source]')).toHaveText(/^Everyone arrives at .+, from the group trip playbook\s*sample\./);
  expect(await ask.innerText()).not.toMatch(/doors/i);
});
