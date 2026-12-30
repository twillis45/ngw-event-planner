// ─── budgetRecovery — safe host-purchase over-budget recovery (BUDGET-RECOVERY-1) ──
//
// When a host is over budget, "over budget" alone is a dead end. This derives
// the SAFEST places to adjust — using only source-backed, host-editable data —
// per BUDGET_RECOVERY_AUDIT_1's Outcome B scope:
//   safe_cut   · unbought, unlocked, host-controlled lines (supplies/capacity,
//                guest-count right-sizing) — real $ ranges from the same
//                playbook math the checklists render.
//   tradeoff   · unbought food/spread lines — cutting these changes the guest
//                experience, so the copy says what it costs the party.
//   ask        · vendors with a quote but NOTHING committed (unsigned, unpaid,
//                not confirmed) — savings never promised, amounts only quoted.
//   do_not_cut · paid money, signed contracts, rain/safety backup, honoree
//                moments — surfaced as protected, never as suggestions.
// HARD RULES (test-locked): no invented savings; no refund/cancel/negotiate
// language; estimates never called spent or owed; every $ traces to a source
// field; suggestions re-derive from source data (no stored recovery state, no
// fake "recovered"); host-only surface — never guest/vendor/public copy.
//
// This is a THIN COMPOSITION over hostSpending + playbookFoodPlan +
// playbookCapacity + guestCountResolved — not a new engine.

import { bookingsOutText } from './moneyFigures';
import { hostSpending } from './hostSpending';
import { vendorIsCommitted, vendorBalance, vendorPaid } from './vendorMoney';
import { playbookFoodPlan, playbookCapacity, guestCountResolved } from './playbooks';
import { buildCrabPlan, UNIT_LABEL, SIZE_LABEL } from './crabPlan';
import { guestCountIsConfirmed, guestCountFor } from './guestCountFor';
import { confirmedRsvpCovers } from './confirmedCovers';
import { countsOnList } from './shoppingPriceRule';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const mid = (lo, hi) => {
  const l = num(lo); const h = num(hi);
  if (l <= 0 && h <= 0) return 0;
  return Math.round((l + (h > 0 ? h : l)) / 2);
};
const money = (n) => `$${Math.round(n).toLocaleString()}`;

// Committed = the ONE canonical money reader (vendorIsCommitted — the SAME predicate
// hostSpending's committed-DOLLAR math counts through vendorMoney), WIDENED by any paid /
// signed flag so a vendor whose money is already out can never land in the "cut this"
// bucket ("we never assume paid money comes back"). The old private regex omitted the
// 'Paid' and 'Deposit Paid' statuses isVendorBooked counts, so a vendor inside the
// over-budget dollar figure could still be suggested for cutting — the two disagreed
// about the same vendor (audit 2026-07-22, kills the drift workstreams.js warns of).
const COMMITTED_VENDOR = (v) => vendorIsCommitted(v)
  || v.contractSigned === true || v.contract_signed === true
  || v.depositPaid === true || v.balancePaid === true;

// ── SKIP IT WITH UNDO (owner 12/29) ──
// `skipId` marks a way that IS a shopping-list line: picking it is the list's own
// skip (foodSkip). Only a line that counts on the list and that the list offers to
// skip (a line she added is removed there, not skipped). Every other way has none
// and opens its own place.
const skipOf = (i) => (countsOnList(i) && !i.added ? { skipId: i.id } : {});

// The ways a surface shows: a pick that is still skipped keeps its place (the plan
// no longer offers it), the plan's own fill what is left of `limit`. With no budget
// there is nothing to get back under, so none.
// Once skipped, a way says what happened to the line, not what would (owner's wording 12/29).
const faceOf = (foodSkip) => (c) => (c.skipId && (foodSkip || {})[c.skipId]
  ? { ...c, label: String(c.label).replace(/^Skip /, 'Skipped '), why: 'Off your list and out of the total. Tap to bring it back.' } : c);
export function withPickedWays(fresh, picks, foodSkip, limit, budget) {
  if (!(Number(budget) > 0)) return [];
  const pinned = (picks || []).filter((p) => foodSkip && foodSkip[p.skipId]).sort((a, b) => a.at - b.at);
  const out = fresh.filter((c) => !pinned.some((p) => p.id === c.id)).slice(0, Math.max(0, limit - pinned.length));
  pinned.forEach((p) => out.splice(Math.min(p.at, out.length), 0, p));
  return out.map(faceOf(foodSkip));
}

