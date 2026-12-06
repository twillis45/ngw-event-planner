// ─── CALENDAR TITLES READ WHOLE (owner live check, 12/5/2026, D2) ───────────
// "The planning calendar must fit every viewport." The cut-off was fixed; the
// titles in it were not: at iPad width each month day named its items on one
// line with an ellipsis ("Confirm the final head…"), so the host could not read
// what was due without tapping the day.
//
// Swept on every view (Today, Week, Month) at the 11" iPad held sideways
// (1194x834) and upright (834x1194): every title the calendar draws shows its
// whole text. Measured as clipping (scrollWidth over clientWidth, and an
// ellipsis that hides text), never as pixel widths, so CI's Liberation Sans and
// a laptop's Inter fail and pass for the same reason.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

// Realistically long names: a step a host writes out, and a vendor promise.
const LONG_STEP = 'Confirm the final headcount and dietary needs with Rosewood Catering';
const LONG_STEP_2 = 'Pick up the rented folding chairs and linens from Party Central';
const EV = {
  id: 'cust-cal-long', name: 'Grandma Rosa’s 90th Birthday Celebration at the Lakeside Pavilion',
  type: 'Birthday', date: dateIn(8), createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  guestMode: 'count', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 't1', task: LONG_STEP, week: 'day before', done: false },
    { id: 't2', task: LONG_STEP_2, week: 'day before', done: false },
  ],
};
const STEP_DAY = dateIn(7);

// Every title element the calendar draws, and how each reads.
const measure = (page) => page.evaluate(() => {
  const root = document.querySelector('[data-calendar]');
  const els = [...root.querySelectorAll('.cal-names span, .cal-text, .cal-open, .cal-trow-nm, .cal-range')];
  return els.filter((el) => el.getClientRects().length && el.textContent.trim()).map((el) => {
    const cs = getComputedStyle(el);
    const clipsX = cs.overflowX !== 'visible';
    return {
      cls: el.className, text: el.textContent.trim(),
      scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
      ellipsis: cs.textOverflow === 'ellipsis', clipsX, nowrap: /nowrap|pre/.test(cs.whiteSpace),
    };
  });
});

for (const vp of [{ width: 1194, height: 834 }, { width: 834, height: 1194 }]) {
  test(`every calendar title reads whole at ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1');
    await settled(page);
    await openSectionByName(page, 'Calendar');
    const cal = page.locator('[data-calendar]');
    await expect(cal).toBeVisible();

    const views = {};
    // MONTH, on the month holding the steps' day.
    await cal.getByRole('button', { name: 'Month', exact: true }).click();
    await expect(cal.locator('[data-cal-month]')).toBeVisible();
    const cell = cal.locator(`.cal-cell[data-date="${STEP_DAY}"]:not(.is-out)`);
    if (!await cell.count()) await cal.getByRole('button', { name: 'Next month' }).click();
    await expect(cell).toBeVisible();
    // The day names its items (iPad), each in full text.
    const names = cell.locator('.cal-names span');
    await expect(names).toHaveCount(2);
    expect(await names.allTextContents()).toEqual([LONG_STEP, LONG_STEP_2]);
    await cell.click();
    views.month = await measure(page);
    // The grid itself fits: no day pushes the month sideways.
    const grid = await cal.locator('[data-cal-month]').evaluate((g) => ({ sw: g.scrollWidth, cw: g.clientWidth }));
    expect(grid.sw, 'the month grid scrolls sideways').toBeLessThanOrEqual(grid.cw + 1);

    // WEEK, on the week holding the steps' day.
    await cal.getByRole('button', { name: 'Week', exact: true }).click();
    const week = cal.locator('[data-cal-week]');
    await expect(week).toBeVisible();
    if (!await week.locator(`[data-date="${STEP_DAY}"]`).count()) await cal.getByRole('button', { name: 'Next week' }).click();
    await expect(week.locator(`[data-date="${STEP_DAY}"]`)).toContainText(LONG_STEP);
    views.week = await measure(page);

    // TODAY.
    await cal.getByRole('button', { name: 'Today', exact: true }).click();
    views.today = await measure(page);

    for (const [view, rows] of Object.entries(views)) {
      expect(rows.length, `${view}: no titles measured`).toBeGreaterThan(0);
      for (const r of rows) {
        const clipped = r.scrollWidth > r.clientWidth + 1;
        expect(clipped && (r.clipsX || r.ellipsis), `${view} at ${vp.width}: "${r.text}" (${r.cls}) is cut off: ${r.scrollWidth} > ${r.clientWidth}`).toBe(false);
        // An ellipsis on one line is a title waiting to be cut: titles wrap.
        expect(r.ellipsis && r.nowrap && r.clipsX, `${view} at ${vp.width}: "${r.text}" (${r.cls}) is set to end in an ellipsis`).toBe(false);
      }
    }
  });
}
