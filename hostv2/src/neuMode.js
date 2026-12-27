// ─── THE DEPTH LOOK, BEHIND ?neu=1 (owner, 12/8/2026) ────────────────────────
// The neumorphic redesign (design branch design/neumorphic in
// ngw-event-planner-workspace, docs/design/2026-12-08_neumorphic): P1 hold to
// pay, P2 The Day dial, P3 the calendar rail, approved by the owner 12/8/2026.
// It is OFF unless the link says ?neu=1. Like ?parts= and ?shell=, the flag is
// per link: nothing is saved per device, and every link without it lands on
// the app exactly as it is.
//
// HOLD FOR WEIGHT (design principle, owner "the hold is fine for now"): a hold
// is only for money and acts that cannot be taken back. Everything else stays
// one tap.

import { ASK_LABEL } from '@app/lib/sectionDirectory';
import { planPartsOpenName } from '@app/lib/planProgress';
import { actionIsLate } from '@app/lib/actionReason';
import { daysUntil } from '@app/lib/dates';
import { doneOf } from '@app/lib/cueDone';

/** True only when the link asks for the depth look (?neu=1). */
export function neuOn(search) {
  try { return new URLSearchParams(search || '').get('neu') === '1'; } catch { return false; }
}

/** How long a hold takes to confirm, in ms (P1: 1.2 s). */
export const HOLD_MS = 1200;

/** How long the invite's Send key holds, in ms (SD2: a send is a hold, lighter than money's 1.2 s). */
export const SEND_HOLD_MS = 600;

/** How far a hold has filled, 0..1, after `elapsed` ms. */
export function holdProgress(elapsed, ms = HOLD_MS) {
  const e = Number(elapsed);
  if (!Number.isFinite(e) || e <= 0 || !(ms > 0)) return 0;
  return Math.min(1, e / ms);
}

/**
 * Whether a key press may drive a hold. Enter and Space hold like a finger;
 * the browser's auto-repeat of a held key is not a new press.
 */
export function holdKey(e) {
  if (!e || e.repeat) return false;
  return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
}

/**
 * The plan's lights for the Next step strip, read from the one ledger
 * (lib/eventOrientation planRibbon: parts [{ id, handled, now, cueLabel }]).
 * Nothing is guessed: handled is done, the hero's part needs you, the rest are
 * open. `late` (the hero is past its window) makes the hero's light red, not
 * amber, the three-state vocabulary.
 */
export function planLights(ribbon, { late = false } = {}) {
  const parts = (ribbon && Array.isArray(ribbon.parts)) ? ribbon.parts.filter(Boolean) : [];
  const lights = parts.map((p) => ({
    id: p.id,
    label: p.cueLabel || p.id,
    light: p.handled ? 'done' : p.now ? (late ? 'late' : 'needs') : 'open',
  }));
  const done = lights.filter((l) => l.light === 'done').length;
  // The count's wording and the one open part's name come from the one reader (lib/planProgress), never rebuilt here.
  const phase = (ribbon && ribbon.phase) || null;
  const openName = planPartsOpenName({ parts });
  return { lights, done, total: lights.length, ...(phase ? { phase } : {}), ...(openName ? { openName } : {}) };
}

// ─── THE SURFACE SYSTEM (owner 12/8/2026, step 1 of the depth-look build) ───
// Three surfaces and one light, the grammar every neu screen is built from:
//   a KEY is raised (it can be pressed); pressed in = chosen / on;
//   a WELL is carved (it holds a value or fills with progress);
//   a TRAY is a raised plate that holds keys (a sheet's body, a ⋯ menu).
//   LIT is the one thing to do next — at most one per surface, by rule.
// Height is status: raised = available, pressed = chosen, carved = holds.

/** The class for a key: raised, pressed in when chosen, lit when it is the one. */
export function neuKeyClass({ pressed = false, lit = false, size = '' } = {}) {
  return ['neu-key', pressed ? 'is-pressed' : '', lit ? 'is-lit' : '', size ? 'is-' + size : '']
    .filter(Boolean).join(' ');
}