export function buildBudgetRecoveryPlan(event, priceFactor) {
  const ev = event || {};
  const sp = hostSpending(ev, priceFactor);
  const total = num(sp && sp.total);
  const expected = num(sp && sp.expected);

  if (total <= 0) {
    return { status: 'needs_more_data', overBudgetAmount: 0, headline: null, summary: null,
      suggestions: [], protectedItems: [], missingData: ['A budget target — set one so overspend can be measured.'] };
  }
  if (expected <= total) {
    return { status: 'not_over_budget', overBudgetAmount: 0, headline: null, summary: null,
      suggestions: [], protectedItems: [], missingData: [] };
  }
  const over = expected - total;

  const counted = guestCountResolved(ev);
  // ── "REAL" MEANS THE HOST SAID IT (2026-10-18, Sprint 0 P0-2) ─────────────
  // This gate used to ask only whether a number EXISTED. The creation seam
  // substitutes a playbook typical when the host gave no count and records it
  // as `guestCountSource: 'playbook-typical'` — so the one host whose count
  // the app made up was the one host never told the count was missing, in the
  // module whose own rule is "say what's missing instead of inventing
  // savings." `guestCountIsConfirmed` is the same twin-of-startTimeIsConfirmed
  // gate hostSpending now uses, so the two money modules agree on the word.
  //
  // The `counted.resolved` branch is dropped for the same reason it was
  // dropped from hostSpending: it answers "are RSVPs settled?", and
  // playbooks/index.js:566 resolves an estimate-only event to true, which
  // routed around the gate entirely.
  //
  // The right-sizing suggestion at :200 is unaffected — it additionally
  // requires a live roster, and a roster is the host by construction.
  const hasRealCount = guestCountIsConfirmed(ev);

  const suggestions = [];
  const protectedItems = [];
  const missingData = [];

  // ── Guest sizing is the first domino: without a real count, quantity math is
  //    fiction — say what's missing instead of inventing savings.
  if (!hasRealCount) {
    missingData.push('A real guest count — food and supply costs are sized from it, so right-sizing needs it first.');
  }

  // ── safe_cut · unbought supplies/capacity lines (not checked, not owned, not
  //    skipped). Their $ ranges are the SAME numbers the checklist shows.
  try {
    const cap = playbookCapacity(ev);
    const checked = (ev.capacityChecked && typeof ev.capacityChecked === 'object') ? ev.capacityChecked : {};
    const owned = (ev.capacityOwned && typeof ev.capacityOwned === 'object') ? ev.capacityOwned : {};
    const locked = (ev.capacityLocked && typeof ev.capacityLocked === 'object') ? ev.capacityLocked : {};
    const items = (cap && Array.isArray(cap.groups)) ? cap.groups.flatMap(g => g.items || []) : [];
    const cuttable = items
      .filter(i => i && !i.skipped && !checked[i.key] && !owned[i.key] && !i.owned)
      .map(i => ({ ...i, saving: locked[i.key] ? num(locked[i.key]) : mid(i.costLow, i.costHigh), lockedPrice: !!locked[i.key] }))
      .filter(i => i.saving > 0)
      .sort((a, b) => b.saving - a.saving);
    cuttable.slice(0, 1).forEach(i => {
      suggestions.push({
        id: `cap-${i.key}`,
        class: i.lockedPrice ? 'ask' : 'safe_cut',
        label: i.lockedPrice ? `Rethink "${i.name || i.label || i.key}" — you priced it at ${money(i.saving)}` : `Skip or trim "${i.name || i.label || i.key}"`,
        why: i.lockedPrice
          ? 'You set an exact price on this but haven’t bought it — a deliberate call, so changing it is yours to make.'
          : 'Not bought yet and fully in your hands — skipping or reducing it changes nothing already committed.',
        estimatedSavings: i.saving,
        savingsConfidence: i.lockedPrice ? 'locked-price' : 'estimate-range',
        source: 'playbookCapacity (unbought line)',
        actionLabel: 'Open the list',
        route: { tab: 'Planning', focusField: `caprow-${i.key}` },
        risk: 'low',
      });
    });
  } catch { /* no capacity plan — nothing to suggest */ }

  // ── unbought food-plan lines. Supplies-group lines (cups, ice, foil) are
  //    host-controlled consumables → safe_cut; actual dishes are a guest-
  //    experience call → tradeoff. Cost fields mirror hostSpending's billing:
  //    item.locked when present, else the low/high midpoint.
  try {
    const plan = playbookFoodPlan(ev, priceFactor ? { priceFactor } : undefined);
    const got = (ev.foodGot && typeof ev.foodGot === 'object') ? ev.foodGot : {};
    const list = (plan && Array.isArray(plan.list)) ? plan.list : [];
    // A VENDOR'S QUOTE IS NOT A SHOPPING LINE (Wanda audit follow-up,
    // 11/22/2026). With a caterer who quoted or booked (catererPriceOf), the
    // catering line carries that vendor's figure (`quotedBy`). Trimming it is
    // a conversation with the vendor, which the vendor `ask` below already
    // offers, not a line to buy less of.
    const priced = list
      .filter(i => i && !i.skipped && !got[i.id] && !i.quotedBy)
      .map(i => ({ ...i, saving: i.locked != null ? num(i.locked) : mid(i.low, i.high) }))
      .filter(i => i.saving > 0)
      .sort((a, b) => b.saving - a.saving);
    priced.filter(i => i.group === 'Supplies').slice(0, 1).forEach(i => {
      suggestions.push({
        id: `supply-${i.id}`,
        ...skipOf(i),
        class: 'safe_cut',
        // A way that skips takes the whole line off, so it says the list's word (review 12/29).
        ...(skipOf(i).skipId
          ? { label: `Skip "${i.short || i.item || i.id}"`, why: 'Not bought yet. It comes off your list and out of the total.' }
          : { label: `Trim "${i.short || i.item || i.id}" from the supplies run`, why: 'Not bought yet and fully in your hands — a smaller run changes nothing already committed.' }),
        estimatedSavings: i.saving,
        savingsConfidence: 'estimate-range',
        source: 'playbookFoodPlan (unbought supplies line)',
        actionLabel: 'Open the list',
        route: { tab: 'Planning', focusField: `foodrow-${i.id}` },
        risk: 'low',
      });
    });
    // HELPER-RESPONSIBILITY-1: assigned is not savings. A dish someone is
    // BRINGING is not a line the host can trim — and until the helper
    // confirms, the host's own backup must not be removed either. Helper-
    // assigned dishes never enter the savings pool; an unconfirmed one gets
    // an explicit protect note instead.
    const helperConf = (ev.helperConfirmed && typeof ev.helperConfirmed === 'object') ? ev.helperConfirmed : {};
    const isHelper = (i) => i.added && String(i.owner || '').trim() && !/^(host|you|yours|me|myself|self)$/i.test(String(i.owner).trim());
    const assignedUnconfirmed = priced.filter(i => isHelper(i) && helperConf[i.id] !== true);
    assignedUnconfirmed.slice(0, 1).forEach(i => {
      protectedItems.push({
        id: `helper-${i.id}`,
        label: i.short || i.item || i.id,
        why: `Assigned to ${String(i.owner).trim()}, but not confirmed. Do not remove the backup yet — confirm with ${String(i.owner).trim()} first.`,
      });
    });
    const unbought = priced.filter(i => i.group !== 'Supplies' && !isHelper(i));
    const boughtCount = list.filter(i => i && got[i.id]).length;
    unbought.slice(0, 1).forEach(i => {
      suggestions.push({
        id: `food-${i.id}`,
        ...skipOf(i),
        class: 'tradeoff',
        ...(skipOf(i).skipId
          ? { label: `Skip "${i.short || i.item || i.id}"`, why: boughtCount > 0
            ? `Not bought yet. One less thing on the menu; ${boughtCount} other ${boughtCount === 1 ? 'item is' : 'items are'} already bought.`
            : 'Not bought yet. One less thing on the menu, so weigh it first.' }
          : { label: `Trim or swap "${i.short || i.item || i.id}" on the menu`, why: boughtCount > 0
            ? `Not bought yet. The menu already has ${boughtCount} item${boughtCount === 1 ? '' : 's'} covered — fewer options is the tradeoff, not an empty table.`
            : 'Not bought yet. Trimming food thins the menu — a real tradeoff for your guests, so weigh it before skipping for now.' }),
        estimatedSavings: i.saving,
        savingsConfidence: 'estimate-range',
        source: 'playbookFoodPlan (unbought line)',
        actionLabel: 'Open the food plan',
        route: { tab: 'Planning', focusField: `foodrow-${i.id}` },
        risk: 'guest-experience',
      });
    });
  } catch { /* no food plan */ }

  // ── crab order (CRAB-PRICING-1): unbought priced lines are a TRADEOFF only
  //    (crabs are usually the point of the party); bought lines are protected.
  try {
    if (ev.crabPlan) {
      const crab = buildCrabPlan(ev);
      if (crab && crab.relevant) {
        const unboughtPriced = (crab.lines || []).filter(l => l && !l.bought && Number(l.quantity) > 0 && Number(l.pricePerUnit) > 0);
        unboughtPriced.slice(0, 1).forEach(l => {
          suggestions.push({
            id: `crab-${l.id}`,
            class: 'tradeoff',
            label: `Rethink ${l.quantity} ${UNIT_LABEL[l.unit] || l.unit} ${SIZE_LABEL[l.size] || ''} crabs`.trim(),
            why: 'Not bought yet. Trimming the crab order reduces what each person gets — weigh it carefully if crabs are the main event.',
            estimatedSavings: Math.round(Number(l.quantity) * Number(l.pricePerUnit)),
            savingsConfidence: 'host-entered-price',
            source: 'crab plan (unbought line, your price)',
            actionLabel: 'Open the crab plan',
            route: { tab: 'Planning', focusField: 'crab-plan' },
            risk: 'guest-experience',
          });
        });
        (crab.lines || []).filter(l => l && l.bought === true).forEach(l => {
          protectedItems.push({ id: `crab-bought-${l.id}`, label: `Crabs (${l.quantity} ${UNIT_LABEL[l.unit] || l.unit})`, why: 'Already bought — this is already committed. Protect this.' });
        });
      }
    }
  } catch { /* no crab plan */ }

  // ── safe_cut · guest-count right-sizing — only with a real count AND a live
  //    roster showing fewer yeses than the number the plan is sized for.
  //    PEOPLE, NOT ROWS, AND NEVER IN HEADCOUNT MODE (Wanda audit P0-7). It
  //    read "Re-size for 7 confirmed guests" for seven Yes rows bringing 17
  //    people, on a host planning by headcount whose rows are tracking only.
  //    confirmedRsvpCovers is the one heads reader; guestCountFor the one count.
  if (hasRealCount && ev.guestMode !== 'count' && Array.isArray(ev.guests) && ev.guests.length > 0) {
    const yes = confirmedRsvpCovers(ev);
    const sized = num(guestCountFor(ev).count);
    const pendingReplies = counted && !counted.resolved;
    if (!pendingReplies && yes > 0 && yes < sized) {
      suggestions.push({
        id: 'guests-rightsize',
        class: 'safe_cut',
        label: `Re-size for ${yes} confirmed guests (plan is sized for ${sized})`,
        why: 'Food and supply quantities scale from the count — matching it to real yeses trims every unbought line at once.',
        estimatedSavings: null, // derived per-line after resize; no single honest number here
        savingsConfidence: 'recompute',
        source: 'guest roster (confirmed yeses vs sized count)',
        actionLabel: 'Update the count',
        route: { tab: 'Guests', focusField: 'guests-entry' },
        risk: 'low',
      });
    }
  }

  // ── ask · vendor with a quote and NOTHING committed. Quoted amount is stated
  //    as a quote; savings never promised.
  const vendors = (Array.isArray(ev.vendors) ? ev.vendors : []).filter(v => v && String(v.name || '').trim());
  vendors.filter(v => num(v.cost) > 0 && !COMMITTED_VENDOR(v)).slice(0, 1).forEach(v => {
    suggestions.push({
      id: `vendor-ask-${v.id}`,
      class: 'ask',
      label: `Nothing is committed to ${v.name} yet`,
      why: `Their quote is ${money(num(v.cost))} and no signed contract or deposit is on file. They may have scope options, but savings are not guaranteed — ask before changing the plan.`,
      estimatedSavings: null,
      savingsConfidence: 'none',
      source: 'vendor quote (uncommitted)',
      actionLabel: 'Open the vendor',
      route: { tab: 'Vendors', vendorId: v.id },
      risk: 'none-committed',
    });
  });

  // ── booked vendors with money still to pay (owner 12/10: $552 over, almost all of it the DJ's
  //    balance, and the only way back offered was $10 of buns). Two honest ways out per vendor:
  //    · talk  — ask them about the price. No figure: nothing is saved until they agree.
  //    · diy   — do it yourself instead. The figure is only what is NOT yet paid (vendorBalance),
  //              an upper bound: money already paid is never assumed to come back, and the
  //              agreement may charge a fee for a change.
  const vendorDiy = [];
  const vendorTalk = [];
  vendors.filter(v => COMMITTED_VENDOR(v) && !v.balancePaid && vendorBalance(v) > 0).forEach(v => {
    const bal = vendorBalance(v);
    const paid = vendorPaid(v);
    const role = String(v.category || '').trim();
    const what = /^[A-Z0-9]{2,}$/.test(role) ? role : role.toLowerCase();
    const paidLine = paid > 0 ? `the ${money(paid)} already paid is likely gone` : 'nothing is paid yet';
    // A deposit marked paid with no amount on file: what is left is unknown, so no DIY figure.
    const depositUnknown = v.depositPaid === true && !(num(v.depositAmt) > 0);
    if (!depositUnknown) vendorDiy.push({
      id: `vendor-diy-${v.id}`,
      class: 'tradeoff',
      label: role ? `Do the ${what} yourself instead of ${v.name}` : `Do it yourself instead of ${v.name}`,
      why: `Up to ${money(bal)} not paid yet. ${paidLine.charAt(0).toUpperCase() + paidLine.slice(1)}, and your agreement may charge a fee if you change it — check it first.`,
      estimatedSavings: bal,
      savingsConfidence: 'upper_bound',
      source: 'vendor balance still to pay',
      actionLabel: 'Open the vendor',
      route: { tab: 'Vendors', vendorId: v.id },
      risk: 'commitment',
    });
    vendorTalk.push({
      id: `vendor-talk-${v.id}`,
      class: 'ask',
      label: `Ask ${v.name} about the price`,
      why: depositUnknown
        ? `Their price is ${money(num(v.cost))}. A smaller package may cost less — nothing is saved until they agree.`
        : `Their price is ${money(num(v.cost))}, ${money(bal)} still to pay. A smaller package may cost less — nothing is saved until they agree.`,
      estimatedSavings: null,
      savingsConfidence: 'none',
      source: 'vendor agreed price',
      actionLabel: 'Open the vendor',
      route: { tab: 'Vendors', vendorId: v.id },
      risk: 'commitment',
    });
  });
  vendorDiy.sort((a, b) => b.estimatedSavings - a.estimatedSavings);

  // ── do_not_cut · protected spend, named so the host knows what NOT to touch.
  vendors.filter(v => COMMITTED_VENDOR(v) && (num(v.cost) > 0 || num(v.depositAmt) > 0)).forEach(v => {
    protectedItems.push({
      id: `vendor-protected-${v.id}`,
      label: v.name,
      why: v.depositPaid || v.balancePaid
        ? 'Money is already paid here — this is already committed. Protect this; we never assume paid money comes back.'
        : v.costAgreed === true ? 'You recorded an agreed amount here. Ask before changing anything — this is a commitment, not an unaccepted quote.'
        : 'This booking is already committed (signed or confirmed). Ask before changing anything — it’s a conversation, not a line item.',
    });
  });
  if (String(ev.rainPlan || '').trim()) {
    protectedItems.push({ id: 'rain-backup', label: 'Rain backup', why: 'Keep this. It protects the whole event if the sky turns.' });
  }
  const honoree = String(ev.honoree || '').trim();
  if (honoree) {
    protectedItems.push({ id: 'honoree-moment', label: `${honoree}’s moment`, why: 'Keep this. It’s the reason for the event — it stays exactly as planned.' });
  }

  const safeCount = suggestions.filter(s => s.class === 'safe_cut' || s.class === 'tradeoff').length;
  // Audit #51 (rule 4): "allocations" is app shorthand; say what is counted.
  const out = (sp.leftOut || []).length;
  const headline = out ? `Expected costs are ${money(over)} over your budget. ${bookingsOutText(out)}`
    : `Expected costs are ${money(over)} over your budget, counting what’s booked and estimates for the rest.`;
  const summary = safeCount > 0
    ? 'Here’s how to get back on plan: start with what’s still flexible — unbought items you can adjust without touching anything already committed.'
    : 'The remaining costs look committed or protected. Don’t assume savings without checking with the people involved.';

  return {
    status: 'recovery_available',
    overBudgetAmount: over,
    headline,
    summary,
    // The biggest way back leads: a vendor balance that beats every other figure goes first; the
    // "ask them" rows close the list so they always show. Five at most.
    suggestions: (() => {
      const top = Math.max(0, ...suggestions.map(x => Number(x.estimatedSavings) || 0));
      const lead = vendorDiy.filter(x => x.estimatedSavings >= top).slice(0, 2);
      const rest = vendorDiy.filter(x => !lead.includes(x));
      const talk = vendorTalk.slice(0, 1);
      const middle = [...suggestions, ...rest].slice(0, Math.max(0, 5 - lead.length - talk.length));
      return [...lead, ...middle, ...talk];
    })(),
    protectedItems,
    missingData,
  };
}
