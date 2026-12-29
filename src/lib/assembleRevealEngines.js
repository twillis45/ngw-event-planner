// ─── Assemble Reveal Stage Generation ─────────────────────────────────────
// F4 Enhancement: Intelligent stage orchestration
// Consumes: Event Identity, existing playbook engines, risk, vendor intelligence
// Outputs: Array of cards matching the unified contract

import { occasionNoun } from './occasionWords';
import { honoreeApplies } from './eventIdentity';
import { playbookFoodPlan, effectiveRos, decisionSettledByData, isPairEvent } from './playbooks';
import { stayWords } from './stayWords';
import { ceremonyName, CEREMONY_TIMING_CALL } from './knownFacts';
// Was: Math.floor((eventMidnight - new Date()) / 86400000) — a floor over a diff whose
// right side still carried the wall clock, so for most of every day it reported one day
// FEWER than remained, and the 30-day risk thresholds below fired a day early.
import { daysUntil as daysToEvent, spanNights } from './dates';
import { venueFor } from './venueFor';
import { guestCountFor, guestCountNotice } from './guestCountFor';
import { ASK_KINDS } from './heroAsk';
import { budgetFor } from './budgetFor';
import { lodgingIntel, lodgingKitchen, lodgingIsHeld } from './lodgingIntel';
import { foodSpanText } from './foodSpan';
import { eventSpanLabel, DATES_OWED } from './eventDates';
import { isMilitaryRetirement, militaryRetirementContext, officialCeremonyAnswer } from './knowledge/militaryRetirement';
import { SCHEDULE_WORD } from './scheduleWords';
import { tripKind, isTripAsk, tripWord } from './tripCopy';
import { guestTally } from './guestTally';

// ─── ONE HEADCOUNT (host ruling "single points of truth", 2026-07-29) ───────
// This file resolved the guest count in three places: once for the blockers
// rule, once inline for the guests stage, and — differently — for the food
// stage, which printed the food plan's own planned-for figure instead. On a
// "45 people" event the reveal therefore showed "6 items for 47 guests" three
// lines above "45 guests": two headcounts on one screen, on the screen whose
// closing line promises "nothing made up". Neither number was wrong; having
// two was. The 47 is a DERIVATION (buy to the high end of likely attendance so
// the host doesn't run short) and belongs to the Food surface that owns it.
// Every stage here now reads this one resolver, in the app's own resolution
// order — guestCount once locked, else the creation-time estimate, else the
// roster length (see HostHome's computation).
export const resolveGuestCount = (event) => {
  const ev = event || {};
  return guestCountFor(ev).count || 0;
};

// ─── Card Contract ─────────────────────────────────────────────────────────
// Every stage (identity, timeline, food, risks, blockers) uses this shape:
// {
//   key: string,              // 'identity', 'timeline', 'risks', etc.
//   icon: string,             // icon name
//   title: string,            // card label
//   what: string,             // assembled recommendation
//   why: string,              // reasoning
//   status: string,           // 'Ready' | 'Needs Clarification' | 'Needs Research' | 'Awaiting Decision'
//   state: string,            // the stage DECLARES its state: a hostv2/src/statusLegend.js STATUS key ('done' | 'needs' | 'open'). The words in `status` never decide it ("Ready" is both a set budget and an unbought list); the chip and its dot read this.
//   nextDecision: string,     // decision that unlocks this (or null)
//   sourceEngines: string[],  // transparency
//   confidenceLabel: string,  // 'High confidence', 'Fairly confident', etc.
//   mark: string              // optional: 'ready' | 'caution' | 'blocker'
// }

