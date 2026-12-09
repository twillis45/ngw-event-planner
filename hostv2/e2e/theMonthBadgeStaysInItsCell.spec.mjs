// ─── THE MONTH'S "+N" STAYS INSIDE ITS DAY (owner, 12/8/2026) ──────────────────
// At 390 a busy day's three dots and "+4" were wider than the cell: the "+4"
// spilled past the cell's border and "+1" touched it. The marks are one row in
// a cell about 47px wide, so a day with more than three open things must keep
// the dots and the badge inside the cell's own box, however many are behind it
// ("9+" past nine), at the phone widths this runs. Measured, not looked at.
// Made-up plan; every request that is not a GET is aborted.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const many = (prefix, n, leadDays) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, task: `${prefix} thing ${i + 1}`, leadDays }));
const EV = {
  id: 'cust-month-badge', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    ...many('one', 4, -29),     // day +1: one behind the three dots
    ...many('four', 7, -28),    // day +2: four or more behind them
    ...many('ten', 14, -27),    // day +3: past nine behind them
  ],
};

const boot = async (page, w) => {
  await page.setViewportSize({ width: w, height: 844 });
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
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
  await expect(cal.locator('[data-cal-month]')).toBeVisible();
  return cal;
};
const cellFor = async (cal, iso) => {
  for (let i = 0; i < 2 && !(await cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`).count()); i += 1) {
    await cal.getByRole('button', { name: 'Next month' }).click();
  }
  return cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`);
};

for (const w of [390, 360]) {
  test(`the +N badge and the dots sit inside their day's cell — ${w}`, async ({ page }) => {
    const cal = await boot(page, w);
    for (const [days, min] of [[1, 1], [2, 4], [3, 10]]) {
      const cell = await cellFor(cal, dateIn(days));
      const n = Number(await cell.locator('[data-cal-dots]').getAttribute('data-cal-dots'));
      expect(n - 3, `day +${days}: the premise, at least ${min} behind the dots`).toBeGreaterThanOrEqual(min);
      const more = cell.locator('.cal-more');
      await expect(more).toHaveText(n - 3 > 9 ? '9+' : `+${n - 3}`);
      const r = await cell.evaluate((el) => {
        const c = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        // The cell's own padding box: inside its border, with its padding left clear.
        const edge = (side) => parseFloat(cs[`border${side}Width`]) + parseFloat(cs[`padding${side}`]);
        const inner = { l: c.left + edge('Left'), r: c.right - edge('Right') };
        const box = (sel) => { const b = el.querySelector(sel).getBoundingClientRect(); return { l: b.left, r: b.right }; };
        return { inner, dots: box('.cal-dots'), more: box('.cal-more'), scroll: el.scrollWidth - el.clientWidth };
      });
      for (const k of ['dots', 'more']) {
        expect(r[k].l, `day +${days}: ${k} starts inside the cell`).toBeGreaterThanOrEqual(r.inner.l - 0.5);
        expect(r[k].r, `day +${days}: ${k} ends inside the cell`).toBeLessThanOrEqual(r.inner.r + 0.5);
      }
      expect(r.scroll, `day +${days}: nothing in the cell overflows it`).toBeLessThanOrEqual(0);
    }
  });
}
