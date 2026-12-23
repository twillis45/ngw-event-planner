// ─── A MULTI-DAY TRIP IS HEARD AT CREATION (owner report, 11/21/2026) ───────
//
// "Multi day trip not being picked up at creation." Then: "Host should be
// asked for ranges not last day", and "Make sure dates are single source.
// Don't keep asking host for the same information."
//
// The jest file (aMultiDayTripIsHeardAtCreation / eventDatesAreOneSource)
// covers the parser and the one setter. This drives the box a host types in,
// because the defects were on screens: a trip with two dates had no occasion
// so "Put my plan together" never appeared; the reveal never named the span;
// Space kept a second date control; a weekend with no stated days was planned
// as one day and nothing asked which days.
//
// The clock is pinned to Saturday 11/21/2026, so "Dec 3" is this December and
// "next weekend" stays ambiguous whenever CI runs. setFixedTime, not install,
// so timers still run.
// Case-insensitive on the date line: the phone writes it in plain words
// (T2, owner 11/27/2026), wider screens in capitals; the words are the check.
import { test, expect, settled, openSectionByName, openAllPhases, identityLine, partTitle, partSurface, openDateEditor, openSpacePage } from './fixtures.mjs';
import { SANTA_FE, SANTA_FE_DATES, spanWords, nightsOf, daysIn, eachDay, identityRange } from './tripDatesKit.mjs';
import { openSpaceSheet } from './spaceSheetFixture.mjs';

// The dates each sentence must produce, once. Every span, day count and calendar
// day below is derived from these, never typed again (fixtures: spanWords, daysIn, eachDay).
const NASHVILLE = { text: 'trip to Nashville Dec 3 – Dec 6 for 8', date: '2026-12-03', endDate: '2026-12-06' };
const SF = SANTA_FE_DATES;
const SF_LATER_END = '2027-06-18';   // the host moves the last day one day out
const REUNION = { text: 'family reunion July 4th weekend', date: '2027-07-04', moved: '2027-07-02', movedEnd: '2027-07-05' };
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
const DATE_ASKS = /Add the event date|Pick the date|Which dates\?|Which day does it end\?|Set the dates/;

const create = async (page, text) => {
  await page.clock.setFixedTime(new Date('2026-11-21T12:00:00'));
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(text);
  // The confirm screen, before the plan exists: what it heard and what it handed back.
  const confirm = page.locator('body');
  await page.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 15000 });
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 30000 });
  return confirm;
};
const revealCard = (page, title) => page.locator('.rv-snode', { has: page.locator('.rv-slabel', { hasText: title }) }).first();
const openPlan = async (page) => {
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
};
// Space's whole sheet keeps no dates row any more (owner, 12/18/2026, Space Option 2): the dates are read and set in Date & time,
// the day count is read in Your days (kit: openDateEditor, openSectionByName). Space's PART PAGE still lists both as link rows.
const spaceRow = async (page, row) => (await openSpacePage(page)).locator(`[data-row="${row}"]`);
const readYourDays = async (page) => {
  await openSectionByName(page, 'Your days');
  await expect(partTitle(page)).toHaveText('Your days');
  return partSurface(page).locator('[data-days-sheet]');
};
const closeSheet = async (page) => {
  await page.keyboard.press('Escape');
  await settled(page);
};

