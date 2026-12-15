// ─── THE EVENT DAY FITS ITS MARKS (owner 12/15/2026 12:55, zoomed month cell: "circle doesn't work for this calendar") ───────────
// The event day wore a 2px circle. A circle is narrower at the bottom than the day, so three marks and "+2" crossed its lower arc.
// Now it is one rounded rectangle that follows the day (the Today key's radius family), drawn outside the day so the whole marks row
// sits inside it. Measured at 1440x900, 1180x820, 820x1180 and 390x844, light and dark, for the event day with marks, with none,
// and when it is also today. Clearance is the signed distance from each corner of the marks row to the outline's outer edge
// (rounded-rectangle distance, so a circle and a rectangle are judged by one rule). The key's swatch must be the same style as the cell's.
import fs from 'node:fs';
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const VPS = [
  { name: 'D', width: 1440, height: 900 }, { name: 'IL', width: 1180, height: 820 },
  { name: 'IP', width: 820, height: 1180 }, { name: 'P', width: 390, height: 844 },
];
const DAYS = { '2026-12-14': -2, '2026-12-16': 0 };
const step = (id, day) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: DAYS[day] });
const base = (extra) => ({
  id: 'e2e-event-day', name: 'Event day plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], ...extra,
});
const CASES = [
  { name: 'three marks and +N', at: '2026-12-15T10:00:00', event: base({ timeline: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].map((i) => step(i, '2026-12-16')) }), marks: true },
  { name: 'no marks', at: '2026-12-15T10:00:00', event: base({ date: '2026-12-20', timeline: [] }), marks: false, day: '2026-12-20' },
  { name: 'also today, with marks', at: '2026-12-15T10:00:00', event: base({ timeline: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].map((i) => step(i, '2026-12-16')) }), marks: true, today: true },
];

const open = async (page, vp, theme, c) => {
  await bootDay(page, vp, { at: c.at, event: c.event, theme });
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
  else await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
  if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
  await expect(page.locator('[data-cal-month]')).toBeVisible();
  await page.waitForTimeout(400);
  // On the event day the app opens on The Day, so "also today" is made by moving the clock a day once the month is up and redrawing it.
  if (c.today) {
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
    await page.getByRole('button', { name: 'Next month' }).click(); await page.getByRole('button', { name: 'Previous month' }).click();
    await expect(page.locator('.cal-cell.is-today[data-date="2026-12-16"]')).toHaveCount(1);
  }
};

// Everything measured in the page: the outline's box and radius (the ::after now, the cell's own ring before), the marks row's corners,
// and the signed clearance from those corners to the outline's outer edge.
const MEASURE = (iso) => `(() => {
  const cell = document.querySelector('.cal-cell[data-date="${iso}"]:not(.is-out)');
  const cr = cell.getBoundingClientRect();
  const after = getComputedStyle(cell, '::after');
  const hasAfter = after.content !== 'none' && after.content !== 'normal';
  const cs = getComputedStyle(cell);
  // the outline box: the ::after's inset from the cell, else (the old ring) the cell itself
  const px = (v) => parseFloat(v) || 0;
  const o = hasAfter ? { l: cr.left + px(after.left), t: cr.top + px(after.top), r: cr.right - px(after.right), b: cr.bottom - px(after.bottom) } : { l: cr.left, t: cr.top, r: cr.right, b: cr.bottom };
  const ring = hasAfter ? after : cs;
  const radius = Math.min(px(ring.borderTopLeftRadius), (o.r - o.l) / 2, (o.b - o.t) / 2);
  const cx = (o.l + o.r) / 2, cy = (o.t + o.b) / 2, hx = (o.r - o.l) / 2, hy = (o.b - o.t) / 2;
  const sd = (x, y) => { const qx = Math.abs(x - cx) - (hx - radius), qy = Math.abs(y - cy) - (hy - radius); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius; };
  const dots = cell.querySelector('.cal-dots');
  const target = (dots || cell.querySelector('.cal-num')).getBoundingClientRect();
  const corners = [[target.left, target.top], [target.right, target.top], [target.left, target.bottom], [target.right, target.bottom]];
  const clearance = -Math.max(...corners.map(([x, y]) => sd(x, y)));
  // the number sits inside too
  const nr = cell.querySelector('.cal-num').getBoundingClientRect();
  const numClear = -Math.max(...[[nr.left, nr.top], [nr.right, nr.top], [nr.left, nr.bottom], [nr.right, nr.bottom]].map(([x, y]) => sd(x, y)));
  const sw = document.querySelector('[data-key-kind="day"] [data-key-swatch]');
  const swc = sw ? getComputedStyle(sw) : null;
  return { hasAfter, hasMarks: !!dots, clearance: Math.round(clearance * 10) / 10, numClear: Math.round(numClear * 10) / 10, radius, box: [Math.round(o.r - o.l), Math.round(o.b - o.t)],
    ring: { shadow: ring.boxShadow, radius: ring.borderTopLeftRadius }, swatch: swc ? { shadow: swc.boxShadow, radius: swc.borderTopLeftRadius, side: Math.min(sw.getBoundingClientRect().width, sw.getBoundingClientRect().height) } : null,
    raised: cs.boxShadow + ' | ' + cs.borderTopColor,
    plain: (() => { const q = document.querySelector('.cal-cell:not(.is-out):not(.has-event):not(.is-today)'); const qs = getComputedStyle(q); return qs.boxShadow + ' | ' + qs.borderTopColor; })() };
})()`;

for (const theme of ['light', 'dark']) for (const vp of VPS) for (const c of CASES) {
  test(`event day, ${c.name}, ${theme} ${vp.name} ${vp.width}x${vp.height}: its marks sit inside a rounded outline, 4px clear`, async ({ page }) => {
    await open(page, vp, theme, c);
    const iso = c.day || '2026-12-16';
    const m = await page.evaluate(MEASURE(iso));
    console.log(`MEASURE ${c.name} ${theme} ${vp.name}: outline ${m.box.join('x')} r${m.radius}, clearance ${m.clearance}px (${m.hasMarks ? 'marks row' : 'number'}), number ${m.numClear}px`);
    expect(m.hasMarks, 'the case has the marks it names').toBe(c.marks);
    expect(m.clearance, 'the marks row is 4px clear of the outline on every side').toBeGreaterThanOrEqual(4);
    expect(m.numClear, 'the day number is clear of it too').toBeGreaterThanOrEqual(4);
    // not a circle: the outline's corner radius is the key's, never the pill's
    expect(m.radius, 'the outline is a rounded rectangle, not a circle').toBeLessThanOrEqual(TOK.radius.key);
    expect(m.hasAfter, 'the outline is the cell\'s own rule').toBe(true);
    // one rule: the key's swatch wears the cell's outline style
    expect(m.swatch, 'the key has the swatch').not.toBeNull();
    expect(m.swatch.shadow, 'swatch outline = cell outline').toBe(m.ring.shadow);
    const sr = parseFloat(m.swatch.radius), cr = parseFloat(m.ring.radius);
    expect(sr, 'the swatch is a rounded rectangle too, never a circle').toBeLessThan(m.swatch.side / 2 - 2);
    expect(Math.abs(sr - cr * 0.28), 'swatch radius = the cell outline radius token, scaled to the swatch').toBeLessThan(0.6);
    if (c.today) expect(m.raised, 'today still wears its own mark (raised key on the plate, steel edge on the phone), unchanged by the outline').not.toBe(m.plain);
  });
}
