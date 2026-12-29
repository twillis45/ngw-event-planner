// ─── WAVE 2 GROUP B: DATE & TIME, SPACE, SEATS & HELPERS, WHO SITS WHERE ────
// (spec frozen 11/30/2026, §4 B1–B3; https://claude.ai/artifact/96rNERLR627brAWUA1LvoU)
// Each part declared for the shared engine (lib/partPath) the way Food, Venue,
// Money, People you're hiring and Calls to make are (lib/partPaths): the
// questions still to ask, the steps start to finish, and the one button for
// the step that is now. Every value is read from the lib the old sheet reads,
// so the page and the sheet never disagree (UX_11 rule 12).
//
// One owner per fact (spec §7): Venue owns the place checks, so Space's "The
// place" step is a link to Venue's, read from the same reader. Who sits where
// owns the table count, so Space's "Tables" step links there and never writes.
//
// A step shows done only from a saved host fact (#367's rule): our proposed
// start time is ours, not hers, so "Arrival time" is not done until she says.
import { tripKind } from './tripCopy';
import { venuePathState } from './partPaths';
import { partQuestions } from './partPath';
import { eventSpanLabel } from './eventDates';
import { spanNights } from './dates';
import { startTimeIsConfirmed } from './startTime';
import { clockLabel12, parseStartMinutes } from './eventWhen';
import { dateOptionsOf, datePollTally, datePollSettled } from './datePoll';
import { tableCountBasis, guestNeedsAccessibleSeat, guestHasDietNeed } from './seatingPlan';
import { borrowedList } from './borrowedList';
import { bringRows } from './bringRows';
import { helperPeople, confirmHelpersKey, helperNoun } from './helperResponsibility';

const plural = (n, one, many) => (n === 1 ? one : many);
const safe = (fn, dflt) => { try { const v = fn(); return v == null ? dflt : v; } catch { return dflt; } };
const tablesWord = (n) => n + plural(n, ' table', ' tables');

// ── DATE & TIME (B1) ─────────────────────────────────────────────────────────
// The day → the arrival time → dates to offer. The questions are the editor's
// own asks, one at a time: the day while there is none (a month alone is not
// a day), then the time.
/** "6:00 PM" from a stored "18:00"; '' when there is none. */
export const timeLabel = (hhmm) => { const m = safe(() => parseStartMinutes(hhmm), null); return m == null ? '' : safe(() => clockLabel12(m), ''); };

export const DATE_PART = {
  key: 'date',
  questions: [
    { k: 'day', ask: (ev) => !String((ev && ev.date) || '').trim() },
    { k: 'time', ask: (ev) => !!String((ev && ev.date) || '').trim() && !String((ev && ev.startTime) || '').trim() },
  ],
  steps: [
    { k: 'day', label: (s) => (s.nights > 0 ? 'The dates' : 'The day'), done: (s) => s.dayDone,
      // With ranges on the invite and no day yet, the poll is how the day is picked.
      now: (s) => !s.dayDone && !(s.poll.shown && s.poll.ranges > 0),
      value: (s) => (s.dayDone ? s.span : s.datesToConfirm ? 'Last day not set' : 'Not set') },
    { k: 'poll', label: 'Dates to offer', when: (s) => s.poll.shown, done: (s) => s.poll.used,
      now: (s) => !s.poll.used && !s.dayDone && s.poll.ranges > 0,
      value: (s) => (s.poll.used ? 'Used' : s.poll.asked ? s.poll.answered + ' of ' + s.poll.asked + ' answered'
        : s.poll.ranges ? s.poll.ranges + plural(s.poll.ranges, ' range', ' ranges') : 'None yet') },
    { k: 'time', label: 'Arrival time', done: (s) => s.timeDone, now: (s) => s.dayDone && !s.timeDone,
      value: (s) => (s.time ? s.time + (s.timeDone ? '' : ' · our pick') : 'Not set') },
  ],
  action: (s, current) => {
    if (current === 'day') return { step: 'day', kind: 'day', label: 'Set the day' };
    if (current === 'poll') return s.poll.lead ? { step: 'poll', kind: 'poll', label: 'Use these dates', id: s.poll.lead.id } : null;
    if (current === 'time') {
      if (s.proposal) return { step: 'time', kind: 'use-time', label: 'Use ' + s.proposal.label };
      // Our time is in the field, awaiting her yes (the editor's "that's right").
      if (s.time && !s.timeDone) return { step: 'time', kind: 'confirm-time', label: 'Yes, ' + s.time + ' is right' };
      return { step: 'time', kind: 'time', label: 'Set the time' };
    }
    return null;
  },
};

