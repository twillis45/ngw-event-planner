// ─── THE CALENDAR IS A FULL-SCREEN PAGE, NOT A POP-UP (owner, 12/8/2026) ──────
// "The calendar has to use the entire screen, not a pop up." It was the shell's
// generic sheet (a dimmed scrim, a grabber, a Done, and on an iPad a floating
// 800px panel over the board). It is now a page of the part-page frame
// (PartsKitV2, the one mechanism Your plan's parts, Guests and The Day share):
// the pane's own back link, the title, and the one action ("Add a date") in the
// pane's bar on a tablet (UX_13 §2).
//
// What fails while it is a sheet: a `.sheet` or its scrim exists, the surface is
// not [data-parts-kit="calendar"], it does not fill the pane (the sidebar's right
// edge to the window's, top to bottom), a Done/grabber is drawn. Measured at 390
// (phone), 834x1194 and 1194x834 (iPad), 1440x900 (desktop), Today and Month,
// light and dark. Made-up plan; every request that is not a GET is aborted.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-cal-page', name: 'Backyard supper', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 't0', task: 'Call the rental company about the chairs', leadDays: -30 },
    { id: 't1', task: 'Confirm the final headcount with the caterer', leadDays: -28 },
    { id: 'late', task: 'Decide on the menu with everyone’s allergies', leadDays: -33 },
  ],
};
const VIEWPORTS = [[390, 844], [834, 1194], [1194, 834], [1440, 900]];

const boot = async (page, [w, h], theme, view) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.addInitScript(([e, th, v]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', v);
    localStorage.setItem('ngw-theme', th);
  }, [EV, theme, view]);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  await page.locator('[data-calendar]').waitFor();
  await page.waitForTimeout(700);   // the page's rise
};

for (const vp of VIEWPORTS) for (const theme of ['light', 'dark']) for (const view of ['today', 'month'])
test(`the calendar is a full-screen page, not a sheet — ${vp.join('x')} ${theme} ${view}`, async ({ page }) => {
  await boot(page, vp, theme, view);
  const [w, h] = vp;
  // (1) Not the shell's sheet: no sheet, no scrim, no grabber, no sheet Done.
  await expect(page.locator('.sheet, .sheet-scrim, .sheet-grabber, .sheet-done')).toHaveCount(0);
  const page_ = page.locator('[data-parts-kit="calendar"]');
  await expect(page_).toHaveCount(1);
  await expect(page.locator('[data-calendar]')).toBeVisible();
  expect(await page.locator('[data-calendar]').evaluate((el) => !!el.closest('.sheet'))).toBe(false);
  // (2) It fills the pane: from the sidebar's right edge (or 0) to the window's edge, top to bottom.
  const box = await page_.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const side = document.querySelector('.srail');
    const sr = side && getComputedStyle(side).display !== 'none' ? side.getBoundingClientRect() : null;
    // From 1280 the frame is an inset card: the page fills the frame, not the window.
    const wrap = document.querySelector('.stagewrap');
    const f = wrap && getComputedStyle(wrap).transform === 'none' ? wrap.getBoundingClientRect() : { top: 0, bottom: innerHeight, right: innerWidth };
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), side: sr && sr.width > 0 && sr.left >= 0 ? Math.round(sr.right) : 0,
      ft: Math.round(f.top), fb: Math.round(f.bottom), fr: Math.round(f.right) };
  });
  expect(Math.abs(box.t - box.ft), 'top').toBeLessThanOrEqual(2);
  expect(Math.abs(box.b - box.fb), 'bottom').toBeLessThanOrEqual(2);
  expect(Math.abs(box.r - box.fr), 'right edge').toBeLessThanOrEqual(2);
  expect(Math.abs(box.l - box.side), `left edge ${box.l} vs the sidebar's ${box.side}`).toBeLessThanOrEqual(1);
  // (3) Its own frame: a back link that names where it goes, the title, no dimmed page behind.
  await expect(page_.getByRole('button', { name: /^Back to / })).toBeVisible();
  await expect(page_.locator('h1.lt')).toHaveText('Calendar');
  // (4) The one action is in reach, 44 tall: the pane's bar on a tablet, the foot on a phone.
  const add = page_.getByRole('button', { name: 'Add a date', exact: true });
  await expect(add).toBeVisible();
  const a = await add.boundingBox();
  expect(a.height, 'Add a date is 44 tall').toBeGreaterThanOrEqual(43.5);
  if (w >= 600) expect(a.y, 'on a tablet it sits in the pane bar').toBeLessThan(80);
  else expect(a.y + a.height, 'on a phone it is in view').toBeLessThanOrEqual(h);
  // (5) No sideways scroll; the grid or list uses the pane (more than the old 780px column where there is room).
  const fit = await page.evaluate(() => { const d = document.scrollingElement; const v = document.querySelector('[data-parts-kit="calendar"] .view'); const c = document.querySelector('[data-calendar]').getBoundingClientRect(); return { page: d.scrollWidth - d.clientWidth, view: v ? v.scrollWidth - v.clientWidth : 0, cw: Math.round(c.width) }; });
  expect(fit.page, 'page sideways scroll').toBeLessThanOrEqual(1);
  expect(fit.view, 'calendar sideways scroll').toBeLessThanOrEqual(1);
  if (w >= 1000) expect(fit.cw, 'uses the pane width').toBeGreaterThan(780);
  // (6) The views are there.
  if (view === 'month') await expect(page.locator('[data-cal-month]')).toBeVisible();
  else await expect(page.locator('[data-calendar] [data-cal-today], [data-calendar] .cal-group-label').first()).toBeVisible();
});

