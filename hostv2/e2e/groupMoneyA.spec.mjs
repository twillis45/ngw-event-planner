// ─── MONEY / THE DAY / RISKS boards, group A (?neu=1): TD1 source line, TD8, TD10, TD11, TA3, MN8, RK1/RK2, RK4 ───
// Made-up plans. Each test opens the screen and checks the board's distinctive copy and structure.
import { test, expect, quietDateIn, goToStage, pinToday } from './fixtures.mjs';
import { dateAfter } from './lodgingFixesSeed.mjs';
import { bootNeu, phone, tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';
import { loadRootLib } from './rootLibKit.mjs';

// What the host calls the day's plan is one line in src/lib/scheduleWords.js; the specs read it from there.
const { THE_SCHEDULE } = await loadRootLib('scheduleWords.js');

const BASE = { id: 'e2e-ga', name: 'Test Cookout', type: 'Cookout', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };

test('TD1 the pencil prompt names its source: "Doors at 3 PM, from the cookout playbook" + a sample chip', async ({ page }) => {
  await bootNeu(page, { ...BASE, date: quietDateIn(4), startTime: '' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const ask = page.locator('[data-day-question="start-time"]').first();
  await ask.scrollIntoViewIfNeeded();
  const src = ask.locator('[data-day-ask-source]');
  await expect(src).toHaveText(/^Doors at \d{1,2}(:\d\d)? ?[AP]M, from the cookout playbook\s*sample\. Every line below reads from this start time\.$/);
  await expect(src.locator('[data-day-ask-sample]')).toHaveText('sample');
});

test('TD1 a group trip never says doors in the pencil prompt', async ({ page }) => {
  // a trip of two nights: quietDateIn(30) and quietDateIn(32) are the same day (Jan 26 2027 on 12/23 to 12/25/2026), so the end counts from the real start
  const start = quietDateIn(30), end = dateAfter(start, 2);
  expect(end > start, 'premise: the trip spans more than one day').toBe(true);
  await bootNeu(page, { ...BASE, type: 'Group Trip', name: 'Lake weekend', date: start, endDate: end, startTime: '' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const ask = page.locator('[data-day-question="start-time"]').first();
  await ask.scrollIntoViewIfNeeded();
  await expect(ask.locator('[data-day-ask-source]')).toHaveText(/^Everyone arrives at .+, from the group trip playbook\s*sample\./);
  expect(await ask.innerText()).not.toMatch(/doors/i);
});

const openDayDraft = async (page, buttonName) => {
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const b = page.getByRole('button', { name: buttonName }).first();
  await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(600);
};

test('TD10 the parking note: pick a word in each bracket, saved only once none is left', async ({ page }) => {
  await bootNeu(page, { ...BASE, venueKind: 'home', venue: '', venueName: 'Our place', venueCity: 'Annapolis', date: quietDateIn(4), startTime: '3:00 PM' });
  await openDayDraft(page, 'Parking note');
  const sheet = page.locator('[data-neu-parking-note]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-parking-text]')).toHaveValue(/\[street \/ driveway \/ nearby lot — pick what fits\]/);
  await expect(sheet).toContainText('Pick a word in each bracket. Until you do, the app keeps this note out of anything guests get — an unfilled blank is our handwriting, not yours.');
  const save = sheet.getByRole('button', { name: 'Save the parking note' });
  await expect(save).toBeDisabled();
  await tapTargets(page, '[data-neu-parking-note]');
  await sheet.getByRole('button', { name: 'driveway', exact: true }).click();
  await expect(save).toBeDisabled();
  await sheet.getByRole('button', { name: 'backyard', exact: true }).click();
  await expect(sheet.locator('[data-parking-text]')).toHaveValue(/Guests can park driveway\. Come to backyard\./);
  await expect(save).toBeEnabled();
  await inkAndLight(page, '[data-neu-parking-note]');
  await save.click(); await page.waitForTimeout(500);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].parkingNotes);
  expect(saved).toMatch(/^Guests can park driveway\. Come to backyard\./);
});

test('TD8 everyone\'s part: the source line, the brief by owner, one hold that texts them', async ({ page }) => {
  const ros = [
    { id: 'r1', time: '14:30', segment: 'Foil pans warm, plates and cutlery out', owner: 'Rae' },
    { id: 'r2', time: '15:00', segment: 'Doors: drinks on ice, music on', owner: 'Rae' },
    { id: 'r3', time: '15:45', segment: 'First plates off the grill', owner: 'Jordan' },
  ];
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...BASE, ros, date: '2026-12-19', startTime: '8:00 AM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  await page.locator('[data-neu-live-more]').first().click(); await page.waitForTimeout(600);
  await page.locator('[data-neu-more-rest]').click(); await page.waitForTimeout(600);
  const fold = page.locator('[data-day-more]').first();
  if ((await fold.count()) && !(await fold.evaluate((d) => d.open))) { await fold.locator('summary').click(); await page.waitForTimeout(400); }
  const open = page.getByRole('button', { name: /Draft everyone’s part today/ }).first();
  await open.scrollIntoViewIfNeeded(); await open.click(); await page.waitForTimeout(600);
  const sheet = page.locator('[data-neu-helper-part]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-helper-source]')).toHaveText(`The app’s own draft, from ${THE_SCHEDULE}`);
  await expect(sheet.locator('[data-helper-text]')).toHaveValue(/here’s everyone’s part:[\s\S]*Rae:[\s\S]*Jordan:/);
  await expect(sheet.getByRole('button', { name: 'Hold to text Rae and Jordan' })).toBeVisible();
  await tapTargets(page, '[data-neu-helper-part]');
  await inkAndLight(page, '[data-neu-helper-part]');
  await noSideScroll(page);
});

test('TD11 as it ran: what ran all through the day with its tick count, and where the run of show came from', async ({ page }) => {
  const ros = [
    { id: 'r1', time: '14:30', segment: 'Foil pans warm', owner: 'Rae', generated: true, source: 'playbook' },
    { id: 'r2', time: '15:00', segment: 'Doors: drinks on ice', owner: 'Rae' },
    { id: 'r3', time: '15:45', segment: 'First plates off the grill', owner: 'Jordan' },
  ];
  await pinToday(page, '2026-12-20');
  await bootNeu(page, { ...BASE, ros, rosDone: { r1: true, r2: true, r3: true, 'pb-during-e2e-ga-cleanup-0': true }, rosTicks: { 'pb-during-e2e-ga-cleanup-0': 3 }, date: '2026-12-19', startTime: '3:00 PM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  const past = page.locator('[data-neu-as-it-ran]');
  await expect(past).toContainText('3 of 3');
  const through = past.locator('[data-neu-ran-through]');
  await expect(through.getByText('All through the day')).toBeVisible();
  await expect(through.locator('[data-ran-ticks]').first()).toHaveText('ticked 3 times');
  await expect(past.locator('[data-neu-ran-source]')).toContainText(`Where ${THE_SCHEDULE} came from`);
  await expect(past.locator('[data-neu-ran-source]')).toContainText('The cookout playbook, timed back from doors at 3:00 PM');
  await tapTargets(page, '[data-neu-as-it-ran]');
  await inkAndLight(page, '[data-neu-as-it-ran]');
  await noSideScroll(page);
});

test('a through-the-day tick is counted', async ({ page }) => {
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...BASE, ros: [{ id: 'r1', time: '14:30', segment: 'Foil pans warm', owner: 'Rae' }], date: '2026-12-26', startTime: '8:00 AM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(1200);
  const row = page.getByRole('button', { name: /Keep cold sides on ice/ }).first();
  await row.scrollIntoViewIfNeeded(); await row.click(); await page.waitForTimeout(500);
  const ticks = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].rosTicks);
  expect(ticks).toEqual({ 'pb-during-e2e-ga-cleanup-0': 1 });
});

test('TA3 if it rains: the plan, who calls it, and the note guests get', async ({ page }) => {
  await bootNeu(page, { ...BASE, rainPlan: 'Into the garage; canopies over the grill', date: quietDateIn(4), startTime: '3:00 PM' });
  await goToStage(page, 'The Day'); await page.waitForTimeout(900);
  const all = page.locator('[data-neu-day-list-all]').first();
  await all.scrollIntoViewIfNeeded(); await all.click(); await page.waitForTimeout(400);
  const row = page.locator('[data-dayof-item="weather"]').first();
  await row.scrollIntoViewIfNeeded(); await row.click(); await page.waitForTimeout(600);
  const sheet = page.locator('[data-neu-rain]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-neu-rain-intro]')).toHaveText('Your rain plan for the cookout: what moves, who calls it, and the note guests get.');
  await expect(page.getByText('A note to guests about the weather')).toBeVisible();
  await expect(sheet.locator('[data-neu-rain-call]')).toHaveText(/^The \d{1,2}:\d\d [AP]M moment makes the rain call; this is what it opens\.$/);
  await tapTargets(page, '[data-neu-rain]');
  await inkAndLight(page, '[data-neu-rain]');
});

