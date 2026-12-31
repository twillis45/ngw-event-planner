// ─── cohostRoles — what a co-host may change (concept C14, owner 12/8/2026) ───
//
// A host decides, per co-host, four things: marking money as paid, messaging
// guests, changing the run of show, and handing parts to other people. The
// DATABASE enforces the three that live in the plan (migration 041: a trigger
// compares these same three prints before an update lands), and the server
// enforces messaging (routers/communication). This module is the client's copy
// of the same rules, so a co-host is told BEFORE an edit instead of having it
// refused on save — the prints here and in 041 must stay identical.
//
// Defaults for a NEW co-host are the concept's: money and hand-offs stay with
// the host, messaging and the run of show are shared. Co-hosts who existed
// before 041 keep what they could already do (everything in the plan; no
// messaging), so nobody loses access by a deploy.

import { THE_SCHEDULE } from './scheduleWords';
export const COHOST_ROLES = [
  { key: 'money', label: 'Mark money as paid', sub: 'Budget, payments and deposits. You see every payment they record.', column: 'can_money' },
  { key: 'message', label: 'Message guests', sub: 'Invites, nudges and updates go out in your name.', column: 'can_message' },
  { key: 'runOfShow', label: `Change ${THE_SCHEDULE}`, sub: 'The Day’s times and the trip’s days.', column: 'can_run_of_show' },
  { key: 'handOff', label: 'Hand parts to others', sub: 'Who has which part, and each step’s owner.', column: 'can_hand_off' },
];

export const NEW_COHOST_ROLES = { money: false, message: true, runOfShow: true, handOff: false };

/** { money, message, runOfShow, handOff } from a server row; missing → the new-co-host default. */
export function rolesFromRow(row) {
  const r = row || {};
  const pick = (col, key) => (typeof r[col] === 'boolean' ? r[col] : (typeof r[key] === 'boolean' ? r[key] : NEW_COHOST_ROLES[key]));
  return { money: pick('can_money', 'money'), message: pick('can_message', 'message'), runOfShow: pick('can_run_of_show', 'runOfShow'), handOff: pick('can_hand_off', 'handOff') };
}

/** "Is it the same money?" moves paid and owed, so only money rights see it.
 *  No roles (the host, or 041 not live) sees it. */
export const seesMoneyAsk = (roles) => !roles || !!roles.money;

// ── The three prints (mirrored in supabase/migrations/041_cohost_roles.sql;
// 041 does not yet guard `loggedPart`/`loggedRows`, so only the app does) ──
// Key order is fixed and arrays keep their order, so two prints are equal
// exactly when the guarded fields are.
const pickKeys = (o, keys) => keys.reduce((acc, k) => { acc[k] = (o && o[k] !== undefined) ? o[k] : null; return acc; }, {});
const VENDOR_MONEY = ['cost', 'depositAmt', 'depositPaid', 'balancePaid', 'payDueDate', 'paymentNote', 'payVia', 'loggedPart', 'loggedRows'];

export function moneyPrint(ev) {
  const e = ev || {};
  return JSON.stringify({
    totalBudget: e.totalBudget ?? null,
    budget: e.budget ?? null,
    costSplit: e.costSplit ?? null,
    foodReceipts: e.foodReceipts ?? null,
    vendors: Array.isArray(e.vendors) ? e.vendors.map((v) => ({ id: v && v.id != null ? v.id : null, ...pickKeys(v, VENDOR_MONEY) })) : null,
  });
}
export function runOfShowPrint(ev) {
  const e = ev || {};
  return JSON.stringify({ ros: e.ros ?? null, itinerary: e.itinerary ?? null });
}
export function ownersPrint(ev) {
  const e = ev || {};
  return JSON.stringify(Array.isArray(e.timeline) ? e.timeline.map((r) => ({ id: r && r.id != null ? r.id : null, owner: (r && r.owner) || '' })) : null);
}

const GUARDED = [
  { key: 'money', print: moneyPrint },
  { key: 'runOfShow', print: runOfShowPrint },
  { key: 'handOff', print: ownersPrint },
];

/**
 * cohostRefusal(prev, next, roles) → null | { key, label, line }
 * The first guarded part this edit changes that the co-host may not change.
 * Messaging is not a plan field and is not checked here.
 */
export function cohostRefusal(prev, next, roles) {
  if (!roles) return null;
  for (const g of GUARDED) {
    if (roles[g.key]) continue;
    if (g.print(prev) !== g.print(next)) {
      const role = COHOST_ROLES.find((r) => r.key === g.key);
      return { key: g.key, label: role.label, line: `The host keeps “${role.label.toLowerCase()}” for themselves on this plan. Ask them to change it, or to let co-hosts do it.` };
    }
  }
  return null;
}

/** The database's refusal ("cohost_not_allowed:money") read back to a role, or null. */
export function refusedRoleFromError(message) {
  const m = String(message || '').match(/cohost_not_allowed:(money|run_of_show|hand_off)/);
  if (!m) return null;
  return { money: 'money', run_of_show: 'runOfShow', hand_off: 'handOff' }[m[1]];
}