/** How full a well is, 0–1. No total, nothing to fill: 0, never a guess. */
export function wellFill(done, total) {
  const d = Number(done); const t = Number(total);
  if (!Number.isFinite(d) || !Number.isFinite(t) || t <= 0) return 0;
  return Math.max(0, Math.min(1, d / t));
}

/**
 * ONE LIT THING: given a list of "would light" flags, keep only the first.
 * Two lit keys on one surface is a bug in the screen, not a choice for it.
 */
export function oneLit(flags) {
  const list = Array.isArray(flags) ? flags : [];
  const first = list.findIndex(Boolean);
  return list.map((_, i) => i === first);
}

// ─── THE DAY DIAL (P2, owner-approved 12/8/2026; built 12/9) ─────────────────
// The day's moments around a ring, the one you're on lit. Each dot's place is
// its order in the day (not its clock), so an untimed day still reads; a dot
// is `done` (ticked on the day's own ledger), `behind` (its time has passed
// and it isn't ticked — live day only), `penciled` (no time yet) or `open`.
// Pure, so the ring is testable without a browser.
export function dialDots(moments, { active = 0, done = {}, nowMin = null, minsOf = () => null, live = false } = {}) {
  const list = Array.isArray(moments) ? moments : [];
  const n = list.length;
  return list.map((m, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
    const ticked = !!(m && m.id && done[m.id]);
    const at = m && m.time ? minsOf(m.time) : null;
    let state = 'open';
    if (i === active) state = 'active';
    else if (ticked) state = 'done';
    else if (live && at != null && nowMin != null && at < nowMin) state = 'behind';
    else if (!(m && m.time)) state = 'penciled';
    return { id: (m && m.id) || String(i), i, x: 50 + 42 * Math.cos(a), y: 50 + 42 * Math.sin(a), state };
  });
}

// ─── THE CALENDAR RAIL (P3 = concept C4, owner-approved 12/8/2026) ───────────
// One carved rail, top to bottom: what's done (one bead), today (the LED),
// each coming day that holds a step (its first step, "+ N more"), and the day
// itself (the lit bead). Distance is time, and nearer days get more room: a
// bead sits at sqrt(days from today) of the way down. Reads lib/planCalendar's
// items, so it can never disagree with the checklist.
// How many open steps the calendar calls late: the one count the rail's today bead and the Today's-session tile both say.
// lateItems is the list; calendarLate its length. The tile, the rail, the calm gate and the hero's late rows all read these.
export function lateItems(items, today) {
  const tasks = (Array.isArray(items) ? items : []).filter((i) => i && i.date && i.kind !== 'event');
  return tasks.filter((i) => !i.done && (typeof i.overdue === 'boolean' ? i.overdue : i.date < today));
}
export function calendarLate(items, today) {
  return lateItems(items, today).length;
}
// Where the tile's late number opens, for several late rows (owner 12/26/2026): steps alone, the checklist; calls alone, Calls to make
// ('decisions', sectionDirectory; a call the checklist has no step for is a Calendar row of kind 'call'); anything else, a mix of the two
// included, the Calendar, the one list that holds every late row.
export function lateOpens(items, today) {
  const late = lateItems(items, today);
  if (late.every((i) => i.kind === 'task')) return 'tasks';
  return late.every((i) => i.kind === 'call') ? 'decisions' : 'calendar';
}
// The late card's words (owner, 12/27/2026): the line says what a row does, the key says what you will see. LATE_PLACE is each page in
// the host's words, read by the sentence under the tiles too.
export const LATE_PLACE = { calendar: 'your calendar', decisions: 'Calls to make', tasks: 'your checklist' };
const openToSee = (count) => `Open ${count === 1 ? 'it' : 'one'} to see what it needs.`;
export const lateHeroLine = (count) => `${count} late. ${openToSee(count)}`;
// The card of steps before the day (owner 12/27/2026, "Approve both"), after the gate's own label ("3 steps before the day").
export const stepsHeroLine = (label, count) => `${label.charAt(0).toUpperCase() + label.slice(1)}. ${openToSee(count)}`;
export const lateKeyWords = (count, to) => `See ${count > 5 ? `all ${count}` : count === 1 ? 'it' : 'them'} in ${LATE_PLACE[to]}`;