test('RK4 rain on the day: the forecast turns, the playbook\'s wet-weather plan joins the list under its own tier', async ({ page }) => {
  test.skip(!phone(page), 'NOT REACHED at desktop width: the risks page is the two-pane BX board there, and the money sheet is not the one-column sheet; built and measured at the phone');
  // The forecast is a fixture: the weather routes answer with moderate rain, 100% chance, for the event day. The plan is the cookout playbook's.
  const day = quietDateIn(4);
  const noon = new Date(day + 'T12:00:00');
  await page.route('**/api/weather/geocode**', (r) => r.fulfill({ json: { result: { lat: 38.9, lon: -77.04 } } }));
  await page.route('**/api/weather/onecall**', (r) => r.fulfill({ json: { timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 1, weather: [{ main: 'Rain', description: 'moderate rain', icon: '10d' }], temp: { min: 48, max: 54 } }] } }));
  await bootNeu(page, { ...BASE, venueKind: 'home', venue: '', venueName: 'Our place', venueCity: 'Annapolis', venueState: 'MD', indoorOutdoor: 'outdoor', date: day, startTime: '3:00 PM' }, { section: /What could go wrong|Risks/ });
  const row = page.locator('[data-row="risk-wx-rain"]');
  await row.scrollIntoViewIfNeeded();
  await expect(row).toContainText('Rain on the day.');
  await expect(row).toContainText('If the forecast turns');
  // the lead card carries the forecast line once the rows above it are covered; the row itself says the plan when opened
  await row.click(); await page.waitForTimeout(600);
  await expect(page.getByText('Pop the canopies or move the spread indoors, and tell the family that morning. The grill never goes under any roof, canopy, carport, pavilion, deck or garage; if it rains, use the oven. The function still happens.').first()).toBeVisible();
  await expect(page.getByText(/grill under cover/)).toHaveCount(0);
});

