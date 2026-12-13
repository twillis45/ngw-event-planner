// ─── THE DAY, THE BOARDS: TD1 "Is 3 PM right?" and TD5 Live (?neu=1) ──────────────────────────────────────────────
// TD1: the pencil prompt says how many moments it penciled, its lit key says what it does to the day, "Another time" is a
// quiet key, and one lit key. TD5: the dial, the done count, the lit-or-not Done key, every control 44px, text 4.5:1.
// Made-up cookout plan; the clock is pinned for TD5. Phone and desktop projects. NOT red-proofed yet.
import { test, expect, quietDateIn, goToStage, pinToday } from './fixtures.mjs';
import { bootNeu, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

const BASE = { id: 'e2e-day', name: 'Test Cookout', type: 'Cookout', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };

test('TD1 Is 3 PM right?: the moments penciled, the lit key says what it does, Another time is quiet', async ({ page }) => {
  await bootNeu(page, { ...BASE, date: quietDateIn(4), startTime: '' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const ask = page.locator('[data-day-question="start-time"]').first();
  await ask.scrollIntoViewIfNeeded();
  await expect(ask).toContainText('Want me to pencil in times?');
  await expect(ask.locator('.neu-day-ask-q')).toHaveText(/^Is \d{1,2}(:\d\d)? ?[AP]M right\?$/);
  await expect(ask.locator('[data-day-ask-moments]')).toHaveText(/^\d+ moments from the playbook, worked back from doors\. They stay penciled until you say they’re right\.$/);
  const key = ask.getByRole('button', { name: 'That’s right — pencil the day from it' });
  await expect(key).toBeVisible();
  await expect(ask.getByRole('button', { name: 'Another time' })).toBeVisible();
  // one lit key in the plate: the lit key is the question's, "Another time" is not
  const lit = await ask.evaluate((root) => {
    return [...root.querySelectorAll('button')].filter((b) => /is-lit/.test(b.className)).map((b) => b.innerText.trim()); });
  expect(lit).toEqual(['That’s right — pencil the day from it']);
  await tapTargets(page, '[data-day-question="start-time"]');
  await inkAndLight(page, '[data-day-question="start-time"]');
  await noSideScroll(page);
  await key.click();
  await expect(page.locator('[data-day-question="start-time"]')).toHaveCount(0);
});

test('TD5 Live: the dial, what is done, the Done key and the next moments, measured', async ({ page }) => {
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...BASE, date: '2026-12-19', startTime: '8:00 AM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  await expect(page.getByText(/^Today · live/).first()).toBeVisible();
  await expect(page.locator('[data-neu-live-count]')).toHaveText(/^\d+ of \d+ done/);
  await expect(page.locator('[data-neu-dial]').first()).toBeVisible();
  const done = page.locator('[data-neu-live-done]');
  await expect(done).toHaveText(/^Done — /);
  expect((await done.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // the dial's ring dots are reached by the well's radial touch (theDepthLookIsAccessible), not as 7px buttons
  await tapTargets(page, '[data-neu-live-day]', '.neu-dial-dot');
  await inkAndLight(page, '[data-neu-live-day]');
  await noSideScroll(page);
});
