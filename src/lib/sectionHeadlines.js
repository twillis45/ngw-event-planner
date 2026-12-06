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
import { guestTally, tallyLine } from './guestTally';
import { rsvpState } from './rsvp';
import { readSplit, settle, formatCents } from './costSplit';
import { SECTION_LABELS } from './sectionDirectory';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const shortDay = (iso) => new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Venue: the place's name, or the question when there is none. */
export function venueHeadline(event) {
  const vf = venueFor(event || {});
  if (!vf.display) return { label: SECTION_LABELS.venue, figure: 'Where is it?', sub: '' };
  const town = vf.townLine && vf.townLine !== vf.display ? vf.townLine : '';
  return { label: SECTION_LABELS.venue, figure: vf.display, sub: town };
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
    // One count, one vocabulary (lib/guestTally, Guests audit F-09, 12/3/2026).
    const t = guestTally(ev);
    const coming = t.coming;
    const by = t.notReplied && ev.rsvpDeadline && !ps.replyByPassed ? 'replies by ' + shortDay(ev.rsvpDeadline) : '';
    const sub = t.notReplied || t.maybe ? [tallyLine(t, { coming: false }), by].filter(Boolean).join(' · ') + '.'
      : 'Everyone has replied.';
    return { label: 'Who’s coming', figure: of ? coming + ' of ' + of + ' coming' : coming + ' coming', sub };
  }
  if (!of) return null;
  return { label: 'Who’s coming', figure: plural(of, 'guest', 'guests'), sub: '' };
}

// ─── THE SEVEN MORE (11/30/2026, owner: "Go with recommendations") ──────────
// Split the costs, Co-hosts, Share with family and Feeling stuck? opened with
// their title alone; People you're hiring, Who sits where and Your checklist
// lost their figure on a new plan (no vendors, nobody yes yet, no steps).
// Each reads only what its sheet already shows.

/** Split the costs: what is left to settle, or that everyone is even, or the question. */
export function splitHeadline(event, plan) {
  const split = readSplit(event || {}, plan);
  const r = settle(split);
  const label = 'Splitting the costs';
  if (split.people.length < 2 || !r.total) {
    return { label, figure: 'Who’s splitting?', sub: split.people.length ? 'Add who else is in, and what each person paid.' : 'Add who’s in and what each person paid.' };
  }
  if (!r.transfers.length) return { label, figure: 'Everyone’s even', sub: formatCents(r.total) + ' total, split ' + split.people.length + ' ways.' };
  const owed = r.transfers.reduce((a, t) => a + t.amount, 0);   // cents, as settle() keeps them
  return { label, figure: formatCents(owed) + ' to settle', sub: plural(r.transfers.length, 'payment', 'payments') + ' settles it — ' + formatCents(r.each) + ' each.' };
}

/** Co-hosts: the people planning with her, or the invite question. `cohosts` is the sheet's loaded list, or null while it loads. */
export function cohostsHeadline({ isCohost = false, cohosts = null } = {}) {
  const label = 'Who plans with you';
  if (isCohost) return { label, figure: 'You’re co-hosting', sub: '' };
  const n = Array.isArray(cohosts) ? cohosts.length : 0;
  if (n) return { label, figure: plural(n, 'co-host', 'co-hosts'), sub: '' };
  return { label, figure: 'Plan it with someone?', sub: '' };
}

/** Share with family: whether the view-only link is on (the sheet keeps no list of who has it). */
export function familyHeadline(event) {
  const on = !!String((event || {}).familyCode || '').trim();
  return on
    ? { label: 'The family link', figure: 'The link is on', sub: 'Anyone you send it to can look, not change anything.' }
    : { label: 'The family link', figure: 'Share it with family?', sub: '' };
}

/** Feeling stuck?: its own question leads (owner, 11/30/2026); the one next move
 *  (the hero's own nextCue) is the line under it. */
export function helpHeadline(nextCue) {
  // The cue's own count rides its label on the board (" · 4 open"); the line is the move alone.
  const move = nextCue && nextCue.label ? String(nextCue.label).replace(/\s*·\s*\d+ open$/, '') : '';
  return { label: '', figure: 'Have a specific question?', sub: move ? 'Your next move: ' + move : 'Nothing is waiting on you right now.' };
}

/** People you're hiring, before anyone is on the list: how many the sheet suggests below. */
export function vendorsEmptyHeadline(suggested) {
  const n = Number(suggested) || 0;
  return { label: 'Who you’ve hired', figure: 'No one hired yet', sub: n ? plural(n, 'kind of help', 'kinds of help') + ' this event usually needs, below.' : '' };
}

/** Who sits where, before anyone has said yes. */
export function seatingEmptyHeadline() {
  // No "Seated so far" label: nothing is seated because nothing is confirmed (gold07).
  return { label: '', figure: 'No one to seat yet', sub: 'Once someone says yes, their name shows up here to be seated.' };
}

/** Your checklist, before it has steps. */
export function tasksEmptyHeadline() {
  return { label: 'Checked off', figure: 'No checklist yet', sub: '' };
}