// ─── Tier 1: Identity Stage ───────────────────────────────────────────────
function buildIdentityStage(event, eventIdentity, persona) {
  if (!eventIdentity) return null;

  const {
    primaryEventType = 'Event',
    secondaryEventTypes = [],
    isCompound = false,
    complexity = 'standard',
    ceremonyComponents = [],
    participants = [],
    confidence = 0.75
  } = eventIdentity;

  // Translate to natural language
  // "A anniversary." — driven 2026-07-29 on a real create. The article was
  // hardcoded, so every vowel-initial type (anniversary, engagement, open house,
  // induction) read wrong on the first screen of the app.
  const article = (word) => (/^[aeiou]/i.test(String(word || '').trim()) ? 'An' : 'A');
  // …and "A the cookout." (gold run, 11/5/2026): a type that carries its own
  // "The" kept it. occasionNoun drops it; the article is chosen on what remains.
  const _primaryNoun = occasionNoun(primaryEventType);
  const eventDesc = isCompound
    ? `${article(_primaryNoun)} ${_primaryNoun} + ${secondaryEventTypes.map(t => occasionNoun(t)).join(' + ')}.`
    : `${article(_primaryNoun)} ${_primaryNoun}.`;

  const compoundExplanation = isCompound
    ? ' Two milestones, one event. I\'ll plan both.'
    : '';

  const ceremonyNote = ceremonyComponents.length > 0 && isCompound
    ? ' Formal ceremony first, then celebration.'
    : '';

  const participantNote = participants.length > 1
    ? ` Guests span ${participants.join(' and ')}.`
    : '';

  const confidenceWord = !String((event && event.honoree) || '').trim() && honoreeApplies(primaryEventType)
    ? 'Honoree not named' : (confidence >= 0.85 ? 'High confidence' : 'Fairly confident');

  // THE SPAN IS PART OF WHAT THE EVENT IS (owner report 11/21/2026: "Multi day
  // trip not being picked up at creation"). The dates were stored and this card
  // still read "A group trip." — the first screen after creation never said it
  // runs four days. Said in the one span label the board and Space use
  // (lib/eventDates). When her sentence meant several days and did not say
  // which, the card says the days are still owed, never a guessed end.
  const spanNote = (() => {
    const ev = event || {};
    if (spanNights(ev) > 0) return ' ' + eventSpanLabel(ev) + '.';
    // DATES_OWED (lib/eventDates) is the one sentence; after a start it follows the dash in lower case.
    if (ev.datesToConfirm) return ev.date ? ` Starts ${eventSpanLabel(ev)} — ${DATES_OWED.charAt(0).toLowerCase()}${DATES_OWED.slice(1)}` : ` ${DATES_OWED}`;
    return '';
  })();

  return {
    key: 'identity',
    icon: 'sparkles',
    title: 'Your Event',
    what: eventDesc + spanNote + compoundExplanation,
    why: ceremonyNote.length > 0 || participantNote.length > 0
      ? `I recognized ${primaryEventType}.${ceremonyNote}${participantNote}`
      : `I recognized ${primaryEventType}. Planning starts here.`,
    status: (event && event.datesToConfirm) ? 'Needs Clarification' : 'Ready',
    state: (event && event.datesToConfirm) ? 'needs' : 'done',
    nextDecision: isCompound
      ? 'Confirm: ceremony timing (before, during, or after celebration)?'
      : null,
    sourceEngines: ['Event Identity Engine'],
    confidenceLabel: confidenceWord,
    mark: 'ready'
  };
}

