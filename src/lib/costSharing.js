// ─── costSharing — DESTINATION-3: how the event's money is contributed ────────
//
// The budget module has always carried ONE implicit funding model: per-guest /
// self-pay (the host budgets, guests cover their own travel). Real multi-family
// celebrations — family reunions, destination milestone birthdays — often run
// on a second, equally legitimate model instead: an ONGOING POOL with
// sliding-scale contributions, in the tradition of susu / sou-sou rotating
// savings and standing family-reunion dues committees. Different tiers carry
// different amounts by capacity ("Working adults $50, Students $20, Elders
// covered"), and the pool exists for a stated reason ("so Grandma can come").
//
// This module makes that second model FIRST-CLASS at the engine level: a data
// shape on the event and one pure reader that summarizes it honestly. Same
// doctrine as crabPlan / travelPlan / vendorPlan — thin domain helper over
// host-entered state; no UI, no storage, no fetching, and NOTHING here is ever
// invented by the app:
//   - amounts appear in the summary only when the host typed them; empty or
//     unpriced tiers produce NO numbers anywhere (no defaults, no averages),
//   - we NEVER total the pool — that would require knowing how many people sit
//     in each tier, which the host hasn't told us,
//   - absent event.costSharing reads as self-pay: today's implicit assumption
//     made explicit, so existing events are byte-identical in meaning.
//
// DATA MODEL (all host-entered, at the event level):
//   event.costSharing = {
//     mode:    'self-pay' | 'pooled-dues',
//     reason:  string,   // why the pool exists, in the host's words
//     cadence: string,   // the host's own rhythm, e.g. 'monthly' or 'per paycheck'
//     tiers:   [{ label, amount, note }],
//       // label  — who this tier is for ("Working adults", "Students")
//       // amount — contribution per cadence; optional (unpriced tier is honest)
//       // note   — the tier's own why ("fixed income", "covered by the pool")
//   }
//
// INTEGRATION NOTE: this reader is deliberately NOT folded into hostSpending()
// — that function derives SPENDING (budget rows + food plan) and dues are
// FUNDING; and with per-tier headcounts unknown, no pool total exists to add.
// Surfaces render costSharingSummary() beside the budget, not inside it.

const str = (v) => (v == null ? null : String(v).trim() || null);

export const COST_SHARING_MODES = ['self-pay', 'pooled-dues'];

export const COST_SHARING_MODE_LABEL = {
  'self-pay': 'Everyone covers their own',
  'pooled-dues': 'Ongoing pool',
};

