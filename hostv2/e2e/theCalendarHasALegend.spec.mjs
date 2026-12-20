// ─── THE CALENDAR HAS A LEGEND (owner 12/15/2026 10:09, screenshot of the month: "yellow circles can't be read. cal needs a legend.") ──
// The month grid draws three kinds of mark under a day number: a LATE step (amber), a step still due (grey dot), and "+N" when a
// day holds more than three. Today is a raised key, the event day wears a ring. Nothing said so, and the late mark was a thin 9px
// hollow amber ring. This spec MEASURES, in a real browser, at four sizes and both themes:
//   - every mark kind a seeded month shows has one legend entry with the SAME computed color and shape;
//   - each mark's outline clears 3:1 against the well it sits on (WCAG 1.4.11), legend words clear 4.5:1;
//   - the legend has an accessible name, is in the tab order, and does not push Done out of reach;
//   - the day cells say today / the day / how many are late in their label (the marks are aria-hidden).
// The plan is made up. Owner's dates: today 12/15, the event 12/16, steps late on 12/11-12/14, due 12/15, 12/16 and 1/1.
import fs from 'node:fs';
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const VPS = [
  { name: 'D', width: 1440, height: 900 },
  { name: 'IL', width: 1180, height: 820 },
  { name: 'IP', width: 820, height: 1180 },
  { name: 'P', width: 390, height: 844 },
];
// A step's day is the event's date plus its leadDays (lib/planCalendar): the event is 12/16, so Dec 11 is -5.
const DAYS = { '2026-12-09': -7, '2026-12-11': -5, '2026-12-12': -4, '2026-12-13': -3, '2026-12-14': -2, '2026-12-15': -1, '2026-12-16': 0, '2027-01-01': 16 };
const step = (id, day, extra = {}) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: DAYS[day], ...extra });
const EVENT = {
  id: 'e2e-cal-legend', name: 'Cal legend plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host',
  guests: [], vendors: [], budget: [],
  timeline: [
    step('a1', '2026-12-11'), step('a2', '2026-12-11'), step('a3', '2026-12-11'), step('a4', '2026-12-11'),
    step('b1', '2026-12-12'), step('b2', '2026-12-12'), step('b3', '2026-12-12'),
    step('c1', '2026-12-13'), step('c2', '2026-12-13'), step('c3', '2026-12-13'),
    step('d1', '2026-12-14'), step('d2', '2026-12-14'), step('d3', '2026-12-14'),
    step('e1', '2026-12-15'),
    step('f1', '2026-12-16'), step('f2', '2026-12-16'), step('f3', '2026-12-16'), step('f4', '2026-12-16'), step('f5', '2026-12-16'), step('f6', '2026-12-16'), step('f7', '2026-12-16'), step('f8', '2026-12-16'),
    step('g1', '2027-01-01'), step('g2', '2027-01-01'), step('g3', '2027-01-01'), step('g4', '2027-01-01'),
    step('h1', '2026-12-09', { done: true }),
  ],
};
const AT = '2026-12-15T10:00:00';
const SHOTS = new URL('../review-shots/cal-legend/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });

const open = async (page, vp, theme) => {
  await bootDay(page, vp, { at: AT, event: EVENT, theme });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
  else await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
  // below 1024 the depth look leads with the rail; "Show the month" brings the grid (and its key) in
  if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
  await expect(page.locator('[data-cal-month]')).toBeVisible();
  await page.waitForTimeout(400);
};

// Colors are read back through a canvas so color-mix() and oklab come out as plain sRGB; contrast is WCAG 2.x.
const MEASURE = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const under = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  const outline = (el) => { const s = getComputedStyle(el); if (el instanceof SVGElement) { const edge = el.querySelector('.cal-mlate-edge'); return rgba(edge ? getComputedStyle(edge).stroke : s.color); } return parseFloat(s.borderTopWidth) > 0 ? rgba(s.borderTopColor) : rgba(s.backgroundColor); };
  const shape = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, radius: s.borderTopLeftRadius, border: s.borderTopWidth, fill: rgba(s.backgroundColor).join(','), edge: outline(el).join(',') }; };
  // what the marks sit on: the month's own well where it has one (the plate's carved well), else the page behind it (a phone)
  const well = (el) => { const m = el.closest('[data-cal-month]'); for (let n = m; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  return { rgba, ratio, under, well, outline, shape };
})()`;

// What each mark kind is, and how to find the real one in the month and its swatch in the legend.
const KINDS = {
  late: { mark: '[data-cal-month] .cal-mlate', key: '[data-key-kind="late"]' },
  due: { mark: '[data-cal-month] .cal-mdot', key: '[data-key-kind="due"]' },
  more: { mark: '[data-cal-month] .cal-more', key: '[data-key-kind="more"]' },
};

for (const theme of ['light', 'dark']) {
  for (const vp of VPS) {
    test(`Calendar legend, ${theme} ${vp.name} ${vp.width}x${vp.height}: every mark is explained, measured, and the marks clear 3:1`, async ({ page }) => {
      await open(page, vp, theme);
      const legend = page.locator('[data-neu-cal-key]');
      const lm = await page.evaluateHandle(MEASURE);

      // the seeded month shows all three mark kinds (so the assertions below are not vacuous)
      for (const [k, q] of Object.entries(KINDS)) expect(await page.locator(q.mark).count(), 'the seeded month shows a ' + k + ' mark').toBeGreaterThan(0);
      const row = await page.evaluate(() => [...document.querySelectorAll('.cal-cell[data-date]')].map((c) => ({ d: c.dataset.date, marks: c.querySelectorAll('.cal-mlate').length + ':' + c.querySelectorAll('.cal-mdot').length + ':' + (c.querySelector('.cal-more') || { textContent: '' }).textContent })));
      const by = Object.fromEntries(row.map((r) => [r.d, r.marks]));
      expect(by['2026-12-11'], 'Dec 11: three late + 1 more').toBe('3:0:+1');
      // (the Cookout's own checklist adds a few steps of its own, so these are shapes, not exact counts)
      expect(by['2026-12-15'], 'Dec 15 (today): dots, none late').toMatch(/^0:[1-3]:/);
      expect(by['2026-12-16'], 'Dec 16: three dots + more').toMatch(/^0:3:\+\d+$/);
      expect(by['2027-01-01'], 'Jan 1 (next month): three dots + more').toMatch(/^0:3:\+\d+$/);

      // 2b. where a day has room (481px and up) its marks are not clipped: three late rings and "+N" all show
      if (vp.width > 480) {
        const clipped = await page.evaluate(() => [...document.querySelectorAll('.cal-dots')].filter((d) => d.scrollWidth > d.clientWidth + 1).map((d) => d.closest('.cal-cell').dataset.date + ' (' + d.scrollWidth + ' in ' + d.clientWidth + ')'));
        expect(clipped, 'days whose marks are clipped').toEqual([]);
      }

      // 3. contrast: the mark's outline against the well it sits on, >= 3:1 (WCAG 1.4.11); +N is text, >= 4.5:1
      const well = await page.locator(KINDS.due.mark).first().evaluate((el, f) => f.well(el), lm);
      const figs = {};
      for (const k of ['late', 'due']) {
        figs[k] = await page.locator(KINDS[k].mark).first().evaluate((el, f) => f.ratio(f.outline(el), f.well(el)), lm);
        expect.soft(figs[k], k + ' mark outline vs its well, ' + theme + ' ' + vp.name).toBeGreaterThanOrEqual(3);
      }
      figs.more = await page.locator(KINDS.more.mark).first().evaluate((el, f) => f.ratio(f.rgba(getComputedStyle(el).color), f.well(el)), lm);
      expect.soft(figs.more, '+N text vs its well').toBeGreaterThanOrEqual(4.5);
      console.log(`MEASURE ${theme} ${vp.name}: late ${figs.late.toFixed(2)}:1, dot ${figs.due.toFixed(2)}:1, +N ${figs.more.toFixed(2)}:1, well ${well.slice(0, 3)}`);

      // 1. a legend, with a name, in the tab order; one entry per kind of mark
      await expect(legend, 'a legend is on the month').toBeVisible();
      expect(await legend.getAttribute('role')).toBe('group');
      expect((await legend.getAttribute('aria-label')) || '').toMatch(/mark/i);
      expect(await legend.evaluate((el) => el.tabIndex), 'the legend is in the tab order').toBe(0);
      for (const k of ['late', 'due', 'more', 'today', 'day']) await expect(legend.locator(`[data-key-kind="${k}"]`), 'legend entry: ' + k).toHaveCount(1);
      // a keyboard user reaches it by Tab, in a bounded walk from the month's previous key
      await page.locator('.cal-nav button').first().focus();
      let reached = false;
      for (let i = 0; i < 80 && !reached; i++) { await page.keyboard.press('Tab'); reached = await legend.evaluate((el) => el === document.activeElement || el.contains(document.activeElement)); }
      expect(reached, 'Tab reaches the legend').toBe(true);

      // 2. same color and shape: the legend swatch is drawn by the same rule as the mark
      for (const k of ['late', 'due']) {
        // The widest mark of its kind: in a crowded phone cell a late ring shrinks by design (neu.css .cal-dots .cal-mlate, flex:0 1 auto),
        // and the Calendar now also places the plan's calls (12/18/2026), so the first one in the month may be a shrunk one.
        const all = await page.locator(KINDS[k].mark).evaluateAll((els, f) => els.map((el) => f.shape(el)).sort((a, b) => b.w - a.w), lm);
        const mark = all[0];
        const swatch = await legend.locator(KINDS[k].key + ' [data-key-swatch]').evaluate((el, f) => f.shape(el), lm);
        expect(swatch, k + ' swatch matches its mark (color and shape)').toEqual(mark);
        // A FLOOR: the widest mark is the one compared, so a mark that shrank by mistake must still fail. A crowded cell may squeeze one
        // by design, but never below nine tenths of the swatch.
        expect(all[all.length - 1].w, k + ' no mark is squeezed under 90% of its swatch').toBeGreaterThanOrEqual(swatch.w * 0.9);
      }
      const moreMark = await page.locator(KINDS.more.mark).first().evaluate((el) => { const s = getComputedStyle(el); return { c: s.color, w: s.fontWeight }; });
      const moreKey = await legend.locator(KINDS.more.key + ' [data-key-swatch]').evaluate((el) => { const s = getComputedStyle(el); return { c: s.color, w: s.fontWeight }; });
      expect(moreKey, '+N swatch matches the +N mark').toEqual(moreMark);

      const words = await legend.evaluate((el, f) => [...el.querySelectorAll('[data-key-word], [data-key-says]')].map((w) => ({ t: w.textContent.trim(), r: f.ratio(f.rgba(getComputedStyle(w).color), f.under(w)) })), lm);
      expect(words.length, 'the legend has words').toBeGreaterThanOrEqual(5);
      for (const w of words) expect(w.r, 'legend text "' + w.t + '" >= 4.5:1').toBeGreaterThanOrEqual(4.5);

      // 4. not color alone: each entry carries a word; the late entry's word says what it means
      await expect(legend.locator('[data-key-kind="late"]')).toContainText(/late/i);
      await expect(legend.locator('[data-key-kind="late"]')).toContainText(/needs you/i);
      await expect(legend.locator('[data-key-kind="more"]')).toContainText(/more/i);
      await expect(legend.locator('[data-key-kind="today"]')).toContainText(/today/i);

      // 5. the cell labels: the marks are aria-hidden, so the label carries the count, the late count, today and the day
      expect(await page.locator('.cal-dots').first().getAttribute('aria-hidden')).toBe('true');
      expect(await page.locator('.cal-cell[data-date="2026-12-11"]').getAttribute('aria-label')).toMatch(/^Friday, December 11, \d+ items, \d+ late$/);
      expect(await page.locator('.cal-cell[data-date="2026-12-15"]').getAttribute('aria-label')).toMatch(/^Tuesday, December 15, today, \d+ items?$/);
      expect(await page.locator('.cal-cell[data-date="2026-12-16"]').getAttribute('aria-label')).toContain('the day');

      // 6. layout: the legend is inside its plate, short, nothing runs sideways, and the way out is still in reach
      const lr = await legend.evaluate((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height }; });
      expect(lr.l, 'legend inside the viewport').toBeGreaterThanOrEqual(0);
      expect(lr.r).toBeLessThanOrEqual(vp.width);
      expect(lr.h, 'compact: at most three lines').toBeLessThanOrEqual(96);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
      const plate = await page.locator('.neu-cal-plate.is-month, [data-calendar]').first().evaluate((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right }; });
      expect(lr.l).toBeGreaterThanOrEqual(plate.l - 1);
      expect(lr.r).toBeLessThanOrEqual(plate.r + 1);
      // Done: wide screens draw it in the foot; below that it is the sheet's own head key. Scroll it into view: it must be reachable.
      const done = vp.width >= 1024 ? page.locator('[data-cal-done]') : page.getByRole('dialog', { name: 'Calendar' }).getByRole('button', { name: 'Done', exact: true }).first();
      await done.scrollIntoViewIfNeeded();
      await expect(done, 'Done is still reachable').toBeVisible();
      const dr = await done.boundingBox();
      expect(dr.y + dr.height, 'Done sits inside the viewport after scrolling to it').toBeLessThanOrEqual(vp.height + 1);
      expect(dr.y).toBeGreaterThanOrEqual(0);
      await page.screenshot({ path: SHOTS + `${theme}-${vp.name}.png` });
    });
  }
}