// ─── Tier 2: Decision Blockers ─────────────────────────────────────────────
function deriveDecisionBlockers(event, eventIdentity) {
  const blockers = [];

  // ONE CEREMONY QUESTION FOR A MILITARY RETIREMENT (owner, 11/22/2026: "Ask
  // once"). Whether the official ceremony is part of this party comes before
  // when it happens: held separately, there is no timing to ask at all. While
  // it is open, it is the only ceremony question; settled by her own words
  // (officialCeremonyAnswer), it is not asked.
  const militaryRet = isMilitaryRetirement(event);
  const ceremonyHere = militaryRet ? officialCeremonyAnswer(event) : null;
  if (militaryRet && ceremonyHere === null) {
    const mil = militaryRetirementContext(event);
    blockers.push({
      type: 'official-ceremony',
      urgency: 'high',
      branchLabel: mil && mil.authored ? mil.label : null,
      reasoning: `Whether the official protocol is part of your ${SCHEDULE_WORD}`,
    });
  }

  // RULE: Compound events always surface timing decision
  // Her own run of show can already answer it (Wanda audit P1-1, 11/22/2026):
  // the one reader is decisionSettledByData, the rule is in lib/knownFacts.
  // A military retirement asks it only when the official ceremony is part of
  // this party (owner: "Ask once", 11/22/2026).
  if (eventIdentity && eventIdentity.isCompound && !(militaryRet && ceremonyHere !== 'this-party')) {
    if (!event.ceremonyTiming && !decisionSettledByData(event, CEREMONY_TIMING_CALL)) {
      blockers.push({
        type: 'ceremony-timing',
        urgency: 'critical',
        reasoning: 'Ceremony timing affects vendors, timeline, guest experience',
        // Asked in the event's own words ("the retirement presentation").
        ceremonyName: ceremonyName(event),
      });
    }
  }

  // RULE: No venue = everything blocks.
  // At-home carve-out (POP-1 continuity): the host's "At home · your place"
  // path (kind 'home') stores its location in the city field — it never
  // writes the venue name — so requiring one left at-home hosts with a
  // permanent unresolvable blocker. At-home resolves on the at-home path's own
  // required field (city). Every other venue model (venueKind 'venue'/unset,
  // planner events) still requires the venue name exactly as before.
  // ONE venue reader (venueFor): home needs a REAL city (the CITY-LEAK gate
  // rides inside — a polluted venueCity no longer fakes a resolved venue);
  // everything else needs a name.
  const vf = venueFor(event);
  // `vf.isSet`, NOT `vf.name` (host report 2026-09-18). This line kept its own
  // copy of "is the venue set?" — and it is the copy the comment directly above
  // claims was retired by adopting the single reader. Reading `.name` left a
  // host who typed a street address at creation, and never named a venue, with
  // a permanent venue blocker: measured live, "Big game this Sunday at 1 pm at
  // 8100 Ryan Way" stored the street correctly and the plan still asked "Where
  // is the event?". Teaching venueFor that an address is a location did NOT
  // reach this surface, which is the whole argument against a private copy —
  // taskEngine.js:44 and playbooks/index.js:2792 read `isSet` and got it free.
  //
  // The HOME branch is deliberately untouched: needsCityForWeather asks a
  // DIFFERENT question (an at-home event can be set and still owe a city for
  // geocoding), and folding it into isSet would silently drop that ask.
  // At home a street, a city or a ZIP answers the ask (owner, 11/24/2026).
  const venueResolved = vf.isHome ? !(vf.needsCityForWeather && !vf.address) : vf.isSet;
  if (!venueResolved) {
    // ── SEVERITY IS A COUNTDOWN, NOT A CONSTANT (board ruling 2026-08-14) ────
    // docs/audits/2026-08-14_VENUE_READER_BOARD_RULING.md
    //
    // This was a flat `critical`. Both event-industry seats ruled that wrong,
    // and for the same reason: an unsigned venue ten months out on a
    // destination event is the NORMAL, HEALTHY shape of a plan, and a permanent
    // red gate over it trains the host to ignore the word before it is ever
    // true. Alarm is a currency; this was spending it on day one. Being first
    // in ORDER is what an early unsigned venue earns — the essentials ladder
    // carries that (phaseProgress `venueaddress`, priority 3, ahead of lodging).
    //
    // The ladder is driven BACKWARD from the dependents' real lead times, which
    // is what makes it a claim about the world rather than a taste in numbers:
    //
    //   T-240  save-the-dates — nothing telling guests where to book goes first
    //   T-180  peak-season caterer and rental availability closes; site visit due
    //   T-120  COI, permits, load-in scheduling, final rental counts — each
    //          needs ~90 days and NONE of them can start on a town
    //   T-60   past the point where the venue can still be solved; move the date
    //
    // A null date cannot be laddered, so it holds at 'high' — real, unranked by
    // time, never silently downgraded to nothing.
    const _dte = daysToEvent(event.date);
    const venueUrgency =
      _dte === null ? 'high'
        : _dte <= 60 ? 'critical'
          : _dte <= 120 ? 'critical'
            : _dte <= 180 ? 'high'
              : _dte <= 240 ? 'medium'
                : 'medium';
    blockers.push({
      type: 'venue-selection',
      urgency: venueUrgency,
      // A home with no town: the PLACE is settled, the town is what is missing
      // (gold run GOLD-05, 11/5/2026). Carried so the stage asks that question.
      homeNeedsTown: !!(vf.isHome && vf.needsCityForWeather && !vf.address),
      // The host said what KIND of place (a restaurant, a private home) and has not picked it yet: the question is which
      // one, not a failure to have answered (12/20/2026). Carried so a stage can ask it that way; the ladder still applies.
      namePending: !!vf.namePending,
      // A trip asks where you are staying, in the trip's own words (lib/stayWords, tripCopy), never "Venue" or the party's reasons.
      tripVoice: isTripAsk(event) ? { title: stayWords(isPairEvent(event)).tripTitle, why: tripWord(event, 'stayWhy', ''), what: ASK_KINDS['venue-kind-trip'], nextDecision: ASK_KINDS['venue-kind-trip'] } : null,
      // Nothing said about the place or its kind: the stage asks the kind first, then where.
      kindUnanswered: vf.kindState === 'unanswered',
      // Carried so a consumer can say WHY it escalated rather than re-deriving
      // the ladder and drifting from it.
      daysToEvent: _dte,
      reasoning: isTripAsk(event) ? tripWord(event, 'stayWhy', '') : (_dte !== null && _dte <= 120)
        ? 'Insurance certificates, rentals, and the load-in schedule need about 90 days, and none of them can start on a town'
        : 'Venue unlocks vendors, timeline, logistics',
      // WHAT IT BLOCKS, AS DATA (board ruling 2026-08-17, second sitting).
      // The `reasoning` line above has always named these three; they were
      // trapped in prose, so the ranker could not see them and the blocker
      // reached the ranked list carrying ZERO consequence. It led only because
      // 52% of raises score 0 and nothing outscored it — an accident, not a rule.
      //
      // Authored rather than parsed out of the sentence: a regex over copy is a
      // new source of truth that drifts the first time someone edits the words.
      //
      // NB `CommandCenter.jsx` has asserted `blocks:['catering']` in a comment
      // since long before this — describing a field nothing ever set. That
      // comment is what sent the first board to an unimplementable ruling; it is
      // corrected in the same change.
      blocks: ['vendors', 'timeline', 'logistics'],
    });
  }

  // RULE: No confirmed guest count = budget is meaningless
  // IS-1 fix: the event object stores this as guestEstimate at creation time
  // (App.js NewEventModal) and guestCount once locked later (HostHome/Guests tab).
  // Resolution order now lives in resolveGuestCount (module head) so this rule and
  // the stages below cannot drift apart.
  const resolvedGuestCount = resolveGuestCount(event);
  if (!resolvedGuestCount) {
    blockers.push({
      type: 'guest-count-confirmation',
      urgency: 'high',
      reasoning: 'Guest count scales budget, menu, logistics'
    });
  }

  // RULE: Formal ceremony without dress code = clarification needed
  if (eventIdentity && eventIdentity.ceremonyComponents && eventIdentity.ceremonyComponents.includes('formal-salute')) {
    if (!event.dressCode || (typeof event.dressCode === 'string' && !event.dressCode.trim())) {
      blockers.push({
        type: 'dress-code-confirmation',
        urgency: 'medium',
        reasoning: 'Military formality + guest expectations = miscommunication risk'
      });
    }
  }

  return blockers;
}

