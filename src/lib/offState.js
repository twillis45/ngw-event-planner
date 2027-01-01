// ─── IS IT OFF, AND WHAT DO WE CALL IT ───────────────────────────────────────
// The light half of lib/calledOff, so the guest pages carry nothing more.
import { isSolemnEvent } from './solemn';

export const isCalledOff = (event) => !!(event && event.calledOff && typeof event.calledOff === 'object');

const TRIP = /trip/i;
const WEDDING_OR_WORK = /wedding|elopement|vow renewal|board meeting|conference|client dinner|team retreat/i;
/** What we call the day: "party", "gathering" (mourning), "trip" or "event". */
export function occasionWord(event) {
  if (isSolemnEvent(event)) return 'gathering';
  const type = String((event && event.type) || '');
  if (TRIP.test(type)) return 'trip';
  return WEDDING_OR_WORK.test(type) ? 'event' : 'party';
}
export const offHeadline = (event) => `This ${occasionWord(event)} is off.`;
export const offReplyLine = (event) => `This ${occasionWord(event)} is off, so there’s no need to reply.`;
