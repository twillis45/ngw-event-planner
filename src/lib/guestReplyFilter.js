// THE REPLY FILTER (owner, 12/17/2026): the four count tiles (Coming / Maybe /
// No reply / Can't) filter the guest list. Tap one to show only those guests,
// tap again to clear. It filters only from FIND_FROM names (the same floor as
// the Find box); below that the tiles stay readouts. One reader of "who has
// said what": rsvpState (lib/rsvp), the same one guestTally counts with, so
// the tile and the list can never disagree.
import { rsvpState } from './rsvp';
import { plusOneCount } from './plusOneCount';
import { FIND_FROM, findGuests } from './guestRows';

/** The four keys, in the order the tiles read. */
export const REPLY_KEYS = ['yes', 'maybe', 'pending', 'no'];

/** Do the tiles filter? From FIND_FROM names; fewer and they are readouts. */
export const replyFilterApplies = (names) => (Number(names) || 0) >= FIND_FROM;

/** The guests whose reply is `key`; no key (or an unknown one) is everyone. */
export function filterGuestsByReply(guests, key) {
  const list = (guests || []).filter(Boolean);
  return REPLY_KEYS.includes(key) ? list.filter((g) => rsvpState(g) === key) : list;
}

/** The key in force: one of the four, and only from FIND_FROM names (below that a stale key from a longer list shows nothing). */
export const activeReplyKey = (key, names) => (REPLY_KEYS.includes(key) && replyFilterApplies(names) ? key : null);

/** What the plate shows: the reply filter and the Find box together, in the list's order. The sibling walk (Next, Previous, "1 of 9") reads this. */
export const shownGuests = (guests, key, find) => findGuests(filterGuestsByReply(guests, key), find);

const WHO = { yes: 'who are coming', maybe: 'who said maybe', pending: 'who haven’t replied', no: 'who can’t make it' };

/**
 * The line over a filtered list, in host words. Names are counted; when plus-ones
 * and kids make people differ from names it says so ("a count is the people,
 * not the invitations", UX_08).
 */
export function replyFilterLine(guests, key) {
  const shown = filterGuestsByReply(guests, key);
  if (!REPLY_KEYS.includes(key)) return '';
  if (!shown.length) return key === 'maybe' ? 'Nobody has said maybe.' : key === 'yes' ? 'Nobody has said yes yet.' : key === 'no' ? 'Nobody has said they can’t make it.' : 'Everyone has replied.';
  const line = 'Showing the ' + shown.length + ' ' + WHO[key] + '.';
  if (key === 'no' || key === 'pending') return line;
  const people = shown.reduce((n, g) => n + 1 + plusOneCount(g) + (key === 'yes' ? Math.max(0, Math.round(Number(g.kids) || 0)) : 0), 0);
  return people === shown.length ? line : line + ' With plus-ones and kids, ' + people + ' people.';
}