test('RK4 a clear forecast adds no rain row', async ({ page }) => {
  test.skip(!phone(page), 'NOT REACHED at desktop width: the risks page is the two-pane BX board there, and the money sheet is not the one-column sheet; built and measured at the phone');
  const day = quietDateIn(4);
  const noon = new Date(day + 'T12:00:00');
  await page.route('**/api/weather/geocode**', (r) => r.fulfill({ json: { result: { lat: 38.9, lon: -77.04 } } }));
  await page.route('**/api/weather/onecall**', (r) => r.fulfill({ json: { timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0, weather: [{ main: 'Clear', description: 'clear sky', icon: '01d' }], temp: { min: 60, max: 75 } }] } }));
  await bootNeu(page, { ...BASE, venueKind: 'home', venue: '', venueName: 'Our place', venueCity: 'Annapolis', venueState: 'MD', indoorOutdoor: 'outdoor', date: day, startTime: '3:00 PM' }, { section: /What could go wrong|Risks/ });
  await expect(page.getByText(/^\d+ open$/).first()).toBeVisible();
  await expect(page.locator('[data-row="risk-wx-rain"]')).toHaveCount(0);
});

test('MN8 your budget: the amount, who it is sized for, the sizes, how we got them, Plan with', async ({ page }) => {
  test.skip(!phone(page), 'NOT REACHED at desktop width: the risks page is the two-pane BX board there, and the money sheet is not the one-column sheet; built and measured at the phone');
  await bootNeu(page, { ...BASE, date: quietDateIn(24), startTime: '3:00 PM' }, { section: 'Your money' });
  await page.locator('[data-parts-kit="money"]').getByRole('button', { name: 'More', exact: true }).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Your budget/ }).first().click(); await page.waitForTimeout(700);
  const sheetBudget = page.getByRole('dialog', { name: 'Your money' }).getByRole('button', { name: /^Your budget — / });
  if (await sheetBudget.count()) { await sheetBudget.first().click(); await page.waitForTimeout(700); }
  const change = page.getByRole('button', { name: 'Change the number' });
  if (await change.count()) { await change.first().click(); await page.waitForTimeout(500); }
  const ed = page.locator('[data-neu-budget-dial]');
  await expect(ed).toBeVisible();
  await expect(ed.locator('[data-bd-sized]')).toHaveText('Sized for 12 guests.');
  const sizes = ed.locator('[data-bd-sizes]');
  await expect(sizes.getByRole('button', { name: /^Lean/ })).toBeVisible();
  await expect(sizes.getByRole('button', { name: /^Mid.range/ })).toBeVisible();
  await expect(sizes.getByRole('button', { name: /^All-out/ })).toBeVisible();
  await expect(ed.locator('summary', { hasText: 'How we got these' })).toBeVisible();
  await expect(ed.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(ed.getByRole('button', { name: /^Plan with \$[\d,]+$/ })).toBeEnabled();
  // a size sets the amount the button names
  await sizes.getByRole('button', { name: /^Lean/ }).click();
  const lean = (await sizes.getByRole('button', { name: /^Lean/ }).innerText()).match(/\$[\d,]+/)[0];
  await expect(ed.getByRole('button', { name: /^Plan with/ })).toHaveText('Plan with ' + lean);
  await tapTargets(page, '[data-neu-budget-dial]', '.neu-bd-grip');
  await inkAndLight(page, '[data-neu-budget-dial]');
});
