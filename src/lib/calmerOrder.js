// ─── A CALMER ORDER (owner YES 12/10/2026, canvas Light-WM2) ─────────────────
//
// When two or more steps have slid past their window, the runway offers a
// re-plan: the same steps, spread across the days left before the day, a few a
// day, in the checklist's own order. Pure: it reads the event and returns the
// plan; the shell shows it and (on "Use this order") writes the new dates.
//
// WHAT IT READS (nothing invented):
//   • which steps slid: planRunway's own 'late' rule (window closed AND it was
//     reachable), so the strip and this sheet can never disagree on the count;
//   • the checklist's order: a step's place is its due date (taskLead
//     taskDueInDays, which a slid and a coming step share), then its place in
//     the list — the comparator lib/checklistPhases uses inside a phase;
//   • the load already on a day: a coming step stays on its own date and counts
//     against that day's room. It is never moved by this order.
//
// WHAT IT DOES NOT DO: move anything past the day, move a coming step, or
// pretend. If the days left cannot hold the slid steps at a calm pace, `fits`
// is false and the caller says so; there is no "still on track" line to print.
//
// A step's date is its `leadDays` (days before the day, ≤ 0), the field
// taskLead reads first; `moves` carries each step's new lead and the old one.
import { planRunway } from './planRunway';
import { daysUntil, getToday } from './dates';
import { numberWord } from './nextStepWords';

/** At most this many a day after today. Today is one thing (the board: "Today, just one thing"). */
export const PER_DAY = 2;
export const TODAY_PER_DAY = 1;

// Same split the checklist rows use (HostShellV2 splitTask): a bold lead, then the detail.
export function splitStep(task) {
  const s = String(task || '').trim();
  const m = /^(.{3,58}?)(:| — |; | \()(.*)$/.exec(s);
  if (!m) return { lead: s, detail: '' };
  return { lead: m[1].trim(), detail: ((m[2] === ' (' ? '(' : '') + m[3]).trim() };
}

const WEEKDAY = { weekday: 'long' };
const SHORT = { weekday: 'short', month: 'short', day: 'numeric' };
function dayName(offset, now) {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  const d = getToday(now);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-US', offset <= 6 ? WEEKDAY : SHORT);
}

/**
 * calmerOrder(event, now, { perDay, todayPerDay }) → null, or
 *   { fits, slid, daysLeft, dayLabel,
 *     days:  [{ offset, dayLabel, steps: [{ id, title, detail, wasDueIn }] }],
 *     moves: [{ id, leadDays, prevLeadDays }],     // what "Use this order" writes
 *     left:  [{ id, title }],                      // slid steps no day had room for
 *     today: { title, detail } | null }            // the one thing for today, when it is one
 * Null unless two or more steps slid (one slid step has no "order" to show).
 */
export function calmerOrder(event, now, { perDay = PER_DAY, todayPerDay = TODAY_PER_DAY } = {}) {
  const run = planRunway(event, now);
  if (!run || run.late < 2) return null;
  const timeline = Array.isArray(event.timeline) ? event.timeline : [];
  const at = new Map(timeline.map((t, i) => [t && t.id, i]));
  const byId = new Map(timeline.map((t) => [t && t.id, t]));
  const days = run.days; // today is 0; the day itself is `days`
  const stepOf = (m) => ({ m, t: byId.get(m.id), i: at.has(m.id) ? at.get(m.id) : 0 });
  const slid = run.marks.filter((m) => m.state === 'late').map(stepOf).filter((x) => x.t)
    .sort((a, b) => a.m.dueIn - b.m.dueIn || a.i - b.i);
  if (slid.length < 2) return null;

  // Room: the days before the day, less what is already due on each (coming steps stay put).
  // A step due before today that is not "late" (a tight start, never reachable) is due now: today's.
  const load = new Array(Math.max(days, 0)).fill(0);
  for (const m of run.marks) {
    if (m.state === 'late' || m.dueIn >= days) continue;
    load[Math.max(0, m.dueIn)] += 1;
  }
  const room = load.map((n, off) => Math.max(0, (off === 0 ? todayPerDay : perDay) - n));

  const placed = load.map(() => []);
  const left = [];
  let off = 0;
  for (const x of slid) {
    while (off < room.length && placed[off].length >= room[off]) off += 1;
    const { lead, detail } = splitStep(x.t.task || x.t.label || x.t.title);
    if (off >= room.length) { left.push({ id: x.t.id, title: lead }); continue; }
    placed[off].push({ id: x.t.id, title: lead, detail, wasDueIn: x.m.dueIn, off });
  }

  const moves = [];
  const outDays = [];
  placed.forEach((steps, o) => {
    if (!steps.length) return;
    outDays.push({ offset: o, dayLabel: dayName(o, now), steps: steps.map(({ off: _o, ...s }) => s) });
    for (const s of steps) {
      const t = byId.get(s.id);
      moves.push({ id: s.id, leadDays: o - days, prevLeadDays: t.leadDays === undefined ? undefined : t.leadDays });
    }
  });

  const fits = left.length === 0;
  const todayDay = outDays.find((d) => d.offset === 0);
  // "Today, just one thing" is said only when today really holds one thing.
  const todayLoad = (load[0] || 0) + (todayDay ? todayDay.steps.length : 0);
  const todayStep = todayDay && todayLoad === 1 ? todayDay.steps[0] : null;
  const eventDay = (() => {
    const e = daysUntil(event.date, now);
    if (e == null) return '';
    if (e === 1) return 'tomorrow';
    const d = getToday(now); d.setDate(d.getDate() + e);
    return d.toLocaleDateString('en-US', e <= 6 ? WEEKDAY : SHORT);
  })();
  return {
    fits, slid: slid.length, daysLeft: days, dayLabel: eventDay,
    days: outDays, moves, left,
    today: todayStep ? { id: todayStep.id, title: todayStep.title, detail: todayStep.detail } : null,
  };
}

/** Apply `moves` to a timeline: each moved step gets its new lead; nothing else changes. */
export function applyOrder(timeline, moves) {
  const to = new Map((moves || []).map((m) => [m.id, m.leadDays]));
  return (Array.isArray(timeline) ? timeline : []).map((t) => (t && to.has(t.id) ? { ...t, leadDays: to.get(t.id) } : t));
}

/** "Still on track for Saturday." — only when it fits; otherwise null (never a hopeful line). */
export function onTrackLine(order) {
  if (!order || !order.fits || !order.dayLabel) return null;
  return `Still on track for ${order.dayLabel}.`;
}

/** The honest line when the days left cannot hold them: names the numbers, never blames. */
export function tightLine(order) {
  if (!order || order.fits) return null;
  const n = order.left.length;
  const d = order.daysLeft;
  return `${d === 1 ? 'There’s one day' : d === 0 ? 'There’s no day' : `There are ${numberWord(d)} days`} before ${order.dayLabel || 'the day'}, and ${n === 1 ? 'one step' : numberWord(n) + ' steps'} won’t fit at a calm pace. Nothing moves unless you say so.`;
}
