// ─── vendorPlan — honest, explainable vendor-category cost estimates ──────────
//
// Every event-type playbook (playbooks/data/*.js) already authors a real vendor
// category list with a costRange and costUnit ('flat' | 'per guest') — e.g.
// Photographer [200, 600] flat, Catering [15, 40] per guest. Until now nothing
// read it: no engine, no UI, in either app. This is a thin domain helper over
// that authored data plus the metro/rush cost factors (lib/vendorEstimator.js)
// — Vendor Intelligence owns it; no separate engine, same pattern as crabPlan.
//
// HARD RULES (same doctrine as crabPlan / budgetCopy):
//   - no invented per-vendor quotes — the range comes from the playbook's own
//     authored costRange, scaled only by factors that carry their own
//     explanation string
//   - once a host enters a real cost on a booked vendor, that REPLACES the
//     estimate for that category — an estimate never outranks a real number
//   - every multiplier applied is named in `factorsApplied` so the UI can
//     always answer "why is this more/less expensive than the base range"

import { usesAreaPrices } from './nationalNote';
import { guestCountFor } from './guestCountFor';
import { getPlaybook, rowShown, resolveAnsweredCopy, DESTINATION_VENDOR_CATEGORIES, foodApproach, vendorRateFor, isPairEvent, decisionKnownPart } from './playbooks';
import { isHeld, checkBeforeBooking } from './litPick';
import { normalizeCategory } from './vendorAccountability/playbooks';
import { isVendorBooked } from './workstreams';
import { guestTally } from './guestTally';
import { vendorUnit, unitSpan } from './vendorUnit';
import { spanNights } from './dates';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const wordsOnly = (v) => (typeof v === 'string' && v ? v : null);
const fmt = (n) => '$' + Math.round(Math.abs(n)).toLocaleString();

// ONE ROLE MAPPING (owner 12/10, HR workflow; Buttercream): which playbook role a vendor's category sits under. Every
// surface (the plan's rows, the strip, the page's "Also on your list") reads it from here, never a second matcher.
// Same keyword matcher as before (normalizeCategory); only the 'other' case is new. "Cake" and "Cake / bakery" both
// normalize to 'other', and 'other' never matched, so a cake vendor sat beside a still-open "Cake / bakery" role. Two
// categories that BOTH read 'other' now match on a shared whole word of 4+ letters ("cake"), minus the filler words.
const ROLE_FILLER = new Set(['and', 'the', 'for', 'with', 'party', 'room', 'service', 'services', 'other', 'misc', 'host', 'your', 'kids', 'free']);
const roleWords = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/)
  .filter((w) => w.length >= 4 && !ROLE_FILLER.has(w));
// A vendor whose category IS one of the plan's roles fills that one only (review 12/30/2026): a photographer is not the
// videographer, though the keyword matcher reads both as photography. Pass the plan's role names in `roles`.
export function vendorFitsRole(vendorCategory, roleCategory, roles = []) {
  const a = String(vendorCategory || '').trim().toLowerCase();
  const b = String(roleCategory || '').trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  if (roles.some((r) => String(r || '').trim().toLowerCase() === a)) return false;
  const na = normalizeCategory(a), nb = normalizeCategory(b);
  if (na !== 'other' || nb !== 'other') return na === nb;
  const wa = new Set(roleWords(a));
  return roleWords(b).some((w) => wa.has(w));
}

// The caterer the host CHOSE to hire (requiredByChoice) and has not booked —
// the row the hero's "Book your catering" raise reads (surfaceRegistry: no
// matched vendor, or one isVendorBooked says is not booked). The phase ledger
// reads it too, so the status line cannot say "Nothing is waiting on you" under
// that ask (design batch 4, 11/21/2026). Returns the plan row, or null.
export function chosenCatererUnbooked(event) {
  const ev = event || {};
  const row = (buildVendorPlan(ev).categories || []).find((c) => c && c.requiredByChoice);
  if (!row) return null;
  const vendors = Array.isArray(ev.vendors) ? ev.vendors : [];
  const matched = row.vendorId ? vendors.find((v) => v && v.id === row.vendorId) : null;
  let booked = false;
  try { booked = !!(matched && isVendorBooked(matched)); } catch (_e) { booked = false; }
  return booked ? null : row;
}

