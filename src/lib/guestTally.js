// ─── ONE COUNT OF THE REPLIES (Guests path audit F-09, owner OK 12/3/2026) ───
// On one plan the app said "2 confirmed · 7 replies still out", "6 haven't
// replied", "Coming 1", "1 yes, 1 maybe" and "the 3 who haven't replied". Every
// guest surface now reads this one counter, in one vocabulary:
//   coming           people: a yes, her plus-ones and the kids she brings
//   maybe            people: a maybe and her plus-ones
//   haven't replied  invitations (rows) still unanswered
//   can't make it    invitations (rows) that said no
//   you can reach    of those not replied, the ones the nudge can reach
// Pure; reads rsvpState (lib/rsvp), plusOneCount and the nudge list.
import { rsvpState } from './rsvp';
import { plusOneCount } from './plusOneCount';

const kidsOf = (g) => Math.max(0, Math.round(Number(g && g.kids) || 0));

/** { coming, maybe, notReplied, cantMakeIt, yesRows, maybeRows, rows } for a plan's guest list. */
export function guestTally(event) {
  const list = Array.isArray(event && event.guests) ? event.guests.filter(Boolean) : [];
  let coming = 0, maybe = 0, notReplied = 0, cantMakeIt = 0, yesRows = 0, maybeRows = 0;
  for (const g of list) {
    const s = rsvpState(g);
    if (s === 'yes') { yesRows++; coming += 1 + plusOneCount(g) + kidsOf(g); }
    else if (s === 'maybe') { maybeRows++; maybe += 1 + plusOneCount(g); }
    else if (s === 'no') cantMakeIt++;
    else notReplied++;
  }
  return { coming, maybe, notReplied, cantMakeIt, yesRows, maybeRows, rows: list.length };
}

/**
 * The headcount a guest list holds: PEOPLE, not rows. Everyone on a row that has not said no (the guest, her
 * plus-ones and her kids). The food plan's plan-to number (attendanceBand) and guestCountFor both read this.
 */
export function rosterPeople(guests) {
  return (Array.isArray(guests) ? guests : []).filter((g) => g && rsvpState(g) !== 'no')
    .reduce((n, g) => n + 1 + plusOneCount(g) + kidsOf(g), 0);
}

/**
 * Everyone the list names, in people, a "no" included: what says a list has REACHED a typed count (item 23). A decline
 * frees a seat (openSeats), but it does not make a full list short again.
 */
export function listedPeople(guests) {
  return (Array.isArray(guests) ? guests : []).filter(Boolean)
    .reduce((n, g) => n + 1 + plusOneCount(g) + kidsOf(g), 0);
}

/**
 * A full list stays full (item 23): taking someone off a list that had reached the typed count records it
 * (listReachedCount), so the list is not read as short again and the food does not go back up. Spread into the
 * patch that shrinks the list; {} otherwise. A count raised past the record reads as short again.
 */
export function reachedPatch(event, guests) {
  const planned = Number(event && event.guestCount) || Number(event && event.guestEstimate) || 0;
  const reached = planned > 0 && listedPeople(event.guests) >= planned && listedPeople(guests) < planned;
  return reached ? { listReachedCount: planned } : {};
}

/**
 * Open seats: the planned count less the people on the list who haven't said no, never below zero. A "no"
 * frees its seat (owner, 12/28/2026: "yes open"). The one definition.
 */
export function openSeats(planned, guests) {
  return Math.max(0, (Number(planned) || 0) - rosterPeople(guests));
}

/** "6 haven’t replied" / "1 hasn’t replied". */
export const notRepliedWords = (n) => n + (n === 1 ? ' hasn’t replied' : ' haven’t replied');

/** The line the board and the kit share: "2 coming · 1 maybe · 6 haven’t replied". Parts at zero are left out, except coming. */
export function tallyLine(t, { coming = true } = {}) {
  return [coming ? t.coming + ' coming' : '', t.maybe ? t.maybe + ' maybe' : '', t.notReplied ? notRepliedWords(t.notReplied) : ''].filter(Boolean).join(' · ');
}

/** The nudge button: "Nudge the 3 you can reach" / "Nudge the one you can reach". */
export const nudgeLabel = (n) => (n === 1 ? 'Nudge the one you can reach' : 'Nudge the ' + n + ' you can reach');
