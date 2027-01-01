// ─── helperResponsibility — HELPER-RESPONSIBILITY-1 ──────────────────────────
//
// A lightweight read layer over the helper assignments the host ALREADY typed —
// "Auntie's potato salad" (foodAdd.owner), a task owner, a run-of-show owner,
// a supply someone's bringing (capacityHelpers). Core truth: ASSIGNED IS NOT
// HANDLED. Chosen is not bought. If Aunt Lisa is bringing dessert, the host's
// next action is "Confirm with Aunt Lisa", not "Buy dessert" — and dessert is
// not "covered" until it's confirmed, and not DONE until it's marked brought.
//
// States per responsibility:
//   assigned  · a name is on it, nothing else is known
//   confirmed · the host recorded a confirm (event.helperConfirmed[itemId])
//   handled   · the thing actually happened (marked brought / task done)
//
// SINGLE SOURCE OF TRUTH (guestId linkage): a typed helper name is resolved
// against event.guests using the SAME name-match rules RSVP merge already
// uses (matchGuestIndexByName, lib/guestMerge.js) — exact, then last+first,
// then first-only (≥4 chars). When it matches, the responsibility carries the
// real guest.id and displays the guest record's CURRENT name (never a second,
// independently-drifting copy) — so "Uncle Ray" typed as both a food owner
// and a capacity helper resolves to the one guest and both roles surface
// together on his guest-list row. When no guest matches (a helper who isn't
// on the list — a neighbor, a non-attending vendor's staff), it falls back to
// the original name-string identity exactly as before. No invented guests.
//
// HARD RULES (test-locked):
//   · explicit data only — owner fields the host typed; no inference, no
//     invented helpers, no guessed availability
//   · vendors are NOT helpers — they have their own accountability lifecycle
//   · helper names are HOST-PRIVATE — never in vendor briefs or guest drafts
//   · language: "assigned to / bringing / confirm with / marked brought /
//     backup needed"; never "locked / external owner / dependency / resource"
//   · not collaboration software: no helper accounts, invites, notifications
//
// deriveHelperResponsibilities(event) → { helpers, responsibilities }
// helperResponsibilityForItem(event, item) → responsibility | null
// guestHelperRoles(event, guestId) → responsibility[] for one guest's row

import { playbookFoodPlan, playbookCapacity } from './playbooks';
import { namedRows } from './whoBrings';
import { matchGuestIndexByName } from './guestMerge';
import { isHostName } from './hostNameFor';
import { stepIsDone } from './taskEngine';

// The host is never her own helper — by word ("me") or by name ("Renna"):
// isHostName reads the one host-name reader (Renna audit P1-6).
const isHelperNameFor = (ev) => (v) => {
  const s = String(v || '').trim();
  return !!s && !isHostName(s, ev);
};

// Resolves a typed helper name to a real guest, if one matches. Returns
// { guestId, name } using the GUEST RECORD's current name when matched (so
// the display never drifts from a later guest-list edit), or { guestId:
// null, name: typedName } when no guest matches — never invents a guest.
function resolveHelper(name, guests, guestId) {
  const typed = String(name || '').trim();
  // A guest PICKED in the Who drop down is linked by id (two guests can share a name). The id wins while that guest still exists;
  // a deleted guest, or a row with no id (a typed name), falls through to the name rules below.
  if (guestId) {
    const g = (guests || []).find((x) => x && x.id != null && String(x.id) === String(guestId));
    if (g) return { guestId: g.id, name: String(g.name || typed).trim() };
    // The picked guest is gone. If 2+ guests share this name we cannot know which was meant: unlink, never guess.
    const same = (guests || []).filter((x) => x && typed && String(x.name || '').trim().toLowerCase() === typed.toLowerCase());
    if (same.length >= 2) return { guestId: null, name: typed };
  }
  // An exact full name wins over the loose first-name rule, across ALL guests: "Jordan Blake" must not land on an
  // earlier "Jordan Avery" because both start with Jordan.
  const norm = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const exact = typed ? (guests || []).findIndex((g) => g && norm(g.name) === norm(typed)) : -1;
  const ix = exact >= 0 ? exact : matchGuestIndexByName(guests || [], typed);
  if (ix >= 0) {
    const g = guests[ix];
    return { guestId: g.id, name: String(g.name || typed).trim() };
  }
  return { guestId: null, name: typed };
}