/**
 * `proposal` is proposeStartTime(event, weather), the editor's own (or null).
 * The poll shows where the sheet shows it: once ranges exist, or on the two
 * playbooks whose rows ask for it. Its lead is the range most guests ticked,
 * never a range nobody did.
 */
export function datePathState(ev, { proposal = null } = {}) {
  const e = ev || {};
  const raw = Array.isArray(e.dateOptions) ? e.dateOptions : [];
  const shown = raw.length > 0 || ['Group Trip', 'Team Retreat'].includes(e.type);
  const tally = safe(() => datePollTally(e), { rows: [], answered: 0, asked: 0 });
  const top = Math.max(0, ...tally.rows.map((r) => r.count));
  const lead = top > 0 ? tally.rows.find((r) => r.count === top) : null;
  const dayDone = !!String(e.date || '').trim() && !e.datesToConfirm;
  return {
    qs: partQuestions(DATE_PART, e),
    dayDone,
    datesToConfirm: !!e.datesToConfirm,
    nights: safe(() => spanNights(e), 0),
    span: safe(() => eventSpanLabel(e), '') || '',
    time: timeLabel(e.startTime),
    timeDone: safe(() => startTimeIsConfirmed(e), false),
    proposal: proposal && proposal.hhmm ? { hhmm: proposal.hhmm, label: proposal.label || timeLabel(proposal.hhmm), why: proposal.why || '' } : null,
    poll: {
      shown,
      ranges: safe(() => dateOptionsOf(e).length, 0),
      answered: tally.answered,
      // Only a live poll counts asks: the sheet's own rule (signed out, nothing is counted).
      asked: tally.answered > 0 ? tally.asked : 0,
      lead,
      used: safe(() => datePollSettled(e), false),
    },
  };
}

// ── SPACE, SEATS & HELPERS (B2) ──────────────────────────────────────────────
// The place (Venue's) → tables (Who sits where's) → what to bring → borrowed
// back → helpers confirmed. No questions: the place questions are Venue's.
export const SPACE_PART = {
  key: 'space',
  questions: [],
  steps: [
    { k: 'place', label: 'The place', done: (s) => s.place.status === 'handled',
      value: (s) => (s.place.missing ? s.place.missing + ' to check' : 'All set') },
    { k: 'tables', label: 'Tables', when: (s) => !!s.tables, done: (s) => s.tables.host,
      value: (s) => s.tables.value },
    { k: 'bring', label: 'What to bring', when: (s) => s.bring.total > 0, done: (s) => s.bring.left === 0,
      value: (s) => (s.bring.left ? s.bring.left + ' still needed' : 'All covered') },
    { k: 'borrowed', label: 'Borrowed back', when: (s) => s.borrowed.total > 0, done: (s) => s.borrowed.back >= s.borrowed.total,
      value: (s) => s.borrowed.back + ' of ' + s.borrowed.total + ' back' },
    // "of N" counts PEOPLE, as the board's chip does (owner 12/16/2026; 12/23/2026). `total` and `confirmed` stay the jobs.
    { k: 'helpers', label: 'Helpers confirmed', when: (s) => s.helpers.total > 0, done: (s) => s.helpers.confirmed >= s.helpers.total,
      value: (s) => (s.helpers.people.length - s.helpers.people.filter((p) => p.open.length).length) + ' of ' + s.helpers.people.length },
  ],
  // What to bring first: the place is Venue's and the tables are Who sits
  // where's, so this page leads with what only it holds.
  order: ['bring', 'borrowed', 'helpers', 'place', 'tables'],
  action: (s, current) => {
    if (current === 'place') return { step: 'place', kind: 'place', label: 'Check the place' };
    if (current === 'tables') return { step: 'tables', kind: 'tables', label: 'Set the tables' };
    if (current === 'bring') {
      const it = s.bring.rows.find((r) => r.remaining > 0);
      return it ? { step: 'bring', kind: 'bring', label: 'Get the ' + it.label.toLowerCase(), key: it.key } : null;
    }
    if (current === 'borrowed') return { step: 'borrowed', kind: 'borrowed', label: 'Mark what’s back' };
    if (current === 'helpers') {
      const k = confirmHelpersKey(s.helpers.people);
      return k ? { step: 'helpers', kind: 'helper', label: k.label, itemIds: k.ids, name: k.name || null } : null;
    }
    return null;
  },
};