function buildBlockerStage(blocker) {
  const ceremony = String((blocker && blocker.ceremonyName) || 'ceremony');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const blockerCopy = {
    'ceremony-timing': {
      // In the event's own words, sentence case (Wanda audit P1-1/P2-7): the
      // question IS the ask, and its three picks render under it on the hero.
      title: cap(ceremony),
      what: `When does the ${ceremony} happen? Before, during, or after the celebration?`,
      why: 'This decision cascades: it affects your timeline, guest experience, vendor sequence, and risk profile.',
      nextDecision: `When does the ${ceremony} happen?`,
      // No in-app tab/field to ROUTE to (route stays null, below) — but this is
      // a plain 3-way pick with nowhere else it needs to live, so it resolves
      // inline on the card itself rather than being a dead-end instruction with
      // no way to act on it. fieldKey names the exact event field it writes.
      fieldKey: 'ceremonyTiming',
      options: [
        { value: 'before', label: 'Before the celebration' },
        { value: 'during', label: 'During the celebration' },
        { value: 'after',  label: 'After the celebration' },
      ],
    },
    'venue-selection': {
      title: 'Venue',
      what: 'Where is the event?',
      why: 'Everything depends on venue: vendors, timeline, logistics, weather contingency.',
      nextDecision: 'Choose or confirm the venue.',
      // POP-1 continuity: route to the exact field that resolves this blocker
      // (same {tab, focusField} convention as every other deep-link CTA).
      route: { tab: 'Event Details', focusField: 'event-venue' }
    },
    'guest-count-confirmation': {
      title: 'Guest Count',
      what: 'How many guests?',
      why: 'Every other number (budget, food, seating) depends on this.',
      nextDecision: 'Confirm the headcount.',
      route: { tab: 'Guests', focusField: 'guests-entry' }
    },
    'dress-code-confirmation': {
      title: 'Dress Code',
      what: 'What should guests wear?',
      why: 'Formal ceremony + casual celebration = guests will be confused. Clarity here prevents day-of friction.',
      nextDecision: 'Decide: all formal, all casual, or different zones?'
    }
  };

  // GOLD-05: "Backyard cookout at my house, I'm handling the venue myself" was
  // asked "Where is the event? … Choose or confirm the venue." The venue is the
  // one thing she settled; the blocker exists because the town is missing.
  // The ceremony question, in the event's own words (owner, 11/22/2026: "Ask once").
  if (blocker.type === 'official-ceremony') {
    const branch = String(blocker.branchLabel || '').replace(/^U\.S\.\s+/, '').trim();
    blockerCopy['official-ceremony'] = {
      title: 'The official ceremony',
      // The headline (nextDecision) is the question; this line says what the
      // answer decides, so the card doesn't ask it twice (live #224, 11/22/2026).
      what: `Your answer decides whether the official protocol joins your ${SCHEDULE_WORD}.`,
      why: `If it’s part of this party, the official protocol joins your ${SCHEDULE_WORD}. If it’s held separately, the night stays as you planned it.`,
      // The headline IS the question, as on the timing ask (a bare "Choose
      // one." headlined the board on the owner's phone, 11/22/2026).
      nextDecision: `Is the official ${branch ? branch + ' ' : ''}retirement ceremony part of this party?`,
      fieldKey: 'officialCeremony',
      options: [
        { value: 'this-party', label: 'Part of this party' },
        { value: 'separate', label: 'Held separately' },
      ],
    };
  }
  if (blocker.type === 'venue-selection' && blocker.homeNeedsTown) {
    blockerCopy['venue-selection'] = {
      ...blockerCopy['venue-selection'],
      // ONE ADDRESS ASK (owner, render 11, 11/24/2026). Was "Your city" /
      // "Your home is set — weather and shopping need the city.".
      title: 'Your address',
      what: 'Where is your place?',
      why: blocker.tripVoice ? blocker.tripVoice.why : 'Guests, weather and shopping all use it — a city or ZIP works too.',
      nextDecision: ASK_KINDS.town,
    };
  }
  // A home with no town keeps its own ask ("Your address"), because the hero asks for the address and the title must match it.
  if (blocker.type === 'venue-selection' && blocker.tripVoice && !blocker.homeNeedsTown) {
    blockerCopy['venue-selection'] = { ...blockerCopy['venue-selection'], ...blocker.tripVoice };
  }
  const copy = blockerCopy[blocker.type] || {
    title: 'Decision Needed',
    what: blocker.type,
    why: blocker.reasoning,
    nextDecision: 'Make this choice.'
  };
  // dress-code has no in-app field to land on and no simple fixed option set —
  // it stays routeless (the CTA simply doesn't render) rather than lying about
  // a destination. Never invent a route. ceremony-timing is different: it's a
  // plain 3-way pick with nowhere else that needs to live, so it carries
  // fieldKey/options and resolves inline on the card (see App.js/HostShellV2
  // consumers) instead of being a dead-end instruction with no way to act on
  // it — same "never fake it" principle, opposite resolution.

  return {
    key: `blocker-${blocker.type}`,
    // POP-1/WOW-1: additive field so a consumer (AssembleReveal's Acknowledge/
    // Dismiss buttons) can identify which stages are blocker stages and which
    // blocker.type to write a status against, without parsing the `key` string.
    blockerType: blocker.type,
    // POP-1 continuity: where this blocker gets RESOLVED (not just acknowledged).
    // null when no in-app destination exists — consumers render no CTA then.
    route: copy.route || null,
    // Inline resolution for simple fixed-choice blockers (see comment above).
    // null for anything without a real, non-invented set of options.
    fieldKey: copy.fieldKey || null,
    options: copy.options || null,
    icon: 'alert',
    title: copy.title,
    what: copy.what,
    why: copy.why,
    status: 'Awaiting Decision',
    state: 'needs',
    nextDecision: copy.nextDecision,
    sourceEngines: ['Decision Derivation', 'Event Identity'],
    confidenceLabel: 'Required',
    mark: blocker.urgency === 'critical' ? 'blocker' : 'caution'
  };
}

