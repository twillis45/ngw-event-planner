// ─── THE CALENDAR SHOWS THE HOUR AND THE SKY ────────────────────────────────
// Owner, 11/18/2026: "Calendar should show on day and time of event. And
// weather should be wherever else in the app it's preferred and/or needed."
// The event day sat on its date with no hour, and an indoor event (a
// Friendsgiving at a friend's house) had no forecast anywhere in the app — the
// fetch ran for outdoor events only. Now: the event day shows its start time,
// and every event in the 14-day window gets the day's forecast as plain facts
// in the Calendar and in Date & time. The outdoor alerts (the weather pill,
// the rain plan) stay outdoor-only.
import { test, expect, settled, openSectionByName, dateIn, goToStage, openPartMore } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const ISO = dateIn(3);
const EV = (extra) => ({
  id: 'cust-cal-wx', name: 'Vida’s Friendsgiving', type: 'Friendsgiving', date: ISO,
  createdAt: new Date(Date.now() - 20 * 864e5).toISOString(),
  venue: 'Vida’s place', venueCity: 'Oxon Hill', venueState: 'MD', indoorOutdoor: 'indoor',
  guestMode: 'count', guestCount: 15, guests: [], vendors: [], budget: [], timeline: [], ...extra,
});

const boot = async (page, ev) => {
  const calls = [];
  const noon = new Date(ISO + 'T12:00:00');
  await page.route('**/api/weather/geocode**', (r) => { calls.push('geocode'); return r.fulfill({ json: { result: { lat: 38.8, lon: -76.98 } } }); });
  await page.route('**/api/weather/onecall**', (r) => { calls.push('onecall'); return r.fulfill({ json: {
    timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0.1, weather: [{ main: 'Clouds', description: 'scattered clouds', icon: '03d' }], temp: { min: 41.2, max: 55.4 } }],
  } }); });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  return calls;
};

const eventDayInCalendar = async (page) => {
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal).toBeVisible();
  await cal.getByRole('button', { name: 'Month', exact: true }).click();
  if (!(await cal.locator(`[data-cal-month] [data-date="${ISO}"]`).count())) await cal.getByRole('button', { name: 'Next month' }).click();
  await cal.locator(`[data-cal-month] [data-date="${ISO}"]`).click();
  return cal.locator('[data-cal-picked] .cal-item.cal-event');
};

test('the event day shows the hour the host set, and an indoor event gets the forecast', async ({ page }) => {
  const calls = await boot(page, EV({ startTime: '16:00', startTimeSource: 'host' }));
  const day = await eventDayInCalendar(page);
  await expect(day.locator('[data-cal-time]')).toHaveText('4:00 PM');
  await expect(day.locator('[data-cal-wx]')).toHaveText('Scattered clouds · 41°–55°F · 10% chance of rain or snow');
  // The day's own sky, drawn (owner, 11/18: "beautiful glyphs for weather"):
  // OpenWeather's 03d is scattered clouds.
  await expect(day.locator('[data-cal-wx] [data-wx-glyph]')).toHaveAttribute('data-wx-glyph', 'cloudy');
  // In color (owner, 11/18: "Ok for some color"): the two-tone set, not mono.
  await expect(day.locator('[data-cal-wx] [data-wx-glyph]')).toHaveClass(/\bwx-color\b/);
  expect(calls).toEqual(expect.arrayContaining(['geocode', 'onecall']));
  // Indoor: the outdoor alert stays off.
  await expect(page.locator('.wxpill')).toHaveCount(0);
});

test('a time the app suggested says so', async ({ page }) => {
  await boot(page, EV({ startTime: '15:00', startTimeSource: 'derived' }));
  const day = await eventDayInCalendar(page);
  await expect(day.locator('[data-cal-time]')).toHaveText('3:00 PM · suggested');
});

test(`${PART_NAME.date} shows the forecast for the day`, async ({ page }) => {
  await boot(page, EV({}));
  // The door coreJourneyTruth uses: the start-time row of the plan opens Date & time.
  // On the new shell (the default since 12/1/2026) "Then, in order" is the list
  // pane beside the sidebar, and on Your plan on a phone or an upright iPad; its
  // row goes straight to the editor there. The old shell's wide board previews
  // it in a pane first, whose button opens the editor.
  let row = page.locator('.then-fold .ef-row:visible').filter({ hasText: /start time/i }).first();
  if (!(await row.count()) && (await page.locator('[data-shell-tabs], [data-shell-place]').count())) {
    await goToStage(page, 'Your plan');
    await settled(page);
    row = page.locator('.then-fold .ef-row:visible').filter({ hasText: /start time/i }).first();
  }
  await row.click();
  let sheet = page.getByRole('dialog', { name: PART_NAME.date });
  const cta = page.locator('.cpane-cta');
  await cta.or(sheet).first().waitFor({ state: 'visible' });
  if (await cta.isVisible()) await cta.click();
  // Date & time is a part page (the default since 12/1/2026). While it asks
  // the start time the question holds the page, and the day's forecast (its
  // guide line otherwise) is on ⋯ "Everything on one page", the sheet read here.
  if (await page.locator('[data-parts-kit="date"]').count()) {
    await openPartMore(page, 'date', 'Everything on one page');
    sheet = page.locator('.sheet', { has: page.locator('#sheet-title', { hasText: nameRe(PART_NAME.date, { start: true, end: true }) }) });
  }
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-day-forecast]')).toContainText('Scattered clouds · 41°–55°F · 10% chance of rain or snow');
  await expect(sheet.locator('[data-day-forecast] [data-wx-glyph]')).toHaveAttribute('data-wx-glyph', 'cloudy');
});

// ─── THE FORECAST STAYS WHILE THE PAGE ASKS THE TIME (coordinator ruling,
// 12/2/2026) ──────────────────────────────────────────────────────────────────
// The weather is part of picking the hour, so hiding it took away context. It
// is one quiet line under the question, not a card, and the question is still
// the page's one action. Red first on the build without the line.
test(`while ${PART_NAME.date} asks the start time, the forecast is one line under the question`, async ({ page }) => {
  await boot(page, EV({}));
  // The same door as the test above: the start-time row of "Then, in order".
  let row = page.locator('.then-fold .ef-row:visible').filter({ hasText: /start time/i }).first();
  if (!(await row.count()) && (await page.locator('[data-shell-tabs], [data-shell-place]').count())) {
    await goToStage(page, 'Your plan');
    await settled(page);
    row = page.locator('.then-fold .ef-row:visible').filter({ hasText: /start time/i }).first();
  }
  await row.click();
  const cta = page.locator('.cpane-cta');
  await cta.or(page.locator('[data-parts-kit="date"]')).first().waitFor({ state: 'visible' });
  if (await cta.isVisible()) await cta.click();
  const kit = page.locator('[data-parts-kit="date"]');
  await expect(kit).toBeVisible();
  const q = kit.locator('[data-question="time"]');
  await expect(q).toBeVisible();
  const line = q.locator('[data-date-forecast]');
  await expect(line).toHaveCount(1);
  await expect(line).toContainText('Scattered clouds · 41°–55°F · 10% chance of rain or snow');
  expect(await line.evaluate((el) => el.tagName)).toBe('P');
  await expect(line.locator('.gk-card, [data-day-forecast]')).toHaveCount(0);
  // One action still: the question's.
  await expect(kit.locator('.action .primary')).toHaveCount(1);
});
