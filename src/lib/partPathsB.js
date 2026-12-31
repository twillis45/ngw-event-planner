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
import { venuePathState, placeRowValue } from './partPaths';
import { partQuestions } from './partPath';
import { eventSpanLabel } from './eventDates';
import { spanNights } from './dates';
import { startTimeIsConfirmed } from './startTime';
import { clockLabel12, parseStartMinutes } from './eventWhen';
import { dateOptionsOf, datePollTally, datePollSettled } from './datePoll';
import { hasSeat, tableCountBasis, guestNeedsAccessibleSeat, guestHasDietNeed } from './seatingPlan';
import { borrowedList } from './borrowedList';
import { bringRows } from './bringRows';
import { helperPeople, helperStandings, helperNoun } from './helperResponsibility';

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

// ── GEAR (B2) ────────────────────────────────────────────────────────────────
// Tables (Who sits where's) → what to bring → borrowed
// back. (The place moved to Venue, 12/28/2026; who is helping left for its own screen, HELPERS_PART below, 12/19/2026.) No questions: the place questions are Venue's.
export const SPACE_PART = {
  key: 'space',
  questions: [],
  steps: [
    { k: 'tables', label: 'Tables', when: (s) => !!s.tables, done: (s) => s.tables.host,
      value: (s) => s.tables.value },
    { k: 'bring', label: 'What to bring', when: (s) => s.bring.total > 0, done: (s) => s.bring.left === 0,
      value: (s) => (s.bring.left ? s.bring.left + ' still needed' : 'All covered') },
    { k: 'borrowed', label: 'Borrowed back', when: (s) => s.borrowed.total > 0, done: (s) => s.borrowed.back >= s.borrowed.total,
      value: (s) => s.borrowed.back + ' of ' + s.borrowed.total + ' back' },
  ],
  // What to bring first: the tables are Who sits where's, so this page leads with what only it holds. The place is Venue's (GEAR.md, 12/28/2026).
  order: ['bring', 'borrowed', 'tables'],
  action: (s, current) => {
    if (current === 'tables') return { step: 'tables', kind: 'tables', label: 'Set the tables' };
    if (current === 'bring') {
      // The next thing nobody has (WHO-GOT-IT.md): something a helper is bringing waits on them, not on the host.
      const it = s.bring.rows.find((r) => r.remaining > 0 && !r.helper);
      return it ? { step: 'bring', kind: 'bring', label: 'Get the ' + it.label.toLowerCase(), key: it.key } : null;
    }
    if (current === 'borrowed') return { step: 'borrowed', kind: 'borrowed', label: 'Mark what’s back' };
    return null;
  },
};

/**
 * `capacity` is playbookCapacity(event); `seating` the shell's
 * buildSeatingPlan memo; `guests` the count (guestCountFor); `style` the
 * service style (a buffet has no tables to set).
 */
export function spacePathState(ev, { capacity = null, seating = null, guests = null, style = null } = {}) {
  const e = ev || {};
  const rows = safe(() => bringRows(e, capacity), []);
  const names = Object.fromEntries(((capacity && capacity.items) || []).filter(Boolean).map((it) => [it.key, it.short || it.item]));
  const b = safe(() => borrowedList(e, names), { rows: [], back: 0, total: 0, stillToGo: '' });
  const basis = safe(() => tableCountBasis(e), 'default');
  const n = seating && seating.tableCount ? seating.tableCount : 0;
  return {
    qs: [],
    place: (() => { const v = venuePathState(e); return { ...v.place, word: placeRowValue(v) }; })(),
    // A trip has no tables: its "Who sits where" door is hidden (sectionDirectory VOICE.trip.seating), so the Tables step and its row do not exist (tripCopyLeak, Group Trip 390).
    tables: guests && n && style !== 'buffet' && !tripKind(e) ? {
      n,
      basis,
      host: basis === 'host',
      value: tablesWord(n) + (basis === 'host' ? ' · your number' : ' · our estimate'),
    } : null,
    // An item is covered once it is had, or once the helper bringing it is confirmed.
    bring: { rows, total: rows.length, left: rows.filter((r) => r.remaining > 0 && !(r.helper && e.helperConfirmed && e.helperConfirmed[r.key] === true)).length },
    borrowed: b,
  };
}

/**
 * THE PAGE'S HEADLINE, from the facts of the rows beneath it (owner 12/16/2026: "All covered" over seven unconfirmed helpers).
 * "All covered" only when what to bring is covered, what is borrowed is back and every helper is confirmed; else it names what is open.
 * { text, done }; text is null when the plan has nothing here. The one reader for the part page and the two-pane page.
 */
export function spaceHeadline(s) {
  const left = s.bring.left, loans = s.borrowed.total - s.borrowed.back;
  if (left) return { text: left + ' still to get', done: false };
  if (loans > 0) return { text: loans + ' still to go back', done: false };
  return { text: s.bring.total || s.borrowed.total ? 'All covered' : null, done: true };
}

