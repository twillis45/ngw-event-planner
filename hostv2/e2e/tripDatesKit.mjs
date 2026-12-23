// ─── THE TRIP DATES KIT: ONE SEED, EVERY EXPECTED WORD READ FROM THE ENGINE (owner rules, 12/23/2026) ──
// Specs that check a trip's dates used to type "Jun 14–17 (3 nights)", "4 days" and each ISO day again in every test. The seed
// sentence and its two dates live here once. Every word a screen prints for them is read from the SAME engine the screen reads
// (src/lib/eventDates.js eventSpanLabel, src/lib/dates.js spanNights and usShortDate, src/lib/tripMeals.js tripDays) through loadRootLib, so the kit has no
// formatter of its own to drift (the product words a cross-month span "Dec 30 – Jan 2"; a kit copy said "Dec 30–Jan 2").
// Guarded by test/tripDatesKit.test.mjs.
import { loadRootLib } from './rootLibKit.mjs';

const { eventSpanLabel } = await loadRootLib('eventDates.js', { bundle: true });
const { spanNights, usShortDate } = await loadRootLib('dates.js', { bundle: true });
const { tripDays } = await loadRootLib('tripMeals.js', { bundle: true });

export const SANTA_FE = "Mom's 80th birthday in Santa Fe New Mexico on June 14 2027, about 30 people flying in for 3 nights, dinner at an adobe courtyard, she uses a walker and the altitude is hard on her";
export const SANTA_FE_DATES = { date: '2027-06-14', endDate: '2027-06-17' };

/** The span as every screen words it ("Jun 14–17 (3 nights)"): the engine's own label. */
export const spanWords = (date, endDate) => eventSpanLabel({ date, endDate });
/** Nights between the two dates, from the engine. */
export const nightsOf = (date, endDate) => spanNights({ date, endDate });
/** Days an event spans, both ends counted: Jun 14 to Jun 17 is 4. */
export const daysIn = (date, endDate) => nightsOf(date, endDate) + 1;
/** One day as the board's identity line prints it ("Jun 14"; the engine's short date, year only when it is not this year). */
export const dayWords = (iso) => usShortDate(iso, iso);
/** The identity line's range, "JUN 14–JUN 17" in any case: start day, an en dash, end day. */
export const identityRange = (from, to) => new RegExp(dayWords(from) + '–' + dayWords(to), 'i');
/** Every ISO day of a multi-day trip, both ends: the engine's own tripDays (src/lib/tripMeals.js), so a month end is crossed the way the app crosses it. Empty for a one-day span. */
export const eachDay = (date, endDate) => tripDays({ date, endDate, isDestination: true }).map((d) => d.iso);
