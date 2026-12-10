// ─── ROUND 2 — what a "Run it again" copy can honestly say about the last one ──
// (canvas WM4, owner YES 12/10/2026). PURE: no React, no storage, no clock.
//
// Two jobs, each reading ONLY what the app recorded:
//   roundTwoFacts(source, profile)  — taken ONCE, when the copy is made, from the
//     plan being copied: the real headcount, the real food spend, the lesson note.
//     Any figure the data does not back is null, and the surface leaves that line out.
//   comesWithYou(copy)              — what the copy really carries, read off the copy
//     itself (duplicateEvent's allow-list decides; this lists, never promises).
//
// THE LESSON IS NOT TIED TO A PART. event.lessons is one free-text string written on
// After; it records no part. So it is shown at the top of Your plan, never guessed into
// Food by keyword.
import { plusOneCount } from './plusOneCount';
import { foodReceiptsOf } from './shoppingSpent';
import { deriveHelperResponsibilities } from './helperResponsibility';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
const nonEmpty = (v) => (Array.isArray(v) ? v.length > 0 : isObj(v) ? Object.keys(v).length > 0 : !!v);

/** The headcount the last one really had: the final number the host typed on After
 *  (profile.hostIntelligence attendance, keyed by this plan's id), else the Yes
 *  replies and the people they brought. Null when neither exists. */
export function lastHeadcount(source, profile) {
  const src = isObj(source) ? source : {};
  const obs = profile && isObj(profile.hostIntelligence) && isObj(profile.hostIntelligence.domains)
    && isObj(profile.hostIntelligence.domains.attendance)
    ? profile.hostIntelligence.domains.attendance.observations : null;
  const hit = Array.isArray(obs) ? obs.find((o) => isObj(o) && o.eventId === src.id) : null;
  const typed = hit ? num(hit.actual) : null;
  if (typed != null && typed >= 0 && hit.actual !== '' && hit.actual !== null) return Math.round(typed);
  const yes = (Array.isArray(src.guests) ? src.guests : []).filter((g) => g && g.rsvp === 'Yes');
  if (!yes.length) return null;
  return yes.reduce((n, g) => n + 1 + plusOneCount(g), 0);
}

/** What was really spent on food: the saved receipts, less what was not for the party.
 *  Null when no receipt was saved (an estimate is never presented as spent). */
export function lastFoodSpend(source) {
  const rs = foodReceiptsOf(source);
  if (!rs.length) return null;
  const cents = rs.reduce((c, r) => c + Math.round((num(r.total) || 0) * 100) - Math.round((num(r.notForParty) || 0) * 100), 0);
  return cents > 0 ? cents / 100 : null;
}

/** The note the host wrote on After for next time (event.lessons), trimmed; null if none. */
export function lastLessonOf(source) {
  const t = source && typeof source.lessons === 'string' ? source.lessons.trim() : '';
  return t || null;
}

/** Everything the welcome needs, frozen at copy time. */
export function roundTwoFacts(source, profile) {
  const src = isObj(source) ? source : {};
  return {
    fromId: src.id || null,
    fromName: String(src.name || '').trim() || null,
    headcount: lastHeadcount(src, profile),
    foodSpent: lastFoodSpend(src),
    lesson: lastLessonOf(src),
    welcomed: false,
    lessonSeen: false,
  };
}

/** The lines under "Comes with you": only what the copy truly holds. */
export function comesWithYou(copy) {
  const ev = isObj(copy) ? copy : {};
  const out = [];
  const hasMenu = ['foodChoices', 'foodAdd', 'foodSkip', 'menu'].some((k) => nonEmpty(ev[k]));
  const hasOwners = nonEmpty(ev.foodOwner);
  if (hasMenu || hasOwners) out.push({ id: 'menu', text: hasOwners ? 'The menu and who brought what' : 'The menu' });
  // Each helper, with what they hold in the label's own words (a dish, a task, a setup cue, a supply). One helper with
  // several holds shows the first and "and N more". Nothing is worded here but the joiners.
  let rows = [];
  try {
    const r = deriveHelperResponsibilities(ev);
    const by = new Map();
    for (const x of (r && Array.isArray(r.responsibilities) ? r.responsibilities : [])) {
      const label = String(x.label || '').trim();
      const name = String(x.helperName || '').trim();
      if (!name) continue;
      if (!by.has(x.helperId)) by.set(x.helperId, { name, labels: [] });
      if (label) by.get(x.helperId).labels.push(label);
    }
    rows = [...by.values()];
  } catch { rows = []; }
  if (rows.length) {
    // One helper per line: the name, then what they held, in the record's own words.
    const one = (h) => {
      const more = h.labels.length - 1;
      return { name: h.name, job: h.labels.length ? `${h.labels[0]}${more > 0 ? ` and ${more} more` : ''}` : '' };
    };
    const people = rows.map(one);
    out.push({ id: 'helpers', text: 'Your helpers: ' + people.map((x) => (x.job ? `${x.name}: ${x.job}` : x.name)).join('; '), people });
  }
  const named = (Array.isArray(ev.guests) ? ev.guests : []).filter((g) => g && String(g.name || '').trim());
  if (named.length) out.push({ id: 'guests', text: 'The guest list, with last time’s replies cleared' });
  return out;
}

/** "Last time 8 came, food was $374.30. Your plan comes with you." — a figure leaves its clause out when unknown. */
export function roundTwoLine(facts, money) {
  const f = facts || {};
  const bits = [];
  if (f.headcount != null) bits.push(`${f.headcount} came`);
  if (f.foodSpent != null) bits.push(`food was ${money(f.foodSpent)}`);
  const last = bits.length ? 'Last time ' + bits.join(', ') + '. ' : '';
  return last + 'Your plan comes with you.';
}

/** The title: "Winter Cookout, round 2." */
export function roundTwoTitle(copy) {
  const n = String((copy && copy.name) || '').trim();
  return (n || 'Your event') + ', round 2.';
}

/** The welcome shows once, on a copy made by Run it again. */
export const roundTwoOf = (ev) => (ev && isObj(ev.roundTwo) ? ev.roundTwo : null);
export const roundTwoWelcomeOpen = (ev) => { const r = roundTwoOf(ev); return !!r && !r.welcomed; };
/** The note shows at the top of Your plan until the host puts it away. */
export const roundTwoNoteOpen = (ev) => { const r = roundTwoOf(ev); return !!r && !!r.lesson && !r.lessonSeen; };