// buildVendorPlan(event, { metroFactor, metroLabel, rush }) → { relevant, categories, ... }
// `rush` is the object returned by lib/vendorEstimator's getRushFactor(event.date).
// The Hiring rows that are a trip's two legs (the hiding rule in lib/hostSpending).
export const STAY_ROLE = /lodging/i;
export const TRAVEL_ROLE = /transport/i;

export function buildVendorPlan(event, opts = {}) {
  const ev = event || {};
  const playbook = getPlaybook(ev.type);
  // A hiring row carries the same `whenChoice` gate a task or a purchase does: a
  // restaurant's room needs no morning-after cleaner (NYE-25 triage 12/16/2026, WP-3).
  const base = (playbook && Array.isArray(playbook.vendors)) ? playbook.vendors.filter((c) => c && rowShown(ev, c)) : [];
  const approach = foodApproach(ev);
  const picks = ev.foodChoices || {};
  // HIRING ONE, NOT ORDERING ONE (50-host sweep, 11/20/2026). usesCaterer is
  // true for any meal that arrives made — pizza, trays, takeout — because the
  // grocery list must drop those lines. Borrowed here it made a caterer REQUIRED
  // for "Order pizza/trays", and the hero said "Book your catering / food" over
  // a plan whose every part read handled. Only a pick that names hiring someone
  // obliges a booking.
  const catererChosen = approach.usesCaterer === true
    && /cater|\bchef\b|drop-?off/i.test(String(approach.pick || ''))
    && !!(approach.decisionId ? picks[approach.decisionId] : picks.sourcing);
  // DESTINATION-1: additive on top of whatever base playbook is active — never
  // gated on type, only on the host-set isDestination modifier (same
  // architecture as the decisions/tasks injection in playbooks/index.js).
  // Skips a category the base roster already covers by KEYWORD, not exact
  // string match — a travel-tagged playbook like Team Retreat already has its
  // own "Lodging / room block" / "Transport (flights / shuttle / transfers)"
  // worded differently than the generic destination additions, and those
  // should win rather than duplicate.
  const DEST_KEYWORDS = { 'Lodging / Concierge': /lodging/i, 'Transport': /transport/i, 'Childcare / Kids’ Program': /childcare|kids.{0,4}program/i };
  const baseHasKeyword = (re) => base.some((c) => c && re.test(c.category || ''));
  // F14 (audit 2026-07-27): the destination vendor lines honor the host's
  // ANSWERED picks — no Transport vendor ask after "guests self-manage," no
  // Lodging/Concierge line after "guests book on their own." Answered only;
  // the defaults never suppress a line.
  const destPicks = (ev.foodChoices && typeof ev.foodChoices === 'object') ? ev.foodChoices : {};
  const destStoodDown = (c) =>
    (c.category === 'Transport' && destPicks.dest_transport === 'No, guests self-manage')
    || (c.category === 'Lodging / Concierge' && destPicks.dest_lodging === 'Guests book on their own');
  let categories = ev.isDestination
    ? [...base, ...DESTINATION_VENDOR_CATEGORIES.filter((c) => !baseHasKeyword(DEST_KEYWORDS[c.category]) && !destStoodDown(c) && !(isPairEvent(ev) && c.category === 'Childcare / Kids’ Program'))]
    : base;
  // This is a role the host selected, not a vendor, a quote, or an invented
  // booking window. Some playbooks have no authored catering suggestion.
  if (catererChosen && !categories.some(c => normalizeCategory(c.category) === 'catering')) {
    categories = [...categories, { category: 'Catering', required: true }];
  }
  // A FULL-SERVICE VENUE IS THE CATERER (audit 2 lane A P1-4): a Wedding host
  // who picked "Full-service venue (in-house catering)" was told "No caterer
  // booked yet — Book your caterer." Her pick, never the default, says the
  // venue's kitchen feeds the room; the venue booking covers that role.
  if (Object.values(picks || {}).some((v) => /in-house catering/i.test(String(v)))) {
    categories = categories.filter((c) => normalizeCategory(c.category) !== 'catering');
  }
  if (!categories.length) return { relevant: false, categories: [] };

  const guests = guestCountFor(ev).count || guestTally(ev).coming; // the one count; people, not rows

  const booked = Array.isArray(ev.vendors) ? ev.vendors.filter(Boolean) : [];
  const roleNames = categories.map((c) => c.category);

  const metroFactor = num(opts.metroFactor) > 0 ? num(opts.metroFactor) : 1;
  const metroLabel = opts.metroLabel || null;
  const national = !usesAreaPrices({ metroFactor, metroLabel });
  const rush = opts.rush || { multiplier: 1, label: null, explanation: null };
  const rushFactor = num(rush.multiplier) > 0 ? num(rush.multiplier) : 1;

  // The question kept open (litPick): "Plan on a caterer" was tapped on a venue
  // whose services only the host can know, so the caterer step says to ask first.
  const heldVenue = (() => {
    if (!isHeld(ev, 'venue')) return null;
    const d = ((playbook && playbook.decisions) || []).find((x) => x && x.id === 'venue');
    const k = d ? decisionKnownPart(ev, d) : null;
    return k && k.meanwhile ? k.known : null;
  })();
  const rows = categories.map((cat) => {
    // RE-AUDIT (fresh-eyes, 2026-07-14): this was case-insensitive EQUALITY, which only ever
    // matched vendors created from the V2 suggestion row itself. A vendor seeded as
    // 'Catering' never matched a playbook row authored 'Caterer / BBQ pitmaster' — so the
    // estimate silently hid AND the suggestion never retired: the host was told to hire a
    // caterer while their caterer sat one row up. normalizeCategory (the accountability
    // engine's own keyword matcher) maps both to 'catering'. Two categories that both
    // normalize to 'other' now match on a shared whole word (vendorFitsRole, owner 12/10: Buttercream).
    const match = booked.find(v => vendorFitsRole(v && v.category, cat.category, roleNames));
    const hasRealCost = !!(match && num(match.cost) > 0);

    const unit = vendorUnit(cat.costUnit);
    const perGuest = unit.guest;
    // The event's own nights; a span nobody has given counts one, and the copy says "a night" / "a day".
    const nights = unit.per ? (spanNights(ev) || num(ev.statedNights)) : 0;
    const unitMultiplier = (perGuest ? Math.max(guests, 1) : 1) * unitSpan(unit.per, nights);
    const oneOf = unit.per && !nights ? ` a ${unit.per}` : '';

    const factorsApplied = [];
    if (metroFactor !== 1) {
      factorsApplied.push({
        key: 'metro',
        label: metroLabel ? `${metroLabel} market` : 'Market adjustment',
        delta: metroFactor,
        explanation: `${metroLabel || 'Your market'} typically runs ${metroFactor > 1 ? 'above' : 'below'} the national baseline used for this range (${metroFactor > 1 ? '+' : ''}${Math.round((metroFactor - 1) * 100)}%).`,
      });
    }
    if (rushFactor !== 1 && rush.label) {
      factorsApplied.push({
        key: 'rush',
        label: `Timeline · ${rush.label}`,
        delta: rushFactor,
        explanation: rush.explanation,
      });
    }

    let estimateLow = null;
    let estimateHigh = null;
    // Her pick's band where the row prices by pick (vendorRateFor, the reader
    // the food plan's catering line uses too).
    const rate = vendorRateFor(cat, approach.pick) || {};
    const range = Array.isArray(rate.costRange) ? rate.costRange : null;
    if (range && range.length === 2) {
      const [lo, hi] = range;
      estimateLow = Math.round(num(lo) * unitMultiplier * metroFactor * rushFactor);
      estimateHigh = Math.round(num(hi) * unitMultiplier * metroFactor * rushFactor);
    }

    let estimateCopy = null;
    if (hasRealCost) {
      estimateCopy = `${fmt(match.cost)} — from your quote.`;
    } else if (estimateLow != null && estimateHigh != null) {
      const rangeStr = (estimateLow === estimateHigh ? `about ${fmt(estimateLow)}` : `about ${fmt(estimateLow)}–${fmt(estimateHigh)}`) + oneOf;
      // With a market chosen the rate a guest is that market's, and nothing is called national (4.14).
      const [a, b] = [range[0], range[1]].map((n) => fmt(metroFactor === 1 ? n : Math.round(num(n) * metroFactor)));
      estimateCopy = perGuest
        ? `${rangeStr}, before your quotes come in: ${a === b ? a : `${a}–${b}`}${unit.per ? ` a ${unit.per}` : ''} a guest${national ? ', a national estimate' : ''}.`
        : `${rangeStr}, before your quotes come in.`;
    }

    return {
      category: cat.category,
      // A caterer stops being optional once the host chooses to hand off the meal.
      // The existing attention raiser still owns its authored booking window.
      required: !!cat.required || (catererChosen && normalizeCategory(cat.category) === 'catering'),
      checkFirst: heldVenue && normalizeCategory(cat.category) === 'catering' ? checkBeforeBooking(heldVenue) : null,
      requiredByChoice: catererChosen && normalizeCategory(cat.category) === 'catering' ? approach.pick : null,
      when: cat.when || null,
      // Words only: some playbooks author true/false ("can be done yourself"), and four reunion roles read "or true".
      altToDIY: wordsOnly(resolveAnsweredCopy(cat.altToDIY, cat.copyByAnswer, ev)),
      costUnit: perGuest ? ('per guest' + (unit.per ? ' per ' + unit.per : '')) : 'flat',
      baseRange: range,
      estimateLow,
      estimateHigh,
      estimateCopy,
      hasRealCost,
      realCost: hasRealCost ? num(match.cost) : null,
      // NOT the same concept as isVendorBooked()/BOOKED_STATUSES, despite the
      // shared name — this deliberately means "a vendor is assigned to this
      // category at all" (gating whether to still suggest hiring one), not
      // "the vendor's status is confirmed." Verified against
      // vendorPlan.test.js #9: an assigned-but-unpriced vendor is meant to
      // retire the suggestion — a per-screen audit flagged this as a
      // vocabulary collision with the other two "booked" definitions, but
      // unifying it broke that test's explicit, commented intent. Keeping
      // `!!match` and documenting the distinction instead of changing it.
      booked: !!match,
      vendorId: match ? match.id : null,
      vendorName: match ? match.name : null,
      factorsApplied,
      // WHAT THIS ROW'S MONEY STANDS ON. Added 2026-09-19 with the finding that
      // 224 of 224 playbook vendor rows author a costRange and NONE of them
      // author provenance — while the money registry's own comment said the
      // base range "carries the playbook's own provenance". A surface could not
      // ask, so it could not say.
      //
      // The authored record WINS when a row has one: the floor key exists so a
      // figure never reaches a host with no record at all, not to hold down a
      // band that answered for itself. Nothing is invented here — a row with no
      // authored provenance reports null and the floor key, which is the true
      // state.
      costProvenance: rate.costProvenance || null,
      provenanceKeys: [
        ...((rate.costProvenance || !range) ? [] : ['vendor.playbookCostRange']),
        ...factorsApplied.map((f) => (f.key === 'metro' ? 'vendor.metroMarkets' : 'vendor.rushFactor')),
      ],
    };
  });

  return {
    relevant: true,
    // FOR TWO (J1): nothing on the hire list is a must. Words: the owner's, 12/31/2026.
    // The money still says what is left out of the total (hostSpending bookingsNotPriced): a role that is no must is not free.
    ...(guests > 0 && guests <= 2 ? { pairNote: 'For two, you may not need most of these. Pick only what you want.' } : null),
    categories: guests > 0 && guests <= 2 ? rows.map((r) => ({ ...r, required: false, notPricedForTwo: !!r.required })) : rows,
    metroFactor,
    metroLabel,
    national,
    rushLabel: rush.label || null,
    rushExplanation: rush.explanation || null,
    // Every key any row on this plan stands on, deduped — what a surface asks
    // moneyDisclosure() about when it describes the estimates as a group, which
    // is how they are presented (one factors line above the whole list).
    provenanceKeys: [...new Set(rows.flatMap((r) => r.provenanceKeys))],
  };
}