// ─── Tier 3: Planning Domains ──────────────────────────────────────────────
// HQ-2 P0-1: `foodPP` is the SAME resolved price-factor object every other food-cost
// surface (Budget, Food tab, HostHome, PlanBudgetRollup) computes via useFoodPriceFactor
// — passed in by the caller (a hook can't run inside this plain function). Passing
// `null` here silently priced Reveal's Food/Shopping cards at the national average
// while every other screen showed the regional figure for the same event.
function assemblePlanningDomains(event, profile, foodPP) {
  const domains = [];

  // === GUESTS — FIRST, BECAUSE EVERY OTHER NUMBER IS SIZED FROM IT ─────────
  // Driven 2026-08-05: the reveal announced "4 items for 10 guests" three
  // stages before it announced the ten guests. The count is not one more
  // domain among seven — it is the input the food, the shopping and the day
  // are all measured against, and the food stage already carries a comment
  // about the confusion of two headcounts appearing near each other. Telling
  // the story in the order the plan was actually derived is what makes "all of
  // this came straight from your answers" legible rather than merely true.
  // === GUESTS (if meaningful) ===
  try {
    const guestCount = resolveGuestCount(event);
    if (guestCount > 0) {
      domains.push({
        type: 'guests',
        data: { guestCount, typical: guestCountNotice(event), rosterCount: (event.guests || []).filter(g => g && String(g.name || '').trim()).length, rsvpCount: guestTally(event).coming || 0 }
      });
    }
  } catch {}

  // === LODGING (destination only — and BEFORE food, because it gates food) ===
  // The reveal named food, shopping, guests, budget and vendors but never
  // lodging, so on a destination event the one decision that blocks the food
  // plan was the one the reveal skipped. dest_lodging declares
  // blocks:['vendors','food'] (playbooks/index.js) and phaseProgress ranks the
  // lodging axis at priority 4 — above location and food. Ordering here mirrors
  // that: whoever reads the reveal top-to-bottom meets the first domino first.
  try {
    if (event && event.isDestination === true) {
      let chosen = null;
      try { chosen = (lodgingIntel(event) || {}).chosen || null; } catch { /* intel is best-effort */ }
      domains.push({
        type: 'lodging',
        data: {
          stayLabel: String((chosen && chosen.label) || '').trim(),
          // The dates when they exist; the host's own stated count when they
          // cannot (a month with no day — "nov 2027 … 5 nights"). Never both:
          // spanNights wins wherever it can answer, so there is one number.
          nights: spanNights(event) || Number(event.statedNights) || 0,
          // true | false | null — null is NOT TOLD, and stays null here.
          kitchen: lodgingKitchen(event),
          // a plan for two says "you", not "everyone" (lib/stayWords)
          pair: isPairEvent(event),
          // booked, not merely picked: decides done vs open (the stage's `state`)
          held: lodgingIsHeld(event)
        }
      });
    }
  } catch {}

  // === FOOD ===
  try {
    const fp = playbookFoodPlan(event, foodPP);
    if (fp && fp.itemCount > 0) {
      domains.push({
        type: 'food',
        // guestCount = the host's headcount (the truth). planFor = what the plan
        // BUYS for (sizingGuests' plan-to ceiling). Both ride along so the stage
        // can state the first and explain the second — see buildDomainStage.food.
        data: {
          fp,
          guestCount: resolveGuestCount(event),
          planFor: Number(fp.guests) || 0,
          spanNote: foodSpanText(event)
        }
      });
    }
  } catch {}

  // === SHOPPING ===
  try {
    const fp = playbookFoodPlan(event, foodPP);
    if (fp && fp.list && fp.list.length > 0) {
      domains.push({
        type: 'shopping',
        // `shoppingCount`, not `itemCount` — the shopping stage describes the
        // LIST, and itemCount is food only. This stage told a host "4 items,
        // ready to check off" about an eight-row list, on the screen that
        // closes with "nothing made up". The engine answers the question once
        // now; see playbookFoodPlan#shoppingCount for why itemCount stayed as
        // it was rather than being widened under its four other consumers.
        data: { fp, itemCount: fp.shoppingCount, spanNote: foodSpanText(event) }
      });
    }
  } catch {}

  // === THE DAY — LAST OF THE PLANNING BEATS, because it is assembled FROM
  // them. Driven 2026-08-05: the day used to open the reveal, promising 11
  // moments before the count, the stay and the food that shape them had been
  // named. Revealed here it reads as the culmination of her answers rather
  // than a flourish that arrives ahead of its own inputs.
  // === TIMELINE ===
  try {
    const ros = effectiveRos(event) || [];
    if (ros.length > 0) {
      domains.push({
        type: 'timeline',
        data: { cueCount: ros.length, ros }
      });
    }
  } catch {}

  // === BUDGET (if set) ===
  // THE GATE AND THE PRINTER USED DIFFERENT FACTS (measured 2026-09-18). The gate
  // here admitted the card on `rows sum > 0 || totalBudget > 0` — then packed only
  // `totalBudget` into `data`, dropping the very rows sum that had just qualified
  // it. Downstream, `$${Number(data.totalBudget) || 0}` turned undefined into 0,
  // so the SHIPPED demo wedding — $18,900 across six rows, no totalBudget field —
  // rendered "$0 allocated across 6 categories. Budget is set and live."
  //
  // A wrong dollar figure and a false readiness claim in the same sentence, on the
  // surface whose entire job is to earn the host's trust. One accessor now answers
  // both, and the BASIS travels with the number so the copy can say which fact it
  // is standing on instead of implying one it does not have.
  try {
    const b = budgetFor(event);
    if (b.isSet) {
      domains.push({
        type: 'budget',
        data: {
          totalBudget: b.total,
          budgetBasis: b.basis,
          hostSetTotal: b.hostSetTotal,
          categories: event.budget || [],
        },
      });
    }
  } catch {}

  // === VENDORS (if any named) ===
  try {
    const namedVendors = (event.vendors || []).filter(v => v && (String(v.name || '').trim() || String(v.category || '').trim()));
    if (namedVendors.length > 0) {
      domains.push({
        type: 'vendors',
        data: { vendorCount: namedVendors.length, vendors: namedVendors }
      });
    }
  } catch {}

  return domains;
}