const confirmMap = (ev) => (ev && ev.helperConfirmed && typeof ev.helperConfirmed === 'object') ? ev.helperConfirmed : {};

// ── THE HELPER-ANSWER SEAM (11/15/2026) ─────────────────────────────────────
// The ONE function that decides whether a helper has answered. Today the only
// source is the host's own word, `event.helperConfirmed[itemId] === true`
// (written by the Helpers panel and the task row). When a helper link lets the
// helper answer for themselves, that answer is read HERE and nowhere else —
// every reader (the Helpers panel, the task rows, the "Who's confirmed"
// summary on the event home) goes through deriveHelperResponsibilities, which
// calls this. Returns 'handled' | 'confirmed' | 'assigned'.
// THE ROLE, NOT "HELPER" (audit 2, lane E P2-3): a friend on the vendor list
// as "Nessa Ostby (day-of helper)" under the category "Helper" read "Helper".
// A generic category gives way to the role written in the name. The server's
// helper page reads the same rule (helper_link.py helper_role). PURE.
const GENERIC_HELP = /^(help|helper|helpers|helping out|volunteer|volunteers)$/i;
export function helperRoleOf(v) {
  const cat = String((v && v.category) || '').trim();
  if (cat && !GENERIC_HELP.test(cat)) return cat;
  const m = /\(([^()]+)\)\s*$/.exec(String((v && v.name) || ''));
  const r = m ? m[1].trim() : '';
  return r ? r.charAt(0).toUpperCase() + r.slice(1) : (cat || 'Helping out');
}

export function helperStatusFor(ev, itemId, done) {
  if (done) return 'handled';
  if (confirmMap(ev)[itemId] === true) return 'confirmed';
  return 'assigned';
}
const statusFor = helperStatusFor;

function nextActionFor(status, name, itemType) {
  if (status === 'assigned') return `Confirm with ${name}`;
  if (status === 'confirmed') {
    if (itemType === 'food') return `Mark brought when ${name}’s item lands`;
    if (itemType === 'task') return `Mark it done when ${name} finishes`;
    return null; // setup cues are checked off on the day itself
  }
  return null; // handled — nothing left for the host
}