test('a trip with two dates is a group trip, and every screen says Dec 3–6', async ({ page }) => {
  test.setTimeout(120000);
  await create(page, NASHVILLE.text);

  const ev = await savedEvent(page);
  expect([ev.type, ev.date, ev.endDate, ev.guestEstimate, ev.datesToConfirm]).toEqual(['Group Trip', NASHVILLE.date, NASHVILLE.endDate, 8, undefined]);
  await expect(revealCard(page, 'Your Event')).toContainText(spanWords(NASHVILLE.date, NASHVILLE.endDate));

  await openPlan(page);
  await expect(identityLine(page)).toContainText(identityRange(NASHVILLE.date, NASHVILLE.endDate), { useInnerText: true });
  // The dates are read in Date & time, the days in Your days; a Group Trip's Space door is its own page ("Helpers & gear", sectionDirectory VOICE.trip).
  await expect(await openDateEditor(page)).toContainText(spanWords(NASHVILLE.date, NASHVILLE.endDate));
  await closeSheet(page);
  await expect(await readYourDays(page)).toContainText(daysIn(NASHVILLE.date, NASHVILLE.endDate) + ' days');
  await closeSheet(page);

  // Calendar: every one of the four days carries the event.
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await cal.getByRole('button', { name: 'Month', exact: true }).click();
  for (const d of eachDay(NASHVILLE.date, NASHVILLE.endDate)) {
    let cell = cal.locator(`.cal-cell[data-date="${d}"]:not(.is-out)`);
    if (!await cell.count()) { await cal.getByRole('button', { name: 'Next month' }).click(); cell = cal.locator(`.cal-cell[data-date="${d}"]:not(.is-out)`); }
    await expect(cell).toHaveClass(/has-event/);
  }
});

test('the Santa Fe 80th: the dates are set once at creation and nothing asks for them again', async ({ page }) => {
  test.setTimeout(150000);
  await create(page, SANTA_FE);

  // Every field the creation audit lists reaches the saved event.
  const ev = await savedEvent(page);
  expect(ev).toMatchObject({
    type: 'Birthday', honoree: 'Mom', name: 'Mom’s 80th Birthday', guestEstimate: 30,
    date: SF.date, endDate: SF.endDate,
    isDestination: true, travelMode: 'fly', guestsStayOvernight: true,
    timeOfDay: 'evening', venueCity: 'Santa Fe', venueState: 'NM',
    healthNoted: { yes: true, quote: 'the altitude is hard on her' },
  });
  // One copy of the length: the span is the dates, not a second night count.
  expect(ev.statedNights).toBeUndefined();
  expect(ev.datesToConfirm).toBeUndefined();

  // "she uses a walker" was the audit's one unused clause. Since 10/18/2026
  // (Sprint 0 P1-2) it is READ: it reaches the event as an access need, and
  // her whole sentence is kept for the original-description view.
  expect(JSON.stringify(ev.accessNeeds || [])).toMatch(/walker|mobility/i);
  expect(ev.createdFromText).toBe(SANTA_FE);

  // The reveal names the span and the stay counts its nights.
  await expect(revealCard(page, 'Your Event')).toContainText(spanWords(SF.date, SF.endDate));
  await expect(revealCard(page, 'Where Everyone Stays')).toContainText(nightsOf(SF.date, SF.endDate) + ' nights to cover');

  await openPlan(page);
  await expect(identityLine(page)).toContainText(identityRange(SF.date, SF.endDate), { useInnerText: true });

  // The board: no hero, chip or card asks for the date again.
  await expect(page.locator('body')).not.toContainText(DATE_ASKS);

  // Checklist: no row asks for the date. The checklist is a part page; every
  // row is on the whole list (⋯ > "Every step on one page"), read with each
  // phase open so no row is folded away.
  await openSectionByName(page, 'Your checklist');
  await openAllPhases(page);
  await expect(page.locator('.sheet').last()).not.toContainText(DATE_ASKS);
  await closeSheet(page);

  // The one place that sets the range shows it, and Your days reads it and links back to it.
  await expect(await openDateEditor(page)).toContainText(spanWords(SF.date, SF.endDate));
  await closeSheet(page);
  const days = await readYourDays(page);
  await expect(days).toContainText(daysIn(SF.date, SF.endDate) + ' days');
  await days.locator('[data-days-dates]').click();
  await settled(page);
  await expect(partTitle(page)).toHaveText('Date & time');
  await closeSheet(page);
  // Space's page shows the same range and its row is the door to the one place that sets it; its whole sheet keeps no date or days row.
  const dates = await spaceRow(page, 'dates');
  await expect(dates).toContainText(spanWords(SF.date, SF.endDate));
  await dates.click();
  await settled(page);
  await expect(partTitle(page)).toHaveText('Date & time');
  await closeSheet(page);
  await openSpaceSheet(page);
  await closeSheet(page);

  // Calendar spans the whole range.
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await cal.getByRole('button', { name: 'Month', exact: true }).click();
  for (let i = 0; i < 12 && !await cal.locator(`.cal-cell[data-date="${SF.date}"]:not(.is-out)`).count(); i += 1) {
    await cal.getByRole('button', { name: 'Next month' }).click();
  }
  for (const d of eachDay(SF.date, SF.endDate)) {
    await expect(cal.locator(`.cal-cell[data-date="${d}"]:not(.is-out)`)).toHaveClass(/has-event/);
  }
  await expect(cal.locator(`.cal-cell[data-date="${eachDay(SF.endDate, SF_LATER_END)[1]}"]:not(.is-out)`)).not.toHaveClass(/has-event/);
});