// ONE LATE ITEM IS NAMED (owner 12/26/2026, "Build it that way"): with exactly one, the "N late" link says '1 late: <item>, <who>.' and opens it.
export function soleLate(items, today) {
  const late = lateItems(items, today);
  return late.length === 1 ? late[0] : null;
}
export function lateWords(it) {
  const said = `1 late: ${it.what || it.label}${it.whom ? ', ' + it.whom : ''}`;
  return /[.?!]$/.test(said) ? said : said + '.';
}
// The asks (decisions, bookings) the plan's order carries as late that the Calendar does not: the one place that counts them.
export function queueLate(queue, event) {
  return (Array.isArray(queue) ? queue : []).filter((a) => a && a.dueInDays != null && actionIsLate(a, event)).length;
}
// The late count Today's tile, the parts counter and the idle face print: the Calendar's late rows, else the plan's late asks.
export function lateCount(items, queue, event, today) {
  return calendarLate(items, today) || queueLate(queue, event);
}
// ONE PARTS COUNTER, one claim (hero r4, item 1; re-score of ebc0ba4d5): the ledger's parts count is what the strip, the bar above the plate and the
// green "All N done" row print. Whenever an ask leads the hero or the checklist has late rows, "all handled" is not a claim the screen can make, so the
// count is withheld (null) there; everything that prints it reads this one function, and the aside's "Nothing else is waiting" reads the same late count.
export function partsStanding(ribbon, { late = 0, ask = false } = {}) {
  if (!ribbon || !ribbon.total) return null;
  if (ribbon.done >= ribbon.total && (late > 0 || ask)) return null;
  return { done: ribbon.done, total: ribbon.total };
}
// ONE TEST OF "TODAY": dated today, or a step whose window closed before the plan was made (due now, not late). The rail's today bead,
// the Today's-session tile and the Calendar's Today list all read it, so none says "nothing today" over a step the hero calls due now.
export const heldToday = (i, today) => !!i && (i.date === today || (!!i.dueNow && i.date < today));
export function railBeads(items, today, eventDate) {
  const list = Array.isArray(items) ? items.filter((i) => i && i.date) : [];
  const daysFrom = (iso) => daysUntil(iso, new Date(today + 'T00:00:00'));
  const tasks = list.filter((i) => i.kind !== 'event');
  const doneBefore = tasks.filter((i) => i.done && i.date < today).length;
  // Late by the checklist's own rule (planCalendar's overdue, taskIsOverdue), so the rail and Past due never disagree
  // (owner screenshot 12/9 13:10: the headline said 10 late, the rail 11). Items without the flag fall back to the date.
  const late = calendarLate(items, today);
  const dueToday = tasks.filter((i) => !i.done && heldToday(i, today));
  const end = eventDate && eventDate >= today ? daysFrom(eventDate) : null;
  const byDay = new Map();
  for (const i of tasks) if (!i.done && i.date > today && (!eventDate || i.date < eventDate)) {
    if (!byDay.has(i.date)) byDay.set(i.date, []);
    byDay.get(i.date).push(i);
  }
  const span = Math.max(1, end != null ? end : Math.max(0, ...[...byDay.keys()].map(daysFrom)));
  const at = (d) => 0.14 + 0.86 * Math.sqrt(Math.max(0, d) / span);
  const beads = [];
  if (doneBefore) beads.push({ kind: 'done', date: null, t: 0, count: doneBefore });
  beads.push({ kind: 'today', date: today, t: doneBefore ? 0.1 : 0, count: dueToday.length, late, first: dueToday[0] ? dueToday[0].label : null });
  for (const [date, its] of [...byDay.entries()].sort()) beads.push({ kind: 'open', date, t: at(daysFrom(date)), count: its.length, first: its[0].label });
  const onTheDay = eventDate ? tasks.filter((i) => !i.done && i.date === eventDate).length : 0;
  if (end != null && end > 0) beads.push({ kind: 'day', date: eventDate, t: 1, count: onTheDay });
  // keep beads from overlapping: at least 7% apart, in order
  for (let k = 1; k < beads.length; k++) beads[k].t = Math.max(beads[k].t, beads[k - 1].t + 0.07);
  const top = beads[beads.length - 1].t;
  if (top > 1) for (const b of beads) b.t = b.t / top;
  return beads;
}

