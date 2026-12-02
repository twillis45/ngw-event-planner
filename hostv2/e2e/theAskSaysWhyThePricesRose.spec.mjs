// ─── THE ASK SAYS WHY THE PRICES ROSE, AND SAYS "COVERS YOUR PLAN" ONCE ──────
// Live check .16 (12/1/2026), on the budget question:
//  - On a Christmas-week date the tiers rise (Lean $200 → $300, Mid $500 → $700,
//    All-out $800 → $1,100) and nothing on the ask said why. It now says so in
//    one short line, in getDatePremium's own words ("Christmas week prices"),
//    and only when a premium moves the figure.
//  - The selected tier read "Covers your plan" twice: the added "covers" row is
//    named that, and it carried the same words again as its note.
// Dates: the next Dec 23 (Christmas week) and the next Jan 5 (no premium) from
// today, so the plan is never in the past. Made-up plan; every non-GET request
// is aborted.
import { test, expect, settled } from './fixtures.mjs';

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nextOn = (month, day) => {
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const d = new Date(now.getFullYear(), month, day, 12);
  if (d.getTime() - now.getTime() < 2 * 86400000) d.setFullYear(d.getFullYear() + 1);
  return ymd(d);
};
const XMAS = nextOn(11, 23); // Dec 23: Christmas week
const QUIET = nextOn(0, 5);  // Jan 5: no premium (a quiet weekday outside every window)

const plan = (date) => ({
  id: 'E2E_ASK', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date,
  guestMode: 'count', guestEstimate: 14, guestCount: 14, guestCountSource: 'host',
  vendors: [], budget: [], timeline: [], guests: [],
});

const boot = async (page, vp, date) => {
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan(date));
  await page.goto('./?elegant=1');
  await settled(page);
  const fig = page.locator('[data-budget-fig]').first();
  await expect(fig).toBeVisible({ timeout: 15_000 });
  return fig.locator('xpath=ancestor::*[.//*[@role="radiogroup" or @role="listbox" or @aria-label="Budget"]][1]');
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`Christmas week: the ask says "Christmas week prices" — ${vp[0]}`, async ({ page }) => {
    await boot(page, vp, XMAS);
    const line = page.locator('[data-budget-premium]');
    await expect(line).toHaveCount(1);
    await expect(line).toHaveText('Christmas week prices');
  });

  test(`a date with no premium: no line, and "Covers your plan" appears once on its tier — ${vp[0]}`, async ({ page }) => {
    await boot(page, vp, QUIET);
    await expect(page.locator('[data-budget-premium]')).toHaveCount(0);
    const list = page.locator('[aria-label="Budget"]').first();
    await expect(list).toBeVisible();
    // The added "covers" row is on this plan (live check: Birthday, 14 guests).
    const covers = list.locator('[role="radio"], [role="option"], button, label').filter({ hasText: 'Covers your plan' });
    await expect(covers.first()).toBeVisible();
    const counts = await covers.evaluateAll((els) => els.map((el) => (el.innerText.match(/Covers your plan/g) || []).length));
    // Every option that says it, says it once.
    expect(Math.max(...counts)).toBe(1);
  });
}