test('the range is set in Date & time, From – To, and Space follows it', async ({ page }) => {
  test.setTimeout(120000);
  await create(page, SANTA_FE);
  await openPlan(page);
  const sheet = await openDateEditor(page);
  const range = sheet.locator('[data-date-range]');
  await expect(range.getByLabel('Event date')).toHaveValue(SF.date);
  await expect(range.getByLabel('Last day')).toHaveValue(SF.endDate);
  await expect(sheet).toContainText(spanWords(SF.date, SF.endDate));

  await range.getByLabel('Last day').fill(SF_LATER_END);
  await sheet.getByRole('button', { name: 'Move everything to these dates' }).click();
  await settled(page);
  expect((await savedEvent(page)).endDate).toBe(SF_LATER_END);
  await closeSheet(page);
  // Your days and Space's page follow the saved end date; Space's whole sheet still holds no date of its own.
  await expect(await readYourDays(page)).toContainText(daysIn(SF.date, SF_LATER_END) + ' days');
  await closeSheet(page);
  await expect(await spaceRow(page, 'dates')).toContainText(spanWords(SF.date, SF_LATER_END));
  await openSpaceSheet(page);
});

test('a weekend with no stated days asks for the range, never guesses the last day', async ({ page }) => {
  test.setTimeout(120000);
  await create(page, REUNION.text);
  let ev = await savedEvent(page);
  // July 4, 2027 is a Sunday: the start she said stands, the end is owed.
  expect([ev.date, ev.endDate, ev.statedNights, ev.datesToConfirm]).toEqual([REUNION.date, undefined, undefined, true]);
  // Asked as the range, never the last day alone (owner 11/22/2026).
  await expect(revealCard(page, 'Your Event')).toContainText('which dates? Set the first and last day.');
  await expect(revealCard(page, 'Your Event')).not.toContainText('which day does it end?');

  await openPlan(page);
  const sheet = await openDateEditor(page);
  await expect(sheet.locator('[data-dates-owed]')).toHaveText('Which dates? Set the first and last day.');
  await sheet.locator('[data-date-range]').getByLabel('Event date').fill(REUNION.moved);
  await sheet.locator('[data-date-range]').getByLabel('Last day').fill(REUNION.movedEnd);
  await sheet.getByRole('button', { name: 'Move everything to these dates' }).click();
  await settled(page);
  ev = await savedEvent(page);
  expect([ev.date, ev.endDate, ev.datesToConfirm]).toEqual([REUNION.moved, REUNION.movedEnd, null]);
  await expect(sheet.locator('[data-dates-owed]')).toHaveCount(0);
  await closeSheet(page);
  await expect(await spaceRow(page, 'dates')).toContainText(spanWords(REUNION.moved, REUNION.movedEnd));
});
