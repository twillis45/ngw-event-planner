// ─── CALLED OFF: ONE STATE, ONE READER (audit batch 4) ──────────────────────
// event.calledOff = { at, words }. Nothing is deleted; turning it back on
// clears the field. Words approved by the owner 1/1/2027 (WORDING-batch4b).
// The server's copy is backend/app/outward.py (called_off).
import { isSolemnEvent } from './solemn';
import { hostNameFor } from './hostNameFor';
import { fmtLongSpan, placeLine } from './doItForMe';
import { endTimeLine, eventTimeLine } from './eventWhen';
import { plainText, JUST_TEXT_BACK_LINE } from './inviteMessageDraft';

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

const nameOf = (event) => String((event && event.name) || '').trim() || 'this plan';
export const offHeadline = (event) => `This ${occasionWord(event)} is off.`;
export const offQuestion = (event) => `Call off “${nameOf(event)}”?`;
export const backOnQuestion = (event) => `Put “${nameOf(event)}” back on?`;

export const callOffEdit = (words, at = new Date().toISOString()) => ({ calledOff: { at, words: String(words || '').trim() } });
export const backOnEdit = () => ({ calledOff: null });

const sign = (event, profile) => { const h = hostNameFor(event, profile); return h ? `— ${h}` : ''; };
const draft = (lines) => plainText(lines.filter(Boolean).join('\n'));

/** The text to a guest, without the greeting inviteBatch.smsHref puts on it. */
export function offGuestText(event, profile) {
  const name = nameOf(event);
  const day = fmtLongSpan(event);
  const hers = String((event && event.calledOff && event.calledOff.words) || '').trim();
  const first = isSolemnEvent(event)
    ? `we won’t be gathering${day ? ` on ${day}` : ''} for ${name}.`
    : `${name} is off.${day ? ` It was set for ${day}.` : ''}`;
  return draft([[first, hers, 'No need to reply.'].filter(Boolean).join(' '), sign(event, profile)]);
}

export function backOnGuestText(event, profile) {
  const facts = [fmtLongSpan(event), endTimeLine(event) || eventTimeLine(event), placeLine(event)].filter(Boolean).join(', ');
  return draft([`${nameOf(event)} is back on${facts ? `: ${facts}` : ''}. Can you make it? ${JUST_TEXT_BACK_LINE}`, sign(event, profile)]);
}