// Leaving it: Back (the link), Escape and the device's Back each close the page and land on the plan, and the
// device's Back does not leave the app. The step's own sheet is a sheet over the page: Escape closes it only.
for (const vp of [[390, 844], [1194, 834]]) {
  test(`the calendar closes with its Back link, Escape and the device's Back — ${vp.join('x')}`, async ({ page }) => {
    await boot(page, vp, 'light', 'today');
    const kit = page.locator('[data-parts-kit="calendar"]');
    await kit.getByRole('button', { name: /^Back to / }).click();
    await expect(kit).toHaveCount(0);
    await openSectionByName(page, 'Calendar');
    await expect(kit).toHaveCount(1);
    await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    await expect(kit).toHaveCount(0);
    await openSectionByName(page, 'Calendar');
    await expect(kit).toHaveCount(1);
    const here = page.url();
    await page.goBack();
    await expect(kit).toHaveCount(0);
    expect(page.url().split('#')[0]).toBe(here.split('#')[0]);   // still in the app
  });
}

// ─── MONTH: THE GRID BESIDE THE DAY'S LIST AT 1024 AND UP (owner, 12/8/2026) ──
// Grid left, the picked day's list right, from 1024 (an iPad in landscape, a desktop pane);
// below 1024 one column, grid then list. Today's and Week's rows keep a readable measure
// instead of stretching the whole pane (the date tag far from its name).
for (const vp of [[1440, 900], [1194, 834], [1024, 768], [834, 1194], [390, 844]]) {
  test(`month: grid and day list ${vp[0] >= 1024 ? 'side by side' : 'in one column'} — ${vp.join('x')}`, async ({ page }) => {
    await boot(page, vp, 'light', 'month');
    const g = await page.locator('[data-cal-month]').boundingBox();
    const p = await page.locator('[data-cal-picked]').boundingBox();
    if (vp[0] >= 1024) {
      expect(p.x, 'the list is right of the grid').toBeGreaterThanOrEqual(g.x + g.width - 1);
      expect(Math.abs(p.y - g.y), 'level with the top of the grid, below only the past-due line').toBeLessThanOrEqual(140);
      expect(g.width, 'the grid keeps room for seven days').toBeGreaterThanOrEqual(340);
    } else {
      expect(p.y, 'the list is under the grid').toBeGreaterThanOrEqual(g.y + g.height - 1);
      expect(Math.abs(p.x - g.x)).toBeLessThanOrEqual(2);
    }
    const over = await page.evaluate(() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
    expect(over, 'no sideways scroll').toBeLessThanOrEqual(1);
  });
}

for (const view of ['today', 'week'])
test(`${view}: rows keep a readable width on a landscape tablet — 1194x834`, async ({ page }) => {
  await boot(page, [1194, 834], 'light', view);
  const sel = view === 'today' ? '[data-cal-today] .cal-rows' : '[data-cal-week]';
  const w = (await page.locator(sel).first().boundingBox()).width;
  expect(w, `${view} rows are not pane-wide`).toBeLessThanOrEqual(721);
});
