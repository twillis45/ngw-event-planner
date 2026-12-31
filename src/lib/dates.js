// Canonical day-difference math — ONE source of truth so every surface agrees on
// "how many days until the event". A YYYY-MM-DD string is parsed as LOCAL midnight
// and measured from local midnight today, so the result is a clean integer that
// never drifts by a day with the time of day or timezone.
//
// This reconciles a latent bug: the weather window was gated in two places that
// computed the day count differently — daysUntil (local-midnight to local-midnight)
// vs an inline `ceil((new Date(iso) - new Date())/day)` (UTC-midnight to now). They
// disagreed by a day right at the 14-day boundary, so a forecast occasionally
// wouldn't show for an event sitting exactly 14 days out.

// Read "now" through Date.now() rather than a bare `new Date()` so a caller can pin
// the clock. Not a test affordance: this module's whole job is time, and time you
// cannot pin is time you cannot check.
export const getToday = (now) => { const d = now ? new Date(now) : new Date(Date.now()); d.setHours(0, 0, 0, 0); return d; };

// ─── THE LOCAL FORMATTER, GIVEN A HOME (2026-09-26) ─────────────────────────
//
// A Date -> its LOCAL YYYY-MM-DD. The inverse of this module's parsing rule, and
// it belongs here for the reason stated at the top: this file is the ONE source
// of truth for calendar-day math, and a formatter that lives anywhere else is
// one an author has to re-derive.
//
// WHY THIS EXISTS AS AN EXPORT RATHER THAN A THIRTEENTH COPY. Measured today:
// ELEVEN inline copies of this exact template across src/lib — including TWO in
// this file, at saturdaysOfMonth and rsvpDeadlineFor — plus `localISO` in
// dateChips.js. Every copy is correct. The copies are not the defect; they are
// the EVIDENCE of it. With nothing canonical to import, each author writes the
// formatter again, and whoever reaches for `toISOString().slice(0, 10)` instead
// gets a UTC date and a bug that only appears for part of the day.
//
// That bug has now been fixed FOUR times, module by module — dateChips,
// dayAlerts, experienceContext, and two test fixtures this morning — and each
// fix stayed inside its own module, which is why there was a fifth.
//
// `toISOString()` is UTC. Using it to make a calendar date is the bug; there is
// no case in this repo where it is the right tool for a YYYY-MM-DD.
export const localISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Whole CALENDAR days from today until `d`. Both sides are midnight, so the result
// is an exact integer and the clock never moves the date: the day before the event
// answers 1 at dawn and at 11pm alike.
//
// This is THE reader. On 2026-07-14 vendorIntelligence.js and vendorCopilot.js were
// each found carrying a private copy that subtracted a wall-clock INSTANT from a
// midnight — `Math.round((eventMidnight - Date.now()) / 86400000)` — under a comment
// declaring them "deliberately self-contained — no import from elsewhere." At 3pm the
// day before, nine hours remain, nine hours round to zero days, and the vendor
// surfaces began announcing "Event Day" and "needed today" to a host whose event was
// tomorrow. CommunicationHub had a third copy that reached the same lie by a different
// route: `new Date('2026-08-04')` parses as UTC midnight, so east of Greenwich its
// ceil() said "Today" the evening before.
//
// Days between two DATES is a calendar question, not a duration question. Anything
// asking it imports this. A private copy of this arithmetic is a bug, not an
// optimization — that is the whole finding.
// "Oct 31" — a YYYY-MM-DD as a host reads it (run 2, R2-11: vendor deadlines
// showed "2026-10-31"). Read as LOCAL noon so no time zone moves the day; the
// year is added only when it is not this year. Anything unreadable is returned
// as given rather than guessed at.
export const usShortDate = (iso, now) => {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || '');
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  const y = (now ? new Date(now) : new Date()).getFullYear();
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() !== y ? { year: 'numeric' } : {}) });
};

/** A date a model wrote as 2027-01-15, alone or inside a sentence, as "January 15, 2027". Anything else is left as written. */
export const isoDatesInWords = (text) => (typeof text !== 'string' ? text : text.replace(/(^|[^\d-])(\d{4})-(\d\d)-(\d\d)(?![\d-])/g, (hit, before, y, m, d) => {
  const dt = new Date(+y, +m - 1, +d);
  return dt.getMonth() === +m - 1 && dt.getDate() === +d ? before + dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : hit;
}));