// Where each rail bead sits, in px: by time (railBeads' t), but never closer than GAP to the one above, so two rows
// can't print over each other (owner screenshot 12/9 13:32). The rail is as tall as its beads need.
const RAIL_GAP = 64;
export function railLayout(beads, per = 84) {
  const H0 = Math.max(3, beads.length) * per;
  const ys = [];
  beads.forEach((b, k) => { ys.push(Math.max(b.t * H0, k ? ys[k - 1] + RAIL_GAP : 22)); });
  const H = Math.max(H0, (ys[ys.length - 1] || 0) + 22);
  return { ys, H };
}

// SCREEN OFF's next moment (NeuScreenOff.jsx).
/** The first moment from now that is not checked off, and when the last one before now was: { next, nextMins, prevMins }. */
export function nextMoment(ros, minsOf, nowMins, done) {
  const timed = (Array.isArray(ros) ? ros : []).filter((r) => r && r.time).map((r) => ({ r, m: minsOf(r.time) })).filter((x) => Number.isFinite(x.m)).sort((a, b) => a.m - b.m);
  const hit = timed.find((x) => x.m >= nowMins && !doneOf(x.r, done));
  if (!hit) return { next: null, prevMins: null, nextMins: null };
  const past = timed.filter((x) => x.m < nowMins);
  return { next: hit.r, nextMins: hit.m, prevMins: past.length ? past[past.length - 1].m : null };
}

// PINCH TO MONTHS (canvas CA3): the rail folded to weeks under their months. A deeper well means more is due.
/** [{ month, weeks: [{ from, to, count, done, first, isDay, isNow }] }] from the calendar's items, in date order. */
export function railMonths(items, today, eventDate) {
  const list = (Array.isArray(items) ? items : []).filter((i) => i && i.date && i.kind !== 'event');
  const monday = (iso) => { const d = new Date(iso + 'T12:00:00'); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d.toISOString().slice(0, 10); };
  const weeks = new Map();
  // The day stands alone (CA3: "Sat, Dec 12 · The day"), apart from its week.
  const keyOf = (iso) => (eventDate && iso === eventDate ? eventDate + '~day' : monday(iso));
  for (const i of list) { const w = keyOf(i.date); if (!weeks.has(w)) weeks.set(w, []); weeks.get(w).push(i); }
  if (eventDate && !weeks.has(eventDate + '~day')) weeks.set(eventDate + '~day', []);
  const out = [];
  for (const [w, its] of [...weeks.entries()].sort()) {
    const dates = its.map((i) => i.date).sort();
    const isDay = w.endsWith('~day');
    const from = isDay && !dates.length ? eventDate : dates[0];
    const to = isDay && !dates.length ? eventDate : dates[dates.length - 1];
    const month = new Date(w.slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'long' });
    const wk = { from, to, count: its.length, done: its.length > 0 && its.every((i) => i.done), first: its[0] ? its[0].label : null,
      isDay, isNow: !isDay && !!today && monday(today) === w };
    if (!out.length || out[out.length - 1].month !== month) out.push({ month, weeks: [] });
    out[out.length - 1].weeks.push(wk);
  }
  return out;
}
/** A section's one-word key label (canvas YP1: "Food", "Hiring", "Seats"). The full label stays the key's name for
 *  screen readers; this is only what fits on a square key. Unknown labels keep their first part.
 *  "Space & helpers", not "Space" (owner 12/10: "user doesn't know where helpers section is"). */