// ── HELPERS (its own screen under Your plan, owner 12/19/2026) ───────────────────────────────────────────────────────────────
// Who is helping, what each has, whether each has said yes. One reader (helperResponsibility): the people, and each person's ONE standing word with its
// ONE precedence rule. Told → confirmed. A person is told when the app can show it: the host's word that they confirmed, their own answer through the link,
// or a handoff the host recorded on the message sheet; a link that was only made is not a telling, and is not counted.
const toldIds = (ev) => new Set(Object.values((ev && ev.sendLedger && typeof ev.sendLedger === 'object') ? ev.sendLedger : {})
  .filter((x) => x && x.about && x.about.kind === 'helper' && x.about.id && (x.status === 'handed_off' || x.status === 'accepted')).map((x) => String(x.about.id)));
const isTold = (s, p) => p.standing.ok || s.toldIds.has(String(p.id));

export const HELPERS_PART = {
  key: 'helpers',
  questions: [],
  steps: [
    { k: 'told', label: 'Told their job', when: (s) => s.total > 0, done: (s) => s.people.every((p) => isTold(s, p)),
      value: (s) => s.people.filter((p) => isTold(s, p)).length + ' of ' + s.total },
    { k: 'confirmed', label: 'Helpers confirmed', when: (s) => s.total > 0, done: (s) => s.people.every((p) => p.standing.ok),
      value: (s) => s.people.filter((p) => p.standing.ok).length + ' of ' + s.total },
  ],
  order: ['confirmed', 'told'],
  // The list has no lit key of its own: each person's detail holds "Send <name> their job" (it opens a message for the host to edit and sends nothing).
  action: () => null,
};

/**
 * `helpers` the helper jobs (deriveHelperResponsibilities' responsibilities); `answers` the shell's map of a helper id → their link answer.
 * { qs, total, items, people (each with `standing`), open }. A plan with nobody helping has total 0, so its path has no steps and the door carries no status.
 */
export function helpersPathState(ev, { helpers = [], answers = {} } = {}) {
  const jobs = (helpers || []).filter(Boolean);
  const people = safe(() => helperStandings(helperPeople(jobs), answers), []);
  return { qs: [], total: people.length, items: jobs.length, people, open: people.filter((p) => !p.standing.ok), toldIds: safe(() => toldIds(ev), new Set()) };
}

/**
 * THE HELPERS HEADLINE, from the people's own standing (the one reader). A person who said they can't do it is open work, not covered.
 * { text, done }; text is null when nobody is helping. The tile's status, the Your plan row's sub and this headline all read `open`.
 */
export function helpersHeadline(people) {
  const ps = (people || []).filter(Boolean);
  if (!ps.length) return { text: null, done: false };
  const open = ps.filter((p) => !(p.standing && p.standing.ok)).length;
  if (open) return { text: open + ' ' + helperNoun(open) + ' to confirm', done: false };
  return { text: 'All confirmed', done: true };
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
    { k: 'tables', label: 'Tables', done: (s) => s.hostTables || s.seated > 0,
      value: (s) => tablesWord(s.tableCount) + (s.hostTables ? ' · your number' : ' · our estimate') },
    { k: 'seated', label: 'Seated', when: (s) => s.confirmed > 0, done: (s) => s.confirmed > 0 && s.seated >= s.confirmed,
      value: (s) => s.seated + ' of ' + s.confirmed },
    { k: 'needs', label: 'Easy access and diets placed', when: (s) => s.needs.total > 0, done: (s) => s.needs.placed >= s.needs.total,
      value: (s) => s.needs.placed + ' of ' + s.needs.total + ' placed' },
  ],
  // Nobody has said yes: the tables are the one thing to do.
  order: ['seated', 'needs', 'tables'],
  action: (s, current) => {
    if (current === 'seated' || current === 'needs') {
      // The spread uses each guest's group; with nobody seated and someone
      // waiting who has one, it is the one tap (the sheet shows it then too).
      if (s.seated === 0 && s.canSpread) return { step: current, kind: 'spread', label: 'Spread everyone across tables' };
      const left = current === 'needs' ? s.needs.total - s.needs.placed : s.unseated;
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
  const needy = confirmed.filter((g) => safe(() => guestNeedsAccessibleSeat(g), false) || safe(() => guestHasDietNeed(g), false));
  return {
    qs: [],
    tableCount: Number(p.tableCount) || 0,
    hostTables: safe(() => tableCountBasis(ev), 'default') === 'host',
    confirmed: Number(t.confirmed) || 0,
    seated: Number(t.seated) || 0,
    unseated: Number(t.unassigned) || 0,
    canSpread: (p.unassigned || []).some((g) => g && g.group),
    needs: { total: needy.length, placed: needy.filter((g) => hasSeat(g, Number(p.tableCount) || 0)).length },
  };
}

// ── THE ENGINE'S STEP (spec §4: by route only, never the title) ───────────────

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
      if (/^(caprow-|cap-hero)/.test(ff)) return 'bring';
    }
    // The place checks and the rain plan are Venue's (GEAR.md, 12/28/2026): Gear has no step for them.
    return null;
  }
  // Helpers is its own part now: a route that lands on it lights its confirm step.
  if (part === 'helpers') return kind === 'helpers' ? 'confirmed' : null;
  if (part === 'seating') return kind === 'seating' ? 'seated' : null;
  return null;
}
