// ─── A FINISHED STEP IS CROSSED OUT AND FOLDED AWAY (owner, iPad, 12/6/2026) ──
// "Finished items need to be crossed. Sections collapsed." The calendar's day
// list showed done steps at full weight beside the open ones: the strike was in
// the stylesheet, but a step's name is a button, and a line drawn on the row
// does not reach into a button. Now a done step's name is struck, and a day's
// done steps fold under one "N done" row the host can open. Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-cal-done', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a', task: 'Borrow the chairs', leadDays: -28, done: true },
    { id: 'b', task: 'Buy the candles', leadDays: -28, done: true },
    { id: 'c', task: 'Iron the tablecloth', leadDays: -28 },
    { id: 'd', task: 'Polish the silver', leadDays: -28 },
  ],
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`the picked day folds its done steps under "2 done", and each is crossed out — ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', 'month');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  const iso = dateIn(2);
  for (let i = 0; i < 2 && !(await cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`).count()); i += 1) {
    await cal.getByRole('button', { name: 'Next month' }).click();
  }
  await cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`).click();
  const day = cal.locator('[data-cal-picked]');
  for (const t of ['Iron the tablecloth', 'Polish the silver']) await expect(day.getByText(t)).toBeVisible();
  for (const t of ['Borrow the chairs', 'Buy the candles']) await expect(day.getByText(t)).toBeHidden();
  const fold = day.locator('[data-cal-done-fold]');
  await expect(fold).toHaveText(/^2 done/);
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  for (const t of ['Borrow the chairs', 'Buy the candles']) {
    const name = day.getByText(t);
    await expect(name).toBeVisible();
    expect(await name.evaluate((el) => getComputedStyle(el).textDecorationLine)).toContain('line-through');
  }
  expect(await day.getByText('Iron the tablecloth').evaluate((el) => getComputedStyle(el).textDecorationLine)).not.toContain('line-through');
  // A done step is a tick inside its circle; an open one an empty circle (glyph audit W1).
  await expect(day.locator('[data-cal-check][aria-pressed="true"] [data-glyph="ringDone"]')).toHaveCount(2);
  await expect(day.locator('[data-cal-check][aria-pressed="false"] [data-glyph="ring"]')).toHaveCount(2);
});
