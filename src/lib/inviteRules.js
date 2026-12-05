// ─── THE INVITE'S RULES, ONE HOME (owner-approved invite renders, frame 7a,
// 12/4/2026) ─────────────────────────────────────────────────────────────────
// Plus-ones, kids, mailing addresses, gifts and the reply-by date: one list,
// read here by the kit's Rules page (one row per rule, its answer, a picker)
// and by Your invite's Rules row (the summary). Each choice saves through the
// shared edit in lib/guestEdits, word for word, so both shells write the same
// fields the RSVP page reads. The reply-by date moved here from the design
// page (open item 5, "Replies by moves").
import { plusOneEdit, kidsEdit, addressesEdit, giftEdit, giftChoices, LEGACY_GIFT } from './guestEdits';
import { fmtLongDate } from './doItForMe';

const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const replyBy = (ev) => String((ev && ev.rsvpDeadline) || '').trim().slice(0, 10);
const giftMode = (ev) => (ev && ev.giftWish && typeof ev.giftWish === 'object' && ev.giftWish.mode) || null;
const shortDay = (iso) => { const [, m, d] = iso.split('-').map(Number); return m && d ? MO[m - 1] + ' ' + d : ''; };

export const INVITE_RULES = [
  { key: 'plus', label: 'Plus-ones' },
  { key: 'kids', label: 'Kids' },
  { key: 'addr', label: 'Mailing addresses' },
  { key: 'gift', label: 'Gifts' },
  { key: 'reply', label: 'Replies by' },
];

/** The choices a rule's picker offers: { label, on, edit() → { patch, msg } }. The reply-by date is a date, not a choice: []. */
export function ruleChoices(event, key) {
  const ev = event || {};
  const one = (label, on, edit) => ({ label, on, edit });
  if (key === 'plus') return [['Welcome', 'plus_one_ok'], ['Not this time', 'no_plus_ones']].map(([l, v]) => one(l, ev.plusOnePolicy === v, () => plusOneEdit(v)));
  if (key === 'kids') return [['Welcome', 'kids_welcome'], ['Adults only', 'adults_only']].map(([l, v]) => one(l, ev.kidsPolicy === v, () => kidsEdit(v)));
  if (key === 'addr') return [['Ask for them', true], ['Don’t ask', false]].map(([l, v]) => one(l, !!ev.collectAddresses === v, () => addressesEdit(v)));
  if (key === 'gift') { const g = giftMode(ev); return giftChoices(g).map(([l, v]) => one(l, g === v, () => giftEdit(ev, v))); }
  return [];
}

/** A rule's answer in plain words, set or not. */
export function ruleAnswer(event, key) {
  const ev = event || {};
  if (key === 'plus') return ev.plusOnePolicy === 'plus_one_ok' ? 'Welcome' : ev.plusOnePolicy === 'no_plus_ones' ? 'Not this time' : 'Not set';
  if (key === 'kids') return ev.kidsPolicy === 'kids_welcome' ? 'Welcome' : ev.kidsPolicy === 'adults_only' ? 'Adults only' : 'Not set';
  if (key === 'addr') return ev.collectAddresses ? 'Asked' : 'Not asked';
  if (key === 'gift') { const g = giftMode(ev); return !g ? 'None' : g === 'no_gifts' ? 'No gifts, please' : g === 'registry' ? 'Registry link' : LEGACY_GIFT[g] || 'Set'; }
  if (key === 'reply') return replyBy(ev) ? fmtLongDate(replyBy(ev)) || 'Not set' : 'Not set';
  return '';
}

/** Your invite's Rules row: the rules she has set, short. */
export function rulesSummary(event) {
  const ev = event || {};
  const g = giftMode(ev);
  const bits = [
    ev.plusOnePolicy === 'plus_one_ok' ? 'Plus-ones yes' : ev.plusOnePolicy === 'no_plus_ones' ? 'No plus-ones' : '',
    ev.kidsPolicy === 'kids_welcome' ? 'Kids yes' : ev.kidsPolicy === 'adults_only' ? 'Adults only' : '',
    g === 'no_gifts' ? 'No gifts' : g === 'registry' ? 'Registry' : g && LEGACY_GIFT[g] ? LEGACY_GIFT[g] : '',
    ev.collectAddresses ? 'Addresses asked' : '',
    replyBy(ev) && shortDay(replyBy(ev)) ? 'Replies by ' + shortDay(replyBy(ev)) : '',
  ].filter(Boolean);
  return bits.length ? bits.join(' · ') : 'Plus-ones, kids, gifts and a reply-by date';
}