export const daysUntil = (d, now) => {
  if (!d) return null;
  const target = d instanceof Date ? getToday(d) : new Date(String(d).slice(0, 10) + 'T00:00:00');
  return isNaN(target) ? null : Math.round((target - getToday(now)) / 86400000);
};

// Inside this many days the plan is on short notice (batch 3): the checklist splits into what can still be done and
// what is too late, with what to do instead.
export const SHORT_NOTICE_DAYS = 7;

/** True only on the event's actual calendar date — all day, and only that day. */
export const isEventDay = (d, now) => daysUntil(d, now) === 0;

/** True once the event's date has passed. */
export const isPastEvent = (d, now) => { const n = daysUntil(d, now); return n != null && n < 0; };

// ── MULTI-DAY SPAN (R1 ruling, 2026-07-26) ────────────────────────────────────
// Event-shaped span readers. `event.endDate` (YYYY-MM-DD) is the host-set LAST day
// of a multi-day event; absent or malformed it degrades to the start date, so a
// single-day event answers identically through these helpers and through the raw
// date readers above. An endDate on-or-before the start date is IGNORED, never
// trusted — the span can only extend forward. Engines asking "is the event over /
// live" must ask about the SPAN (these helpers), not event.date; the raw readers
// above stay for genuinely single-date questions (a task deadline, an RSVP cutoff).
export const spanEnd = (event) => {
  const start = event?.date ? String(event.date).slice(0, 10) : null;
  if (!start) return null;
  const end = event?.endDate ? String(event.endDate).slice(0, 10) : null;
  return end && /^\d{4}-\d{2}-\d{2}$/.test(end) && end > start ? end : start;
};

/** Nights between first and last day — 0 for a single-day event. */
export const spanNights = (event) => {
  const end = spanEnd(event);
  if (!end) return 0;
  const a = daysUntil(event.date), b = daysUntil(end);
  return a == null || b == null ? 0 : Math.max(0, b - a);
};

/** Whole calendar days until the LAST day of the event. */
export const daysUntilEnd = (event, now) => daysUntil(spanEnd(event), now);

/** True on any calendar day of the event, first through last inclusive. */
export const isDuringEvent = (event, now) => {
  const ds = daysUntil(event?.date, now), de = daysUntilEnd(event, now);
  return ds != null && de != null && ds <= 0 && de >= 0;
};

/** 1-based day index ("Day 2 of 3") while the event is live; null otherwise. */
export const dayIndexOf = (event, now) =>
  isDuringEvent(event, now) ? 1 - daysUntil(event.date, now) : null;

// ── The month a host named without a day ────────────────────────────────────
// "in June of 2028" is a real answer, just not a date. `event.targetMonth` holds
// it as { year, month, label }. It is NEVER a substitute for `date`: nothing is
// counted, scheduled or deadlined from it. It exists so the surface can repeat
// what the host said instead of answering "No date", and so a day-picker can open
// on the month they already chose.

/** The label of the month the host named, when they gave no day. Null otherwise. */
export const targetMonthLabel = (event) => {
  const t = event && event.targetMonth;
  if (!t || event.date) return null;
  if (t.year == null || t.month == null) return null; // see saturdaysOfMonth — Number(null) is 0
  const y = Number(t.year), m = Number(t.month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 0 || m > 11) return null;
  return String(t.label || '').trim() || null;
};

/**
 * The real Saturdays in a month, as YYYY-MM-DD.
 *
 * A celebration usually lands on one, so these are offered as OPTIONS — the host
 * taps a real day rather than the app inventing one. Formatted from LOCAL parts,
 * never toISOString: east of Greenwich a UTC slice shifts a local-midnight
 * Saturday back to Friday's date, so the chip would say Saturday and write the
 * day before.
 */
export const saturdaysOfMonth = (year, month) => {
  // Guard BEFORE Number(): Number(null) is 0 and Number.isInteger(0) is true, so a
  // null/'' month would otherwise sail through as January of year 0 and return four
  // real-looking Saturdays from the year zero. Caught by the bad-input test.
  if (year == null || month == null || year === '' || month === '') return [];
  const y = Number(year), m = Number(month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 0 || m > 11) return [];
  const out = [];
  const d = new Date(y, m, 1);
  while (d.getMonth() === m) {
    if (d.getDay() === 6) {
      out.push(localISO(d));
    }
    d.setDate(d.getDate() + 1);
  }
  return out;
};