const KEY_WORDS = {
  'Guests & invite': 'Guests', 'People you’re hiring': 'Hiring',
  'Space, seats & helpers': 'Space & helpers', 'Who sits where': 'Seats', 'Your checklist': 'Checklist', 'Your money': 'Money',
  'Calls to make': 'Calls', 'What could go wrong': 'Risks', 'Split the costs': 'Split', 'Share with family': 'Family',
  'You & settings': 'Settings', 'Who pays for what': 'Who pays', 'Your days': 'Days', 'The crab order': 'Crab order',
  'The One-Event Pass': 'Pass', 'Feeling stuck?': 'Stuck?', [ASK_LABEL]: 'Ask', 'Date & time': 'Date', 'Where you’re going': 'Going',
};
export function keyWord(label) {
  const l = String(label || '').trim();
  if (KEY_WORDS[l]) return KEY_WORDS[l];
  return l.split(/,| & /)[0].trim() || l;
}
/** A plan's dial (canvas HX6 "Your plans"): the runway in one number and its unit, from days until the day. */
export function planDial(d) {
  if (d === null || d === undefined || !Number.isFinite(d)) return { n: '—', u: 'no date' };
  if (d < 0) return { n: '—', u: 'past' };
  if (d === 0) return { n: '0', u: 'today' };
  if (d < 60) return { n: String(d), u: d === 1 ? 'day' : 'days' };
  const m = Math.round(d / 30);
  return { n: String(m), u: 'months' };
}


