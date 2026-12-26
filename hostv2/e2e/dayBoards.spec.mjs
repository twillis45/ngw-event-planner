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

test('TD9 If something goes wrong: each line is a card with the authority it is quoted from', async ({ page }) => {
  // the incident plan lives on the live day, under More for today
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...BASE, date: '2026-12-19', startTime: '8:00 AM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  await page.locator('[data-neu-live-more]').first().click(); await page.waitForTimeout(600);
  const sheetRow = page.locator('[data-neu-more-sheet]').getByRole('button', { name: /If something goes wrong|Everything|full list/i }).first();
  if (!(await page.locator('[data-neu-incident]').first().count()) && (await sheetRow.count())) { await sheetRow.click(); await page.waitForTimeout(600); }
  const fold = page.locator('[data-day-more]').first();
  if ((await fold.count()) && !(await fold.evaluate((d) => d.open))) { await fold.locator('summary').click(); await page.waitForTimeout(400); }
  const plan = page.locator('[data-neu-incident]').first();
  await plan.scrollIntoViewIfNeeded();
  await expect(plan.getByRole('heading', { name: 'If something goes wrong' })).toBeVisible();
  await expect(plan.getByText('Sources kept')).toBeVisible();
  const first = plan.locator('[data-ip-line="call"]');
  await expect(first).toContainText('When it’s a 911 call');
  await expect(first.locator('[data-ip-source]')).toHaveText(/^Source · .+/);
  const lines = await plan.locator('[data-ip-line]').count();
  expect(lines).toBeGreaterThanOrEqual(4);
  expect(await plan.locator('[data-ip-line] [data-ip-source]').count()).toBe(lines);
  await inkAndLight(page, '[data-neu-incident]');
  await noSideScroll(page);
});

// Owner 12/26/2026, "Stack the 13-inch Day like the 11-inch": upright, the dial and its keys sit on top and the whole day runs under them in two
// columns, beside the sidebar. A landscape iPad keeps the day beside the dial.
for (const [width, height, stacked] of [[1024, 1366, true], [1032, 1376, true], [1024, 768, false]]) test('TD5 at ' + width + 'x' + height + ': the day is ' + (stacked ? 'under' : 'beside') + ' the dial, and the sidebar stays', async ({ page }) => {
  await page.setViewportSize({ width, height });
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...BASE, date: '2026-12-19', startTime: '8:00 AM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
  await expect(page.locator('[data-shell-side]')).toBeVisible();
  const dial = await page.locator('[data-neu-dial]').first().boundingBox();
  const main = await page.locator('.neu-vp-main').boundingBox();
  const day = await page.locator('.neu-vp-day').boundingBox();
  const rows = await page.locator('.neu-vp-item:visible').evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))].length);
  if (stacked) {
    expect(day.y, 'the whole day starts under the dial and its keys').toBeGreaterThanOrEqual(main.y + main.height);
    expect(rows, 'in two columns').toBe(2);
    expect(dial.width, 'the dial is not squeezed: wider than a third of the screen it sits on').toBeGreaterThan(main.width / 3);
    expect(main.width, 'the dial’s column is the whole plate, as wide as the list under it').toBeGreaterThanOrEqual(day.width - 1);
  } else {
    expect(day.x, 'the day is beside the dial').toBeGreaterThanOrEqual(main.x + main.width);
    expect(rows, 'one column of moments').toBe(1);
  }
  await noSideScroll(page);
  await page.screenshot({ path: new URL('../review-shots/day13/' + width + 'x' + height + '.png', import.meta.url).pathname });
});