function buildDomainStage(domain) {
  const stageMeta = {
    timeline: {
      icon: 'calendar',
      title: 'Building Your Day',
      buildWhat: (data) => `${data.cueCount} moments, hour by hour.`,
      buildWhy: (data) => 'Your timeline is ready to fill—every moment can be adjusted as plans crystallize.',
      status: 'Ready to fill',
      state: 'open'
    },
    lodging: {
      icon: 'home',
      title: (data) => stayWords(data.pair).stage,
      // Never guesses a stay and never invents a night count: an unpicked stay
      // says so. The span is the host's own dates, not an assumption.
      buildWhat: (data) => {
        const n = Number(data.nights) || 0;
        const nightsPhrase = n > 0 ? `${n} night${n === 1 ? '' : 's'}` : '';
        if (data.stayLabel) return nightsPhrase ? `${data.stayLabel} · ${nightsPhrase}.` : `${data.stayLabel}.`;
        return nightsPhrase ? `Not picked yet · ${nightsPhrase} to cover.` : 'Not picked yet.';
      },
      // The kitchen fact is WHY this sorts first: it decides whether a shopping
      // list is the main artifact or meaningless (lodging→food audit,
      // 2026-08-03). null means the host genuinely has not been asked — that
      // reads as the open question it is, not as a hotel.
      buildWhy: (data) => {
        if (data.kitchen === true) return 'A kitchen means the food plan is a grocery run, not reservations.';
        if (data.kitchen === false) return 'No kitchen means the food plan is reservations, not a grocery run.';
        return stayWords(data.pair).why;
      },
      status: (data) => (data.stayLabel ? 'Ready' : 'Awaiting Decision'),
      // A pick is not a booking (lodgingIsHeld): only a held stay is done (even with no pick on file); a picked, unbooked one is still open.
      state: (data) => (data.held ? 'done' : (data.stayLabel ? 'open' : 'needs'))
    },
    food: {
      icon: 'cloche',
      title: 'Sizing the Food & Drink',
      // ONE HEADCOUNT, AND THE OVERAGE NAMED AS AN ESTIMATE (frames 16-17 audit,
      // driven 2026-07-29; host rulings "single points of truth" then "keep the
      // derivation for the overage, just be consistent so they understand what
      // is an estimate").
      // This used to print the food plan's internal planned-for figure as if it
      // were the headcount, so on "45 people" the stage read "6 items for 47
      // guests" three lines above Guest Planning's "45 guests" — two headcounts,
      // no way to tell which was theirs, on the screen that promises "nothing
      // made up".
      // The 47 is real and worth keeping: sizingGuests' plan-to ceiling, what to
      // BUY so the host doesn't run short. It is just not a headcount. So the
      // headline states the ONE headcount, and the line beneath names the
      // overage in its own words, marked as the estimate it is.
      buildWhat: (data) => `${data.fp.itemCount} item${data.fp.itemCount === 1 ? '' : 's'} for ${data.guestCount} guests.`,
      // Across a multi-day span that item count sizes ONE gathering, not the
      // trip (foodSpan.js). The scope is stated rather than the quantities
      // silently multiplied — nobody has researched the multi-day meal model.
      buildWhy: (data) => {
        const base = data.planFor > data.guestCount
          ? `Draft menu to review. Quantities are an estimate — sized for about ${data.planFor} so you don't run short if more show up. Choose sourcing next.`
          : 'Draft menu to review. Quantities are an estimate — they scale with your head count. Choose sourcing next.';
        return data.spanNote ? `${base} ${data.spanNote}` : base;
      },
      status: 'Ready to fill',
      state: 'open'
    },
    shopping: {
      icon: 'store',
      title: 'Writing Your Shopping List',
      buildWhat: (data) => `${data.itemCount} item${data.itemCount === 1 ? '' : 's'}, ready to check off.`,
      // Same rule as the food stage: a price the host hasn't paid yet is an
      // ESTIMATE, and this screen says so rather than implying a looked-up
      // figure. "mapped to a store and price" read as precision it doesn't have.
      // When we KNOW there is no kitchen, a grocery list is not the artifact
      // for the stay — say so instead of presenting it as the plan. Untold
      // stays untold (foodSpan.js).
      buildWhy: (data) => {
        const base = 'Every ingredient mapped to a store, with an estimated price. Check items off as you shop.';
        return data.spanNote ? `${base} ${data.spanNote}` : base;
      },
      status: 'Ready',
      state: 'open'
    },
    guests: {
      icon: 'people',
      title: 'Guest Planning',
      buildWhat: (data) => `${data.guestCount} guest${data.guestCount === 1 ? '' : 's'}${data.typical ? ' (typical)' : ''}${data.rsvpCount > 0 ? `, ${data.rsvpCount} confirmed` : ''}.`,
      buildWhy: (data) => data.typical || (data.rosterCount > 0
        ? `${data.rosterCount} guest name${data.rosterCount === 1 ? '' : 's'} recorded. Add names and record replies in your guest list.`
        : 'Headcount recorded; no guest names added yet. Add names and record replies in your guest list.'),
      status: 'In progress',
      state: 'needs'
    },
    budget: {
      icon: 'wallet',
      title: 'Budget',
      // "across 0 categories" read as broken (host 2026-07-27) — when no
      // categories exist yet, say the honest simpler thing instead.
      //
      // 2026-09-18: and the number is the accessor's, not a bare `totalBudget`
      // coerced through `|| 0`. That coercion is how a $18,900 plan printed $0.
      // The word ALLOCATED is also now earned rather than assumed: money spread
      // across rows IS allocated; one overall figure with no rows is not.
      buildWhat: (data) => {
        const n = (Number(data.totalBudget) || 0).toLocaleString();
        if (!data.categories.length) return `$${n} set — ready to allocate.`;
        return data.budgetBasis === 'rows'
          ? `$${n} allocated across ${data.categories.length} categories.`
          : `$${n} set, allocated across ${data.categories.length} categories.`;
      },
      // A budget assembled from rows is real money the host planned, but they
      // have named no ceiling — so "set and live" would be claiming a fact they
      // never gave us. Say what is true of each shape.
      buildWhy: (data) => (data.budgetBasis === 'rows'
        ? 'Your categories add up — set an overall number whenever you want a ceiling to track against.'
        : 'Budget recorded. Log payments as you make them.'),
      status: 'Ready',
      state: 'done'
    },
    vendors: {
      icon: 'briefcase',
      title: 'Vendors',
      buildWhat: (data) => `${data.vendorCount} vendor role${data.vendorCount === 1 ? '' : 's'} recorded.`,
      buildWhy: (data) => 'Review each role and its booking status. Considering does not mean booked.',
      status: 'Ready to confirm',
      state: 'needs'
    }
  };

  const meta = stageMeta[domain.type];
  if (!meta) return null;

  return {
    key: domain.type,
    icon: meta.icon,
    title: typeof meta.title === 'function' ? meta.title(domain.data) : meta.title,
    what: meta.buildWhat(domain.data),
    why: meta.buildWhy(domain.data),
    // Most stages carry a fixed status; lodging's depends on whether a stay is
    // actually picked, so a function is allowed here.
    status: typeof meta.status === 'function' ? meta.status(domain.data) : meta.status,
    state: typeof meta.state === 'function' ? meta.state(domain.data) : meta.state,
    nextDecision: null,
    sourceEngines: ['Playbook Engine'],
    confidenceLabel: 'Assembled',
    mark: 'ready'
  };
}