// ─── THE DIAL AS A CLOCK (owner 12/11/2026: "add a dial and degree"; a frosted inlay coloured by the step's type) ───
// Each moment sits at its TIME around the rim, not at an even notch: the day's first to last time spans 330°, hour
// ticks mark the clock between them, and a moment without a time sits between its neighbours. Moments at the same
// time are nudged apart (6° at least) so every one stays tappable. The phase is lib/dayPhases' own rule — before the
// doors is Setup, the doors' quarter hour is Doors, after them a prep row is Send-off and the rest is The event —
// never a type the plan does not carry.
// "Doors" read as jargon on a home cookout (owner 12/11, "what does doors mean here"): the dial says it plainly.
export const DIAL_PHASE_LABEL = { setup: 'Getting ready', doors: 'Guests arrive', program: 'The event', wrap: 'Send-off' };
// A trip has no doors and no guests to let in (owner 12/12/2026: names follow the workflow).
export const TRIP_PHASE_LABEL = { setup: 'Getting ready', doors: 'You arrive', program: 'Your day', wrap: 'Heading home' };
const DIAL_SPAN = 330;
const DIAL_GAP = 6;
export function dialClock(moments, { minsOf = () => null, startMin = null } = {}) {
  const list = Array.isArray(moments) ? moments : [];
  const n = list.length;
  const t = list.map((m) => { const v = m && m.time ? minsOf(m.time) : null; return Number.isFinite(v) ? v : null; });
  // Anchor (the doors): the first timed row that is not prep, else the first timed row.
  // The event's own start time is when guests arrive (owner 12/11: a 9:45 AM cook step was called "Doors" because it
  // was the first non-prep row). Only without a start time does the first non-prep row stand in.
  let anchor = Number.isFinite(startMin) ? startMin : null;
  if (anchor == null) for (let i = 0; i < n; i++) if (t[i] != null && !(list[i] && list[i].type === 'prep')) { anchor = t[i]; break; }
  if (anchor == null) anchor = t.find((v) => v != null) ?? null;
  const phases = list.map((m, i) => {
    if (t[i] == null || anchor == null) return m && m.type === 'prep' && i < n / 2 ? 'setup' : (m && m.type === 'prep' ? 'wrap' : 'program');
    const rel = t[i] - anchor;
    if (rel < -15) return 'setup';
    if (rel <= 15) return 'doors';
    return m && m.type === 'prep' ? 'wrap' : 'program';
  });
  const timed = t.filter((v) => v != null);
  const first = timed.length ? Math.min(...timed) : null;
  const last = timed.length ? Math.max(...timed) : null;
  const byTime = timed.length >= 2 && last > first;
  // Raw angles: by time, or evenly when the day has no clock to read.
  let deg = list.map((_, i) => (byTime ? (t[i] == null ? null : (DIAL_SPAN * (t[i] - first)) / (last - first)) : (360 * i) / Math.max(n, 1)));
  if (byTime) {
    // A moment without a time: between the nearest timed neighbours, by its place in the list.
    for (let i = 0; i < n; i++) {
      if (deg[i] != null) continue;
      let a = i - 1; while (a >= 0 && deg[a] == null) a--;
      let b = i + 1; while (b < n && deg[b] == null) b++;
      const da = a >= 0 ? deg[a] : 0; const db = b < n ? deg[b] : DIAL_SPAN;
      const ia = a >= 0 ? a : -1; const ib = b < n ? b : n;
      deg[i] = da + ((db - da) * (i - ia)) / (ib - ia);
    }
    // Keep the list's order around the rim, at least DIAL_GAP apart; squeeze back inside the span if that overflows.
    for (let i = 1; i < n; i++) if (deg[i] < deg[i - 1] + DIAL_GAP) deg[i] = deg[i - 1] + DIAL_GAP;
    const over = deg[n - 1];
    if (over > 352) deg = deg.map((d) => (d * 352) / over);
  }
  // Hour ticks on the same piecewise mapping as the moments (time → angle through each timed moment).
  const ticks = [];
  if (byTime) {
    const pts = list.map((_, i) => [t[i], deg[i]]).filter(([v]) => v != null).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const at = (min) => {
      for (let k = 1; k < pts.length; k++) {
        const [t0, d0] = pts[k - 1]; const [t1, d1] = pts[k];
        if (min <= t1) return t1 === t0 ? d0 : d0 + ((d1 - d0) * (min - t0)) / (t1 - t0);
      }
      return pts[pts.length - 1][1];
    };
    const hours = Math.floor(last / 60) - Math.ceil(first / 60) + 1;
    const every = hours > 10 ? 2 : 1;
    for (let h = Math.ceil(first / 60); h * 60 <= last; h++) {
      const h12 = ((h % 24) + 24) % 24;
      ticks.push({ min: h * 60, deg: at(h * 60), label: (h - Math.ceil(first / 60)) % every === 0 ? String(h12 % 12 || 12) + (h12 < 12 ? 'a' : 'p') : '' });
    }
  }
  return { byTime, phases, deg, ticks };
}

/**
 * wxShort — the forecast line in the depth look, short enough for one line on a phone (owner 12/11 04:38, "Should
 * this wrap? Is it understandable quickly?"). It reads weather.js forecastLine and only trims its words: "36°–50°F"
 * becomes "36–50°", "0% chance of rain or snow" becomes "Dry", any other chance "40% rain". Nothing is invented: a
 * part the line does not carry stays out.
 */
export function wxShort(line) {
  return String(line || '')
    .replace(/(-?\d+)°–(-?\d+)°F/, '$1–$2°')
    .replace(/(-?\d+)°F/, '$1°')
    .replace(/\b0% chance of rain or snow/, 'Dry')
    .replace(/(\d+)% chance of rain or snow/, '$1% rain')
    .trim();
}