/**
 * `capacity` is playbookCapacity(event); `helpers` the helper jobs
 * (deriveHelperResponsibilities' responsibilities); `seating` the shell's
 * buildSeatingPlan memo; `guests` the count (guestCountFor); `style` the
 * service style (a buffet has no tables to set).
 */
export function spacePathState(ev, { capacity = null, helpers = [], seating = null, guests = null, style = null } = {}) {
  const e = ev || {};
  const rows = safe(() => bringRows(e, capacity), []);
  const names = Object.fromEntries(((capacity && capacity.items) || []).filter(Boolean).map((it) => [it.key, it.short || it.item]));
  const b = safe(() => borrowedList(e, names), { rows: [], back: 0, total: 0, stillToGo: '' });
  const jobs = (helpers || []).filter(Boolean);
  const isConfirmed = (h) => h.status === 'confirmed' || h.status === 'handled';
  const basis = safe(() => tableCountBasis(e), 'default');
  const n = seating && seating.tableCount ? seating.tableCount : 0;
  return {
    qs: [],
    place: venuePathState(e).place,
    // A trip has no tables: its "Who sits where" door is hidden (sectionDirectory VOICE.trip.seating), so the Tables step and its row do not exist (tripCopyLeak, Group Trip 390).
    tables: guests && n && style !== 'buffet' && !tripKind(e) ? {
      n,
      basis,
      host: basis === 'host',
      value: tablesWord(n) + (basis === 'host' ? ' · your number' : ' · our estimate'),
    } : null,
    bring: { rows, total: rows.length, left: rows.filter((r) => r.remaining > 0).length },
    borrowed: b,
    helpers: { total: jobs.length, confirmed: jobs.filter(isConfirmed).length, open: jobs.filter((h) => !isConfirmed(h)), people: helperPeople(jobs) },
  };
}

/**
 * THE PAGE'S HEADLINE, from the facts of the rows beneath it (owner 12/16/2026: "All covered" over seven unconfirmed helpers).
 * "All covered" only when what to bring is covered, what is borrowed is back and every helper is confirmed; else it names what is open.
 * { text, done }; text is null when the plan has nothing here. The one reader for the part page and the two-pane page.
 */
export function spaceHeadline(s) {
  const left = s.bring.left, loans = s.borrowed.total - s.borrowed.back;
  const open = s.helpers.people.filter((p) => p.open.length).length;
  if (left) return { text: left + ' still to get', done: false };
  if (open) return { text: open + ' ' + helperNoun(open) + ' to confirm', done: false };
  if (loans > 0) return { text: loans + ' still to go back', done: false };
  return { text: s.bring.total || s.helpers.total || s.borrowed.total ? 'All covered' : null, done: true };
}

