// ─── sectionHeadlines — the big line a section opens with ──────────────────
// EVERY SECTION KEEPS A STRONG HERO HEADLINE (owner, 11/29/2026: "I want to keep
// the strong hero large headlines for each section"; UX_12 §4). Nine sections
// opened with one; Venue, Guests and Calendar opened with their title alone.
// These are the facts each of those three leads with, read from the sources the
// section already shows, so the headline can never disagree with the page:
//   label   the small line above (sentence case, never an eyebrow)
//   figure  the headline, at the figure size (44 on a phone, 52 from 1024)
//   sub     the line under it, or ''
// Both hostv2 shells (the sheet and the part page) read these; neither words its own.
import { venueFor } from './venueFor';
import { calendarToday } from './planCalendar';
import { localISO, getToday } from './dates';
import { guestPathState } from './guestPath';
import { guestCountFor } from './guestCountFor';
import { confirmedRsvpCovers } from './confirmedCovers';
import { rsvpState } from './rsvp';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const shortDay = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Venue: the place's name, or the question when there is none. */
export function venueHeadline(event) {
  const vf = venueFor(event || {});
  if (!vf.display) return { label: 'Where it happens', figure: 'Where is it?', sub: '' };
  const town = vf.townLine && vf.townLine !== vf.display ? vf.townLine : '';
  return { label: 'Where it happens', figure: vf.display, sub: town };
}

/** Calendar: what is late, else due today, else this week; under it, the days to go. */
export function calendarHeadline(event, now) {
  const ev = event || {};
  const t = calendarToday(ev, now);
  const figure = t.late.length ? t.late.length + ' late'
    : t.today.length ? t.today.length + ' due today'
    : t.week.length ? t.week.length + ' this week'
    : 'Nothing due this week';
  const today = localISO(getToday(now));
  const toGo = ev.date ? Math.round((new Date(String(ev.date).slice(0, 10) + 'T00:00:00') - new Date(today + 'T00:00:00')) / 864e5) : null;
  const sub = toGo === null || toGo < 0 ? '' : toGo === 0 ? 'Today is the day.' : toGo === 1 ? 'Tomorrow is the day.' : toGo + ' days to go.';
  return { label: 'Your plan by date', figure, sub };
}

/**
 * Guests: null while a question is open (the question is the headline then).
 * Tracking replies by name: "5 of 8 coming", and who hasn't replied by when.
 * Otherwise the number she is planning for.
 */
export function guestsHeadline(event, { now = new Date() } = {}) {
  const ev = event || {};
  const ps = guestPathState(ev, { now });
  if (ps.qs.length) return null;
  const guests = Array.isArray(ev.guests) ? ev.guests : [];
  const planned = Number(guestCountFor(ev).count) || null;
  const of = ps.locked || planned;
  const tracking = ps.byName && guests.length > 0
    && (ev.guestMode !== 'count' || !!ev.invitesSentAt || guests.some((g) => rsvpState(g) !== 'pending'));
  if (tracking) {
    const coming = confirmedRsvpCovers(ev);
    const pending = guests.filter((g) => rsvpState(g) === 'pending').length;
    const by = ev.rsvpDeadline && !ps.replyByPassed ? 'replies by ' + shortDay(ev.rsvpDeadline) : '';
    const sub = pending ? [plural(pending, 'hasn’t replied', 'haven’t replied'), by].filter(Boolean).join(' · ') + '.'
      : 'Everyone has replied.';
    return { label: 'Who’s coming', figure: of ? coming + ' of ' + of + ' coming' : coming + ' coming', sub };
  }
  if (!of) return null;
  return { label: 'Who’s coming', figure: plural(of, 'guest', 'guests'), sub: '' };
}
