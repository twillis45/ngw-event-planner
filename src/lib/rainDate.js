// ─── THE RAIN DATE (audit batch 4; words approved 1/1/2027) ──────────────────
// event.rainDate ('YYYY-MM-DD'), outdoor plans only, optional. Naming one moves
// nothing; "Move to the rain date" is the one move. The server's copy is
// backend/app/outward.py (rain_date_line).
import { mayBeOutdoors } from './placeIntelligence';
import { isCalledOff, occasionWord } from './offState';
import { isPastEvent } from './closeoutIntel';
import { eventDatesPatch } from './eventDates';
import { stepIsDone } from './taskEngine';
import { rainDayWords, rainRow } from './rainWords';
export { rainDayWords, rainRow };

const iso = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
export const rainDateOf = (event) => iso(event && event.rainDate);
/** The line a vendor message adds after the date; '' with no rain date. */
export const rainVendorLine = (event) => (rainDateOf(event) ? `The rain date is ${rainDayWords(rainDateOf(event))}.` : '');

export function canHaveRainDate(event) {
  if (!event || !iso(event.date) || isCalledOff(event) || isPastEvent(event)) return false;
  return !!rainDateOf(event) || mayBeOutdoors(event);
}

export function rainDateError(event, day) {
  const last = String((iso(event.endDate) && event.endDate > event.date ? event.endDate : event.date) || '').slice(0, 10);
  if (!iso(day) || day > last) return '';
  return `Pick a day after ${rainDayWords(last)}, the day of your ${occasionWord(event)}.`;
}

export const moveQuestion = (event) => `Move your ${occasionWord(event)} to ${rainDayWords(rainDateOf(event))}?`;
export const keepWords = (event) => `Keep ${rainDayWords(event.date)}`;
export const movedLine = (day) => `Moved to ${rainDayWords(day)}.`;
// A finished step that made food: what she cooked may not keep either.
const COOKED = /\b(cook|bake|boil|fry|roast|braise|steam|simmer|marinate|brine|thaw|grill|smoke)\b|\bmake[- ]ahead\b|\bin(to)? the oven\b|\brefrigerate\b|\b(make|prep|assemble)\b[^.;]*\b(salads?|slaw|salsa|sauce|food|dish(es)?|sides?|bites|proteins|platters|dessert|cake|stock)\b/i;
/** Food she already has, bought or cooked: it may not keep until the new day. */
export const hasFood = (event) => Object.values((event && event.foodGot) || {}).some(Boolean)
  || ((event && event.timeline) || []).some((t) => t && COOKED.test(String(t.task || '')) && stepIsDone(event, t));

const addDays = (day, n) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** The one move: the date (and last day) shift; the rain date is used up. */
export function moveEdit(event) {
  const to = rainDateOf(event);
  const end = iso(event.endDate);
  const shift = end ? Math.round((new Date(to + 'T12:00:00') - new Date(event.date + 'T12:00:00')) / 864e5) : 0;
  // The date is written as every date is (lib/eventDates).
  return { ...eventDatesPatch(event, { date: to, endDate: end ? addDays(end, shift) : '' }), rainDate: '', movedToRainDate: to };
}