// Accepts the canonical keys plus obvious spelling variants ('pooled_dues',
// 'Pooled Dues'). Anything unrecognized resolves to self-pay — the safe,
// no-claims default — never to the pooled mode.
export function normalizeCostSharingMode(mode) {
  const m = String(mode || '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  return COST_SHARING_MODES.includes(m) ? m : 'self-pay';
}

const fmtMoney = (n) => `$${Math.round(n).toLocaleString()}`;

/**
 * costSharingSummary(event) → {
 *   mode:            'self-pay' | 'pooled-dues',
 *   pooled:          boolean,
 *   reason:          string|null,     // host's words, passed through
 *   cadence:         string|null,     // host's words, passed through
 *   tiers:           [{ label, amount|null, note|null }],  // labeled tiers only
 *   tierCount:       number,
 *   pricedTierCount: number,          // tiers where the host entered an amount
 *   lowestDue:       number|null,     // min of ENTERED amounts (null when none)
 *   highestDue:      number|null,     // max of ENTERED amounts (null when none)
 *   headline:        string,          // honest one-liner; $ only from real entries
 * }
 *
 * Pure and total: any event (or junk input) returns a valid summary. Tiers
 * without a label are dropped (a tier the host can't name isn't a tier yet);
 * amounts must be finite and > 0 to count as entered.
 */
export function costSharingSummary(event) {
  const cs = (event && event.costSharing && typeof event.costSharing === 'object')
    ? event.costSharing : {};
  const mode = normalizeCostSharingMode(cs.mode);
  const pooled = mode === 'pooled-dues';

  const reason = pooled ? str(cs.reason) : null;
  const cadence = pooled ? str(cs.cadence) : null;

  const tiers = pooled
    ? (Array.isArray(cs.tiers) ? cs.tiers : [])
        .filter(Boolean)
        .map((t) => {
          const amt = Number(t.amount);
          return {
            label: str(t.label),
            amount: Number.isFinite(amt) && amt > 0 ? amt : null,
            note: str(t.note),
          };
        })
        .filter((t) => t.label)
    : [];

  const amounts = tiers.map((t) => t.amount).filter((a) => a != null);
  const lowestDue = amounts.length ? Math.min(...amounts) : null;
  const highestDue = amounts.length ? Math.max(...amounts) : null;

  // "One of each group" per-cadence figure — the sum of every tier's entered
  // amount, i.e. exactly ONE contributor from each named tier. This assumes NO
  // headcount (unlike a pool total, which we refuse to compute — see header), so
  // it's honest: "if one person from each group chips in, that's $X per cadence."
  // null until EVERY labeled tier is priced; a missing amount would make the sum
  // silently understate, so it doesn't appear while the setup is incomplete.
  const oneOfEachTotal = (tiers.length > 0 && amounts.length === tiers.length)
    ? amounts.reduce((s, a) => s + a, 0)
    : null;

  // Headline — assembled ONLY from what the host entered. No amounts entered →
  // no dollars in the copy; the missing setup is the load-bearing information.
  let headline;
  if (!pooled) {
    headline = 'Everyone covers their own costs.';
  } else if (tiers.length === 0) {
    headline = 'Ongoing pool — contribution tiers not set yet.';
  } else if (amounts.length === 0) {
    headline = `Ongoing pool — ${tiers.length} contribution tier${tiers.length === 1 ? '' : 's'}, amounts not set yet.`;
  } else {
    const range = lowestDue === highestDue
      ? fmtMoney(lowestDue)
      : `${fmtMoney(lowestDue)}–${fmtMoney(highestDue)}`;
    headline = `Ongoing pool — ${tiers.length} contribution tier${tiers.length === 1 ? '' : 's'}, ${range}${cadence ? ` ${cadence}` : ''}.`;
  }
  if (pooled && reason) headline += ` Why: ${reason}`;

  return {
    mode,
    pooled,
    reason,
    cadence,
    tiers,
    tierCount: tiers.length,
    pricedTierCount: amounts.length,
    lowestDue,
    highestDue,
    oneOfEachTotal,
    headline,
  };
}

// ─── SHARING THE COST (4.15, owner-approved wording 1/1/2027) ────────────────
// The one source of the share words: the invite, the invite message, the late
// change, the guest list, "Who pays for what" and the checklist step read these.
// Every figure is the host's own; nothing is added up and nothing is spending.
const aPerson = (n) => `$${n.toLocaleString('en-US', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;

export const SHARE_STEP_ID = 'share-collect';
export const SHARE_WORDS = Object.freeze({
  step: 'Collect everyone’s share',
  notSpending: 'It isn’t counted in your spending.',
  typeAmount: 'Type an amount to put it on your invite.',
  ask: 'Show every group’s amount on the invite?',
  askWhy: 'Guests will see what other groups pay.',
  show: 'Show them',
  keepOff: 'Keep them off',
});

/** null unless a trip's pool has an amount. { groups: [{ label, amount }] priced only, one: '$50' when one
 *  amount covers everyone, else null, often: her cadence or '', reason, showGroups: true | false | null }.
 *  A guest's invite (rosterUnknown) is already cut to what it may show (backend rsvp.py _cost_sharing): one
 *  amount arrives alone, with no group name. The cases both copies are held to: backend/tests/fixtures/share_guest_cases.json. */
export function costShare(event) {
  const ev = event || {};
  if (!ev.isDestination && !ev.rosterUnknown) return null;
  const s = costSharingSummary(ev);
  if (!s.pooled) return null;
  const raw = ev.costSharing;
  const groups = s.tiers.filter((t) => t.amount != null).map((t) => ({ label: t.label, amount: aPerson(t.amount) }));
  const showGroups = typeof raw.showGroups === 'boolean' ? raw.showGroups : null;
  const sentOne = ev.rosterUnknown && Number(raw.amount) > 0 ? aPerson(Number(raw.amount)) : null;
  // `several` without amounts: a guest's invite she kept the amounts off.
  if (!sentOne && !groups.length && !(raw.several && showGroups === false)) return null;
  const one = sentOne || (!raw.several && groups.length === s.tiers.length && groups.every((g) => g.amount === groups[0].amount) ? groups[0].amount : null);
  return { groups, one, often: (s.cadence || '').replace(/[\s.,;:]+$/, ''), reason: s.reason, showGroups };
}

const perPerson = (amount, often) => `${amount} a person${often ? `, ${often}` : ''}`;

/** What guests read, line by line; [] when nothing is to be said (several groups and she has not answered). */
export function shareGuestLines(event, hostName) {
  const c = costShare(event);
  if (!c) return [];
  let lines;
  if (c.one) lines = [`We’re sharing the cost: ${perPerson(c.one, c.often)}.`];
  else if (c.showGroups === true) lines = [`We’re sharing the cost${c.often ? `, ${c.often}` : ''}:`, ...c.groups.map((g) => `${g.label}: ${perPerson(g.amount)}`)];
  else if (c.showGroups === false) lines = [`We’re sharing the cost.${hostName ? ` ${hostName} will tell you your share.` : ''}`];
  else return [];
  return c.reason ? [...lines, c.reason] : lines;
}

/** Top of the guest list (hers alone, so every priced group). */
export function shareListLine(event) {
  const c = costShare(event);
  if (!c || !c.groups.length) return null;
  if (c.one) return `Everyone’s share: ${perPerson(c.one, c.often)}`;
  return `Shares: ${c.groups.map((g) => `${g.label} ${g.amount}`).join(', ')}${c.often ? `, ${c.often}` : ''}`;
}

/** "Who pays for what", under the groups, when one amount covers everyone. */
export function shareSaysLine(event) {
  const c = costShare(event);
  return c && c.one ? `Your invite says this: ${perPerson(c.one, c.often)}.` : null;
}

/** The line under the checklist step; null for every other step. */
export function shareStepNote(event, step) {
  if (!step || !String(step.id || '').endsWith(`-${SHARE_STEP_ID}`)) return null;
  const c = costShare(event);
  if (!c || !c.groups.length) return null;
  return c.one ? `${perPerson(c.one, c.often)}. ${SHARE_WORDS.notSpending}` : SHARE_WORDS.notSpending;
}

/** The share as the invite prints it to guests, for the late-change reader: '' while it prints nothing, undefined
 *  with no pool. Her reason is left out: the flag is for amounts (WORDING-batch1b, "she changes an amount"). */
export function shareFigures(event) {
  if (!costSharingSummary(event).pooled) return undefined;
  return shareGuestLines({ ...event, costSharing: { ...event.costSharing, reason: '' } }, '').join('\n');
}