// ── WHO SITS WHERE (B3) ──────────────────────────────────────────────────────
// Tables → seated → easy access and diets placed. The page owns the table
// count (spec §7): its ± is the one that writes it.
export const SEATING_PART = {
  key: 'seating',
  questions: [],
  steps: [
    // Seating people at the tables is her act on them, so a seated guest
    // settles the count as well as her own number does.
    { k: 'tables', label: 'Tables', done: (s) => s.hostTables || s.placed > 0,
      value: (s) => tablesWord(s.tableCount) + (s.hostTables ? ' · your number' : ' · our estimate') },
    // (#85, owner 12/28/2026) Everyone who has not said no, replied or not.
    { k: 'seated', label: 'Seated', when: (s) => s.toSeat > 0, done: (s) => s.toSeat > 0 && s.placed >= s.toSeat,
      value: (s) => s.placed + ' of ' + s.toSeat },
    { k: 'needs', label: 'Easy access and diets placed', when: (s) => s.needs.total > 0, done: (s) => s.needs.placed >= s.needs.total,
      value: (s) => s.needs.placed + ' of ' + s.needs.total + ' placed' },
  ],
  // Nobody to seat: the tables are the one thing to do.
  order: ['seated', 'needs', 'tables'],
  action: (s, current) => {
    if (current === 'seated' || current === 'needs') {
      // The spread uses each guest's group; with nobody seated and someone
      // waiting who has one, it is the one tap (the sheet shows it then too).
      if (s.placed === 0 && s.canSpread) return { step: current, kind: 'spread', label: 'Spread everyone across tables' };
      const left = current === 'needs' ? s.needs.total - s.needs.placed : s.toSeat - s.placed;
      return { step: current, kind: 'seat', label: 'Seat ' + left + ' more' };
    }
    if (current === 'tables') return { step: 'tables', kind: 'tables', label: 'Set the tables' };
    return null;
  },
};

/** `plan` is buildSeatingPlan(event), the shell's memo. */
export function seatingPathState(ev, plan) {
  const p = plan || {};
  const t = p.totals || {};
  const confirmed = Array.isArray(p.confirmed) ? p.confirmed : [];
  const awaiting = p.awaitingChairs || {};
  const chairs = (Number(t.confirmed) || 0) + (Number(awaiting.total) || 0);
  const needy = confirmed.filter((g) => safe(() => guestNeedsAccessibleSeat(g), false) || safe(() => guestHasDietNeed(g), false));
  return {
    qs: [],
    tableCount: Number(p.tableCount) || 0,
    hostTables: safe(() => tableCountBasis(ev), 'default') === 'host',
    confirmed: Number(t.confirmed) || 0,
    seated: Number(t.seated) || 0,
    unseated: Number(t.unassigned) || 0,
    awaiting: Number(awaiting.total) || 0,
    toSeat: chairs,
    placed: (Number(t.seated) || 0) + (Number(awaiting.seated) || 0),
    // The group spread places yes replies only (autoAssignByGroup), so it is offered for them.
    canSpread: (p.unassigned || []).some((g) => g && g.group),
    needs: { total: needy.length, placed: needy.filter((g) => !!g.table).length },
  };
}

// ── THE ENGINE'S STEP (spec §4: by route only, never the title) ───────────────
const PLACE_NOTE_FOCI = ['parking', 'loadIn', 'contact', 'rules'];

/**
 * Which of group B's steps an engine action is about, or null. `r` is the
 * action's resolved route (resolveRoute(actionRoute(ev, a))) and `ff` its
 * declared focusField; `idn` its decision identity (a call is never these).
 */
export function groupBStepFor(part, { r, ff, idn }) {
  if (idn) return null;
  const kind = r && r.kind;
  if (part === 'date') {
    if (kind !== 'date') return null;
    if (r.focus === 'options' || ff === 'date-options') return 'poll';
    return ff === 'event-start' ? 'time' : 'day';
  }
  if (part === 'space') {
    if (kind === 'space') {
      if (r.focus === 'borrowed') return 'borrowed';
      if (PLACE_NOTE_FOCI.includes(r.focus)) return 'place';
      if (/^(caprow-|cap-hero)/.test(ff)) return 'bring';
      // No helper route exists today (spec §4 B2: "to confirm"); one named
      // for helpers lights the helpers step, anything else on Space is unnamed.
      if (/helper/i.test(ff)) return 'helpers';
      return null;
    }
    return kind === 'rain' ? 'place' : null;
  }
  if (part === 'seating') return kind === 'seating' ? 'seated' : null;
  return null;
}