// ─── Tier 4: Risk Preview ─────────────────────────────────────────────────
function deriveTopRisks(event, eventIdentity) {
  const risks = [];

  if (!eventIdentity) return [];

  // RULE: Compound events often have ceremony/celebration confusion
  // A RISK THAT RE-ASKS WHAT SHE SET (Wanda audit P1-15, 11/22/2026): the
  // mitigation asked for a dress code the event already holds. It now names
  // only what is still open, and stands down when nothing is.
  // A trip has no invite to tell anyone which it is: the formal-or-party risk is a gathering's, not a trip's (lib/tripCopy).
  if (eventIdentity.isCompound && !tripKind(event)) {
    const dressSet = typeof event.dressCode === 'string' ? !!event.dressCode.trim() : !!event.dressCode;
    const timingSettled = !!event.ceremonyTiming || officialCeremonyAnswer(event) === 'separate';
    const open = [!dressSet ? 'dress code' : null, !timingSettled ? 'timing' : null].filter(Boolean);
    if (open.length) {
      risks.push({
        type: 'compound-confusion',
        severity: 'medium',
        // Host words (cohesion G #25, owner 11/24/2026): what guests may not
        // know, and the one thing that tells them.
        description: 'Guests may not know if this is a formal ceremony or a party.',
        mitigation: open.length === 2 ? 'Say which it is on the invite: the dress code, and when the ceremony part starts.'
          : open[0] === 'dress code' ? 'Say which it is on the invite: the dress code.' : 'Say which it is on the invite: when the ceremony part starts.'
      });
    }
  }

  // RULE: Outdoor + ceremony = weather
  if (eventIdentity.ceremonyComponents && eventIdentity.ceremonyComponents.includes('formal-salute')) {
    const daysUntil = daysToEvent(event.date);

    if (daysUntil !== null && daysUntil > 0 && daysUntil <= 30 && !event.indoorVenue) {
      risks.push({
        type: 'weather-ceremony',
        severity: 'medium',
        description: 'Outdoor ceremony + formal dress code = weather is not a small risk.',
        mitigation: 'Plan contingency now: indoor backup, tent rental, etc.'
      });
    }
  }

  // RULE: Large guest count + limited timeline
  const guestCount = guestCountFor(event).count || 0;
  const daysUntil = daysToEvent(event.date);

  if (guestCount > 100 && daysUntil !== null && daysUntil < 30) {
    risks.push({
      type: 'compression',
      severity: 'high',
      description: `${guestCount} guests in ${daysUntil} days is tight. Vendors book fast.`,
      mitigation: 'Confirm top vendors (venue, catering, photography) this week.'
    });
  }

  // Return top 1–3 by severity
  return risks.sort((a, b) => (b.severity === 'high' ? 1 : 0) - (a.severity === 'high' ? 1 : 0)).slice(0, 3);
}