export function deriveHelperResponsibilities(event) {
  const ev = event || {};
  const isHelperName = isHelperNameFor(ev);
  const guests = Array.isArray(ev.guests) ? ev.guests : [];
  const responsibilities = [];

  // 1 · Food — dishes someone is bringing. The name is the food plan's
  // `broughtBy`, resolved from the ONE record (`event.foodOwner`, which the
  // Bringing tab, Shop and the add-a-dish form all write), so a name typed on
  // any of them reaches this panel, the guest rows and the day-before list.
  // It used to read host-added dishes' `owner` only, so a name written on
  // Bringing for the playbook's own stuffing never reached a helper.
  try {
    const plan = playbookFoodPlan(ev);
    const got = (ev.foodGot && typeof ev.foodGot === 'object') ? ev.foodGot : {};
    for (const i of (plan && Array.isArray(plan.list) ? plan.list : [])) {
      if (!i || i.skipped || !isHelperName(i.broughtBy)) continue;
      const status = statusFor(ev, i.id, got[i.id] === true);
      const who = resolveHelper(i.broughtBy, guests);
      responsibilities.push({
        helperName: who.name, guestId: who.guestId,
        itemType: 'food', itemId: i.id, label: i.short || i.item,
        status,
        hostBackupNeeded: status === 'assigned',
        hostNextAction: nextActionFor(status, who.name, 'food'),
        // The assignment itself: the dish's row on the Bringing tab.
        route: { tab: 'Planning', focusField: `bringing-${i.id}` },
        anchor: `foodrow-${i.id}`,
        source: 'foodOwner',
      });
    }
  } catch (e) { /* no plan — honest zero */ }

  // 2 · Tasks — timeline steps with a non-host owner name.
  for (const t of (Array.isArray(ev.timeline) ? ev.timeline : [])) {
    // RETIRED rows carry no responsibility. The checklist reconcile (2026-08-21)
    // marks a row retired when the decision that authored it changes — pick
    // "steam them myself" and the crab-house pickup rows stop being work. This
    // reader did not know about that flag, so the helper who had been asked to
    // collect the crabs stayed in the Helpers panel and rode into the next
    // "Message all helpers" draft. That is the worst kind of stale state: it
    // leaves the app and reaches a real person, asking them for something the
    // host has already decided against.
    //
    // Found by the ownership review board, not by a test — a consumer that a
    // new flag silently invalidated. Anything else reading `timeline` owes the
    // same check.
    if (!t || !t.task || t.retired || !isHelperName(t.owner)) continue;
    const status = statusFor(ev, t.id, stepIsDone(ev, t));
    const who = resolveHelper(t.owner, guests, t.guestId);
    responsibilities.push({
      helperName: who.name, guestId: who.guestId,
      itemType: 'task', itemId: t.id, label: t.task,
      status,
      hostBackupNeeded: status === 'assigned',
      hostNextAction: nextActionFor(status, who.name, 'task'),
      route: { tab: 'Planning Tasks', taskId: t.id },
      anchor: null,
      source: 'timeline.owner',
    });
  }

  // 3 · Setup — run-of-show cues owned by a named person (not the host, not a
  // vendor row: vendors have their own confirm lifecycle). r.confirmed is the
  // ROS's own explicit flag.
  for (const r of (Array.isArray(ev.ros) ? ev.ros : [])) {
    if (!r || !r.segment || r.type === 'vendor' || !isHelperName(r.owner)) continue;
    const status = r.confirmed === true ? 'confirmed' : statusFor(ev, r.id, false);
    const who = resolveHelper(r.owner, guests);
    responsibilities.push({
      helperName: who.name, guestId: who.guestId,
      itemType: 'setup', itemId: r.id, label: r.segment,
      status,
      hostBackupNeeded: status === 'assigned',
      hostNextAction: nextActionFor(status, who.name, 'setup'),
      route: { tab: 'Event Day Schedule', focusField: 'ros-now' },
      anchor: 'ros-now',
      source: 'ros.owner',
      // The cue's own hour, as the run of show wrote it; the only job that has one (a dish or a supply has no time, only "brought to the party").
      when: String(r.time || '').trim() || null,
    });
  }

  // 4 · Supplies — capacity/rental lines someone's bringing instead of buying
  // (event.capacityHelpers[key], the "helper brings?" field). Owned/covered
  // lines (capacityOwned) read as handled — the supply already showed up.
  try {
    const cap = playbookCapacity(ev);
    const named = new Map(namedRows(ev, null, cap).map((r) => [r.id, r.by]));
    const owned = (ev.capacityOwned && typeof ev.capacityOwned === 'object') ? ev.capacityOwned : {};
    for (const it of (cap && Array.isArray(cap.items) ? cap.items : [])) {
      if (!it || it.skipped || !isHelperName(named.get(it.key))) continue;
      const status = statusFor(ev, it.key, owned[it.key] === true);
      const who = resolveHelper(named.get(it.key), guests);
      responsibilities.push({
        helperName: who.name, guestId: who.guestId,
        itemType: 'supply', itemId: it.key, label: it.short || it.item,
        status,
        hostBackupNeeded: status === 'assigned',
        hostNextAction: nextActionFor(status, who.name, 'supply'),
        route: { tab: 'Planning', focusField: 'space-item-' + it.key },
        anchor: null,
        source: 'capacityHelpers',
      });
    }
  } catch (e) { /* no capacity playbook for this event type — honest zero */ }

  // 5 · Vendor-list entries marked isInformal — a friend or family member
  // added as a "vendor" (the most natural place a host thinks to add day-of
  // help) instead of on a task. isInformal already exempts them from the
  // paid-vendor accountability lifecycle (vendorAccountability/derive.js,
  // vendorCoiRequirement) — a REAL vendor still isn't a helper (its own
  // lifecycle applies), but an informal one has no lifecycle left to have,
  // so it belongs in the same aggregation as any other helper assignment.
  // No natural "handled" signal exists for a vendor row (nothing to mark
  // bought/done), so this ladder stops at assigned/confirmed, same as setup.
  for (const v of (Array.isArray(ev.vendors) ? ev.vendors : [])) {
    if (!v || !v.isInformal || !isHelperName(v.name)) continue;
    const status = statusFor(ev, v.id, false);
    const who = resolveHelper(v.name, guests);
    responsibilities.push({
      helperName: who.name, guestId: who.guestId,
      itemType: 'vendor', itemId: v.id, label: helperRoleOf(v),
      status,
      hostBackupNeeded: status === 'assigned',
      hostNextAction: nextActionFor(status, who.name, 'vendor'),
      route: { tab: 'Vendors', vendorId: v.id },
      anchor: null,
      source: 'vendors.isInformal',
    });
  }

  // Helpers — deduped by REAL guest id when the name resolved to one (so
  // Uncle Ray's pitmaster task and his protein pickup surface as ONE person,
  // not two); falls back to the name string (case-insensitive) when nobody on
  // the guest list matches. `roles` = the item types they hold.
  const byKey = new Map();
  for (const r of responsibilities) {
    const key = r.guestId ? `g:${r.guestId}` : `n:${r.helperName.toLowerCase()}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        id: r.guestId || `helper-${r.helperName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        guestId: r.guestId || null,
        name: r.helperName, roles: new Set(), source: r.source,
      });
    }
    byKey.get(key).roles.add(r.itemType);
  }
  const helpers = [...byKey.values()].map(h => ({ id: h.id, guestId: h.guestId, name: h.name, role: [...h.roles].join(' · '), source: h.source }));
  const helperIdOf = (r) => r.guestId || `helper-${r.helperName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return {
    helpers,
    responsibilities: responsibilities.map(r => ({ ...r, helperId: helperIdOf(r) })),
  };
}

// The guest-list row's read: every responsibility resolved to THIS guest's
// id — "Helping with: paper goods, run the grill" — sourced from the exact
// same aggregation the Helpers panel uses, never a second copy of the data.
export function guestHelperRoles(event, guestId) {
  if (!guestId) return [];
  return guestHelperRolesMap(event).get(guestId) || [];
}

// The same read for every guest at once: Map guestId → their responsibilities, derived ONCE. A list of 80 tokens asks
// "is this guest helping?" 80 times; guestHelperRoles above answers from this, so the two can never disagree.
export function guestHelperRolesMap(event) {
  const { responsibilities } = deriveHelperResponsibilities(event);
  const by = new Map();
  for (const r of responsibilities) {
    if (!r.guestId) continue;
    if (!by.has(r.guestId)) by.set(r.guestId, []);
    by.get(r.guestId).push(r);
  }
  return by;
}

// HELPER-ONLY PEOPLE (owner 12/19/2026): someone who has a job on the plan but is not on the guest list (a neighbor, a friend typed on a task).
// The Guests list shows them under "Helping, not on the list"; they are NOT guests, so nothing that counts guests may read this. The one read:
// the helpers deriveHelperResponsibilities already found whose name matched no guest (guestId null), grouped by person (same name, any case = one
// person; the reader's own helperId). Read-only: it never touches event.guests. [{ key, name, roles: responsibility[] }]
export function helperOnlyPeople(event) {
  let by;
  try {
    by = new Map();
    for (const r of deriveHelperResponsibilities(event).responsibilities) {
      if (r.guestId) continue;
      if (!by.has(r.helperId)) by.set(r.helperId, { key: r.helperId, name: r.helperName, roles: [] });
      by.get(r.helperId).roles.push(r);
    }
  } catch (e) { return []; }
  return [...by.values()];
}

// The per-item read the food rows / recovery plan use. `item` may be a plan
// list item ({id, owner, added}) or a bare id string.
export function helperResponsibilityForItem(event, item) {
  const id = typeof item === 'string' ? item : (item && item.id);
  if (!id) return null;
  const { responsibilities } = deriveHelperResponsibilities(event);
  return responsibilities.find(r => r.itemId === id) || null;
}

// Copy helpers — ONE place authors the status language so banned vocabulary
// ("locked", "external owner", "dependency", "resource") can't leak in.
export function helperStatusLine(resp) {
  if (!resp) return null;
  if (resp.status === 'handled') return `${resp.helperName} brought it`;
  if (resp.status === 'confirmed') return WORD.confirmed; // confirmed only — never for bare assignment (owner 12/25/2026: the line is the one word)
  return `Assigned to ${resp.helperName}, but not confirmed`;
}

// ── PEOPLE, NOT JOBS (owner 12/16/2026: "all the helpers can be same for a different item") ────────────────────
// One person can carry several jobs: seven dishes by one cook is ONE helper with seven items. This is the ONE place
// the jobs are grouped by person, for the Space page's strip, its list, its count, its headline and its confirm key.
// The person is the responsibility's helperId: the guest id when the typed name matched a guest, else the typed name
// trimmed and lower-cased. Two people who share a name and are not on the guest list are therefore ONE person here.
const WORD = { handled: 'Brought it', confirmed: 'Confirmed', assigned: 'Not confirmed' };
/** The one word for a helper job's status. */
export const helperWord = (status) => WORD[status] || WORD.assigned;
const isOk = (st) => st === 'handled' || st === 'confirmed';
/** The jobs grouped by person: [{ id, name, items: [job], status, open: [job] }], status 'mixed' when the jobs differ. */
export function helperPeople(jobs) {
  const by = new Map();
  for (const j of (jobs || []).filter(Boolean)) {
    const id = j.helperId || String(j.helperName || '').trim().toLowerCase();
    // guestId rides on the person (the jobs' own link to the guest list; null for a helper who is not a guest), so a screen never re-derives "is a guest".
    if (!by.has(id)) by.set(id, { id, name: j.helperName, guestId: j.guestId || null, items: [] });
    by.get(id).items.push(j);
  }
  return [...by.values()].map((p) => {
    const sts = new Set(p.items.map((i) => i.status));
    return { ...p, status: sts.size === 1 ? p.items[0].status : 'mixed', open: p.items.filter((i) => !isOk(i.status)) };
  });
}

const n = (k, one, many) => k + ' ' + (k === 1 ? one : many);
/** The noun for k helpers: "helper" or "helpers". The one plural of the word "helper" (the places that say a count of helpers read it: helperCountWord, the day-before row, Space's headline, the confirm key). */
export const helperNoun = (k) => (k === 1 ? 'helper' : 'helpers');
/** How many helpers, in words: "3 helpers". Counts people, never jobs (owner 12/16/2026; the board 12/23/2026). */
export const helperCountWord = (people) => (people || []).length + ' ' + helperNoun((people || []).length);
/** A list said short: the first `shown` by name, the rest as a count. "Chairs", "Chairs and 1 more", "Plates, forks and 2 more"; at or under `shown` names, all of them ("Plates and forks"). */
export const andMore = (names, shown) => {
  const l = (names || []).map((x) => String(x == null ? '' : x));
  return l.length > shown ? l.slice(0, shown).join(', ') + ' and ' + (l.length - shown) + ' more' : l.length === 2 ? l[0] + ' and ' + l[1] : l.join(', ');
};
/** How many items, in words: "3 items". The one plural of "item" for a helper's jobs (the confirm key and the Space count read it). */
export const helperItemCount = (k) => n(k, 'item', 'items');
/** How many, in words, with both units: "1 helper, 7 items". */
export const helperCountWords = (people) => {
  const items = (people || []).reduce((t, p) => t + p.items.length, 0);
  return helperCountWord(people) + ', ' + helperItemCount(items);
};
/** The people with at least one job still to confirm, the jobs grouped by person (helperPeople). Every "N not confirmed" counts these. */
export const helpersToConfirm = (jobs) => helperPeople(jobs).filter((p) => p.open.length);
/** The confirm key's words and what it confirms: one person by name (with their item count when more than one), several by count. */
export function confirmHelpersKey(people) {
  const open = (people || []).filter((p) => p.open.length);
  if (!open.length) return null;
  const ids = open.flatMap((p) => p.open.map((j) => j.itemId));
  if (open.length > 1) return { label: 'Confirm ' + helperCountWord(open), ids };
  const p = open[0];
  return { label: 'Confirm ' + p.name + (p.open.length > 1 ? '\u2019s ' + helperItemCount(p.open.length) : ''), ids, name: p.name };
}

/** One person's confirm ask: "Confirm Nessa is still bringing the pie" with one job open, else the confirm key's own words ("Confirm Nessa’s 3 items"). */
export const helperAskLine = (p) => (p.open.length === 1 ? 'Confirm ' + p.name + ' is still bringing ' + p.open[0].label : confirmHelpersKey([p]).label);

/**
 * WHERE THE STATUS WORD GOES (owner 12/16/2026: seven rows ending in the same "Not confirmed"): when several people stand
 * the same, it is said ONCE for the list; otherwise each person says theirs (a person with mixed items names each item's).
 * { list: word | null, row(person): word | null }
 */
export function helperRowWords(people) {
  const ps = people || [];
  const same = ps.length > 1 && ps.every((p) => p.status !== 'mixed' && p.status === ps[0].status);
  return { list: same ? helperWord(ps[0].status) : null, row: (p) => (same || p.status === 'mixed' ? null : helperWord(p.status)) };
}

/** A person's items on one line; a person whose items stand differently says each one's word. */
export const helperItemsLine = (p) => p.items.map((i) => i.label + (p.status === 'mixed' ? ' · ' + helperWord(i.status) : '')).join(', ');

// ── ONE WORD PER PERSON, ONE PRECEDENCE RULE (Helpers screen, owner 12/19/2026) ─────────────────────────────────────────────
// The Helpers list says one word for each person. Where that word comes from is decided HERE and nowhere else (never in a screen):
//   1. every job handled (brought, done)        → Brought it   (the thing happened; nothing she says changes it)
//   2. her own answer through her link: declined → Can't do it  (back on the host to cover; open work)
//   3. her own answer through her link: confirmed → Said yes    (her answer outranks the host's tap, as a vendor's does: whoIsConfirmed)
//   4. every job confirmed by the host's word    → Confirmed    (the host recorded it; she was not contacted by this)
//   5. some jobs confirmed, some not             → "N of M confirmed"
//   6. otherwise                                 → Not confirmed
// `answer` is the server's helper-confirmation row for this person ({ state: 'confirmed' | 'declined' }); any other state is ignored, never guessed at.
// tone: 'done' (green), 'needs' (amber, back on the host), 'open' (no light).
export function helperStanding(person, answer) {
  const items = (person && person.items) || [];
  const total = items.length;
  const state = answer && (answer.state === 'confirmed' || answer.state === 'declined') ? answer.state : null;
  if (total && items.every((i) => i.status === 'handled')) return { id: 'brought', word: 'Brought it', tone: 'done', ok: true };
  if (state === 'declined') return { id: 'cant', word: 'Can\u2019t do it', tone: 'needs', ok: false };
  if (state === 'confirmed') return { id: 'said-yes', word: 'Said yes', tone: 'done', ok: true };
  const okN = items.filter((i) => isOk(i.status)).length;
  if (total && okN === total) return { id: 'confirmed', word: 'Confirmed', tone: 'done', ok: true };
  if (okN > 0) return { id: 'partial', word: okN + ' of ' + total + ' confirmed', tone: 'open', ok: false };
  return { id: 'not-confirmed', word: 'Not confirmed', tone: 'open', ok: false };
}
/** The people with their standing: helperPeople's rows, each with `standing`. `answers` is the shell's map of a helper id → their answer row. */
export function helperStandings(people, answers) {
  const by = (answers && typeof answers === 'object') ? answers : {};
  return (people || []).map((p) => ({ ...p, standing: helperStanding(p, by[String(p.id)] || null) }));
}

// ── A JOB, IN WORDS (Helpers screen): where it lives, and when only if that is stored ───────────────────────────────────────────
// Quoted keys: these name the records for a label, nothing here saves to them (lib/whoBrings is the one writer).
const WHERE = { 'foodOwner': 'Food plan', 'timeline.owner': 'On your checklist', 'ros.owner': 'The day\u2019s schedule', 'capacityHelpers': 'What to bring', 'vendors.isInformal': 'Hiring' };
/** "Food plan · Brought to the party", "The day's schedule · 3:00 PM". A time appears only on a job that stores one (a run-of-show cue); a dish or supply has none, so it says brought. */
export function helperJobLine(job) {
  const j = job || {};
  const bits = [WHERE[j.source] || null];
  if (j.itemType === 'food' || j.itemType === 'supply') bits.push('Brought to the party');
  else if (j.when) bits.push(j.when);
  return bits.filter(Boolean).join(' \u00b7 ');
}
/**
 * Whether this person has a job page to send. The server's helper page cannot see a supply (the playbook's label is client-only), so a person whose only jobs
 * are supplies has no page: "Send their job" would make a link to nothing, and the screen must not offer it.
 */
export const helperHasJobPage = (person) => !!person && (person.items || []).some((i) => i.itemType !== 'supply');

/**
 * WHERE THE STANDING WORD GOES (owner 12/16/2026: seven rows ending in the same "Not confirmed"): when several people stand the same, it is said ONCE for the list;
 * otherwise each person says theirs. A person whose jobs differ ("1 of 3 confirmed") always says their own. `people` come from helperStandings.
 * { list: word | null, row(person): word | null }
 */
export function helperStandingWords(people) {
  const ps = people || [];
  const same = ps.length > 1 && ps.every((p) => p.standing.id === ps[0].standing.id && p.standing.id !== 'partial');
  return { list: same ? ps[0].standing.word : null, row: (p) => (same ? null : p.standing.word) };
}

// ── A NEW PERSON ALWAYS STARTS AT NOT CONFIRMED (WHO-GOT-IT.md §3, owner approved 12/28/2026) ─────────────────────────────────
// The host's yes (event.helperConfirmed[itemId]) is about one person. Every screen that changes who has a job writes one of these keys, and all of
// them go through the shell's one write path, which calls this: where the job's person changed or left, the old yes goes with them.
const NAMING_KEYS = ['foodOwner', 'foodAdd', 'capacityHelpers', 'timeline', 'ros', 'vendors'];
/** The job ids whose yes is now about someone else (or nobody). Read-only: the shell's one confirm writer removes them. */
export function staleConfirmations(event, patch) {
  if (!patch || 'helperConfirmed' in patch || !NAMING_KEYS.some((k) => k in patch)) return [];
  const yes = confirmMap(event);
  if (!Object.keys(yes).length) return [];
  const who = (ev) => new Map(deriveHelperResponsibilities(ev).responsibilities.map((r) => [String(r.itemId), r]));
  const before = who(event); const after = who({ ...event, ...patch });
  const same = (a, b) => !!a && !!b && (a.helperId === b.helperId || a.helperName.toLowerCase() === b.helperName.toLowerCase());
  return Object.keys(yes).filter((id) => before.has(id) && !same(before.get(id), after.get(id)));
}
