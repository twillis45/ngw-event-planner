// ─── ONE BOARD, ONE COUNT OF OPEN STEPS ─────────────────────────────────────
// Live check of 9009f21 (11/26/2026, 10:00 AM EST): a seeded Thanksgiving dated
// today, made 6 days ago. One Plan board read "20 things still open", "27 plan
// steps still open" and "Needs you — 9 overdue": three rules, labelled alike
// (owner: "App is lying somewhere"). Now every count of steps past their window
// on the board is the same number, in the same words, and the run-through says
// how many are left in all.
import { test, expect, settled, goToStage } from './fixtures.mjs';

const DAY = '2026-11-26';
const step = (id, leadDays, done = false) => ({ id, task: 'Probe step ' + id, leadDays, done });

test('the day-of board prints one past-their-window number everywhere', async ({ page }) => {
  await page.clock.setFixedTime(new Date(DAY + 'T10:00:00'));
  await page.addInitScript((date) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'open-probe');
    if (!localStorage.getItem('ngw-hostv2-custom-events')) {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
        id: 'open-probe', type: 'Thanksgiving', name: 'Open probe', date,
        createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
        startTime: '15:00', startTimeSource: 'host', guestCount: 7, guests: [], vendors: [], budget: [],
        timeline: [['a', -14], ['b', -10], ['c', -5, true], ['d', -3], ['e', -2], ['f', -1], ['g', 0], ['h', 3]]
          .map(([id, leadDays, done]) => ({ id, task: 'Probe step ' + id, leadDays, done: !!done })),
      }]));
    }
  }, DAY);
  await page.goto('?elegant=1');
  await settled(page);
  // On the day the app opens on The Day; the live check read Plan's board.
  const dayText = await page.locator('body').innerText();
  await goToStage(page, 'Plan');
  await settled(page);
  let text = dayText + '\n' + await page.locator('body').innerText();
  // On the new shell (the default since 12/1/2026) Plan is Next step, the
  // question alone, and the board (its run-through included) lives in Your plan.
  if (await page.locator('[data-shell-tabs], [data-shell-side]').count()) {
    await goToStage(page, 'Your plan');
    await settled(page);
    // On the phone the run-through sits far down Your plan, in a block the
    // browser skips painting until it nears the screen (content-visibility),
    // so its words are not in the page's text until she scrolls to it.
    const runThrough = page.locator('.db-rows').last();
    await runThrough.scrollIntoViewIfNeeded();
    await runThrough.evaluate((el) => new Promise((ok) => { const t = Date.now(); (function f() { if (el.innerText.trim() || Date.now() - t > 3000) ok(); else requestAnimationFrame(f); })(); }));   // painted
    text += '\n' + await page.locator('body').innerText();
  }
  // The old words are gone…
  expect(text).not.toMatch(/\d+ things? still open/);
  expect(text).not.toMatch(/\d+ plan steps? still open/);
  expect(text).not.toMatch(/\b\d+ overdue\b/);
  // …and every "past their window" on the board names one number.
  // (The runway's count line now says it like a friend, 12/10/2026 WM5: "Five things slid." — the same number, in words.)
  const WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const nums = [
    ...[...text.matchAll(/(\d+)(?: steps?)? past (?:its|their) window/g)].map((m) => Number(m[1])),
    ...[...text.matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+) things? slid\b/gi)].map((m) => WORD[m[1].toLowerCase()] || Number(m[1])),
  ];
  expect(nums.length).toBeGreaterThanOrEqual(2);
  expect(new Set(nums).size).toBe(1);
  // The run-through says how many are left in all, and the part is not larger than it.
  const left = text.match(/(\d+) plan steps? left/);
  expect(left).not.toBeNull();
  expect(Number(left[1])).toBeGreaterThanOrEqual(nums[0]);
});