function buildRiskStage(topRisks) {
  if (!topRisks || topRisks.length === 0) return null;

  const riskExplanations = topRisks.map(r => r.description).join(' And: ');
  const mitigations = topRisks.map(r => r.mitigation).join(' Also: ');

  return {
    key: 'risks',
    icon: 'alert',
    title: 'Watch Out',
    what: riskExplanations,
    why: 'These aren\'t fears — they\'re patterns I see in events like yours.',
    status: 'Needs Research',
    state: 'needs',
    nextDecision: mitigations,
    sourceEngines: ['Risk Engine', 'Event Identity'],
    confidenceLabel: 'Worth planning for',
    mark: 'caution'
  };
}

// ─── Main Orchestrator ─────────────────────────────────────────────────────
export function buildAssembleRevealStages(event, eventIdentity, profile, foodPP) {
  if (!event) return [];

  const stages = [];

  // Tier 1: Identity (always first)
  try {
    const identityStage = buildIdentityStage(event, eventIdentity, null);
    if (identityStage) stages.push(identityStage);
  } catch (e) {
    console.error('[Reveal] Identity stage error:', e);
  }

  // Tier 2: Decision Blockers
  try {
    const blockers = deriveDecisionBlockers(event, eventIdentity);
    blockers.forEach(b => {
      const blockerStage = buildBlockerStage(b);
      if (blockerStage) stages.push(blockerStage);
    });
  } catch (e) {
    console.error('[Reveal] Blocker stages error:', e);
  }

  // Tier 3: Planning Domains
  try {
    const domains = assemblePlanningDomains(event, profile, foodPP);
    domains.forEach(d => {
      const domainStage = buildDomainStage(d);
      if (domainStage) stages.push(domainStage);
    });
  } catch (e) {
    console.error('[Reveal] Domain stages error:', e);
  }

  // Tier 4: Risk Preview
  try {
    const topRisks = deriveTopRisks(event, eventIdentity);
    const riskStage = buildRiskStage(topRisks);
    if (riskStage) stages.push(riskStage);
  } catch (e) {
    console.error('[Reveal] Risk stage error:', e);
  }

  return stages.filter(Boolean);
}

// POP-1 continuity: the ongoing (post-Reveal) view of unresolved decision
// blockers. Pure composition of two existing functions — ctx.decisionBlockers
// (already filtered through event.decisionBlockerStatus by
// buildExperienceContext, so acknowledged/dismissed blockers never appear,
// exactly matching Reveal's behavior) mapped through buildBlockerStage (the
// same title/what/nextDecision/route copy Reveal renders). Not a new engine:
// no derivation, no state, no new copy.
export function unresolvedBlockerStages(ctx) {
  const blockers = (ctx && Array.isArray(ctx.decisionBlockers)) ? ctx.decisionBlockers : [];
  return blockers.map(b => { try { return buildBlockerStage(b); } catch { return null; } }).filter(Boolean);
}

// Export for testing
export {
  buildIdentityStage,
  deriveDecisionBlockers,
  buildBlockerStage,
  assemblePlanningDomains,
  buildDomainStage,
  deriveTopRisks,
  buildRiskStage
};