// ── TIME INTELLIGENCE ─────────────────────────────────────────────────────────
// ONE source for "is this event date usable, and what is its standing relative to
// today?" Built on daysUntil so every surface (create flow, Where & when, the action
// plan) agrees. `minLeadDays` lets a caller pass the plan's longest lead time so a date
// that's technically future but too soon for the prep can be flagged as 'rushed'.
//
// status: 'missing' | 'invalid' | 'past' | 'today' | 'tomorrow' | 'rushed' | 'soon' | 'ok'
//   blocking=true means you cannot plan FORWARD on it (no date, unparseable, or in the past).
export const eventDateStatus = (d, opts = {}) => {
  const minLeadDays = Number(opts.minLeadDays) || 0;
  if (!d) return { valid: false, status: 'missing', days: null, blocking: true, severity: 'error', reason: 'Pick a date to build the plan around.' };
  const days = daysUntil(d);
  if (days === null) return { valid: false, status: 'invalid', days: null, blocking: true, severity: 'error', reason: "That date doesn't look right — check it." };
  const dayWord = (n) => `${n} day${n === 1 ? '' : 's'}`;
  if (days < 0)  return { valid: false, status: 'past',     days, blocking: true,  severity: 'error', reason: `That's ${dayWord(-days)} ago — pick a future date.` };
  if (days === 0) return { valid: true, status: 'today',    days, blocking: false, severity: 'info',  reason: "It's today — you're in day-of mode." };
  if (days === 1) return { valid: true, status: 'tomorrow', days, blocking: false, severity: 'warn',  reason: 'Tomorrow — tight, but doable.' };
  if (minLeadDays && days < minLeadDays) return { valid: true, status: 'rushed', days, blocking: false, severity: 'warn', reason: `Only ${dayWord(days)} out — some prep windows are already compressed.` };
  if (days <= 7) return { valid: true, status: 'soon', days, blocking: false, severity: 'info', reason: `${dayWord(days)} out.` };
  return { valid: true, status: 'ok', days, blocking: false, severity: 'info', reason: `${dayWord(days)} out.` };
};

// RSVP deadline — the date guests should reply by. Default = event date − 7 days (same
// local-midnight model as daysUntil). An explicit event.rsvpDeadline override wins. Returns
// { iso, days, hard, source } — hard=false when the event is <7 days out (no firm date to give;
// the ask becomes "as soon as you can"). null when there's no usable event date.
export const rsvpDeadlineFor = (event, now) => {
  if (!event || !event.date) return null;
  if (event.rsvpDeadline) return { iso: event.rsvpDeadline, days: daysUntil(event.rsvpDeadline, now), hard: true, source: 'override' };
  const dte = daysUntil(event.date, now);
  if (dte === null) return null;
  if (dte < 7) return { iso: null, days: dte, hard: false, source: 'soon' };
  const base = new Date(String(event.date).slice(0, 10) + 'T00:00:00');
  base.setDate(base.getDate() - 7);
  const iso = localISO(base);
  return { iso, days: daysUntil(iso, now), hard: true, source: 'derived' };
};

// A single plan task's temporal standing, given its IDEAL lead (days-before-event, e.g. 7
// for a "T-7d" task) and how many days remain. Drives the action plan: a task whose ideal
// window has already passed is 'overdue' (do it ASAP), not silently "upcoming".
//   'unknown' | 'past-event' | 'overdue' | 'due' | 'due-soon' | 'upcoming'
export const taskTimeStatus = (leadDays, daysToEvent) => {
  if (daysToEvent === null || daysToEvent === undefined) return 'unknown';
  if (daysToEvent < 0) return 'past-event';
  const slack = daysToEvent - (Number(leadDays) || 0); // cushion vs the ideal window
  if (slack < 0) return 'overdue'; // policy-exempt: DISPLAY-bucket producer — this 'overdue' is a LABEL, not an authoritative state. It folds in no snooze and no reachability; the ONE overdue policy is lib/taskLead.taskIsOverdue and no consumer may read THIS bucket to drive a red/past-due state (enforced by policyForkEnforcement idiom B).
  if (slack === 0) return 'due';
  if (slack <= 1) return 'due-soon';
  return 'upcoming';
};
