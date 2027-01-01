// ─── phaseProgress — PHASE-PROGRESS-GRADIENT-1 ────────────────────────────────
//
// The header progress bar means ONE thing: readiness for the CURRENT EVENT
// PHASE — never "how done the event is", never a score, never a percent with
// a dishonest denominator.
//   pre_event  · "Planning readiness"  — applicable essentials only
//   live_event · "Event flow"          — the day's cues, not stale planning
//   post_event · "Wrap-up"             — closeout only, planning gaps retired
//   unknown    · "Planning setup"      — no date, no faked phase
// DENOMINATOR HONESTY (test-locked): an essential counts only when the host
// chose that workflow — count-only guests never count RSVP replies, vendorless
// events never count vendor readiness, indoor events never count a rain plan,
// context nudges never count at all. Optional goods (budget target, named
// moment) count only once they exist — they can raise the handled count but
// never manufacture a gap.
// GOAL-GRADIENT: at most ONE cue — the nearest meaningful finishable step,
// source-backed, routed to its exact fix, matching the phase. Hidden when
// nothing actionable is near. It never touches green-dot logic.
//
// Thin composition over existing single sources (guestCountResolved, weather
// readers, dayBefore-style vendor gaps, playbook plans) — not a new engine.

import { mourningPlan } from './mourningPlans';
import { rowMin } from './dayAlerts';
import { playbookFoodPlan, playbookCapacity, guestCountResolved, effectiveRos, openFoodChoices, menuChoicesTally, getPlaybook, isPairEvent, isAllergyDecision, menuCallsIn, whoCooksCallId } from './playbooks';
import { stayWords } from './stayWords';
import { workWords } from './partPath';
import { rainPlanStatus } from './weather';
import { placeIsOutdoors, OUTDOOR_TYPE } from './placeIntelligence';
import { spanNights, daysUntil, spanEnd, getToday, localISO } from './dates';
import { allergyAsk } from './knownFacts';
import { eventLocationStatus } from './locationAssist';
import { venueFor } from './venueFor';
import { VENUE_HOLD_ID } from './venuePark';
import { ASK_KINDS } from './heroAsk';
import { foodCallQuestion } from './decisionND';
import { isHeld } from './litPick';
import { linesLeftToBuy } from './itemCounts';
import { buildCrabPlan } from './crabPlan';
import { isVendorSettled, isVendorNamed } from './workstreams';
import { cateringDriftVendor } from './confirmedCovers';
import { chosenCatererUnbooked } from './vendorPlan';
import { vendorIsCommitted, vendorBalance } from './vendorMoney';
import { hostSpending } from './hostSpending';
import { expectedHeadroom } from './budgetCopy';
import { taskLeadDays, taskDueInDays } from './taskLead';
import { timelineStepResolved, stepIsDone } from './taskEngine';
import { declaredStepFor } from './stepTarget';
import { budgetFor } from './budgetFor';
import { suggestedBudget } from './budgetChoices';
import { startTimeIsConfirmed } from './startTime';
import { lodgingIsHeld, lodgingAsk } from './lodgingIntel';
import { SURFACES } from './surfaceRegistry';
import { planPartsLine } from './planProgress';
import { doneOf } from './cueDone';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const daysTo = (dateStr, now) => {
  return daysUntil(dateStr, now);
};

// `prices` (optional): the regional food-price context the host's money sheet
// prices her lines at — { priceFactor, itemFactors } from lib/foodPrices. The
// Budget part's "known costs" must be the same number the sheet prints
// (hero-clears sweep, 11/20/2026); absent, the national baseline, as before.
export function deriveEventPhaseProgress(event, now = new Date(), prices = null) {
  const ev = event || {};
  const d = daysTo(ev.date, now);
  const dEnd = daysTo(spanEnd(ev), now); // = d for single-day events

  // ── Phase ───────────────────────────────────────────────────────────────────
  // Span-aware (R1, 2026-07-26): live holds from the first day THROUGH the last
  // day (endDate) — day 2 of a 3-day event is live_event, not post_event.
  const phase = d == null ? 'unknown' : d > 0 ? 'pre_event' : dEnd >= 0 ? 'live_event' : 'post_event';

  if (phase === 'live_event') return liveProgress(ev, now);
  if (phase === 'post_event') return postProgress(ev);
  return preProgress(ev, phase, d, now, prices);
}

// ── Pre-event (and unknown-date) — applicable essentials only ─────────────────
// The playbook's own earliest lead for the rain plan, in days, or null: a
// tent / canopy / rentals vendor's `when`, or a step that names the rain plan.
const RAIN_GEAR_VENDOR = /\btent|canopy|rental/i;
const RAIN_PLAN_STEP = /\brain (?:plan|backup)\b/i;
function rainLeadDays(type) {
  let pb = null;
  try { pb = getPlaybook(type); } catch (_e) { pb = null; }
  if (!pb) return null;
  const leads = [];
  const lead = (when) => { const m = /^T-(\d+)d$/.exec(String(when || '').trim()); if (m) leads.push(Number(m[1])); };
  for (const v of pb.vendors || []) if (v && RAIN_GEAR_VENDOR.test(String(v.category || ''))) lead(v.when);
  for (const t of pb.tasks || []) if (t && RAIN_PLAN_STEP.test(String(t.label || ''))) lead(t.when);
  return leads.length ? Math.max(...leads) : null;
}

function preProgress(ev, phase, daysOut, now = new Date(), prices = null) {
  const noDate = phase === 'unknown';
  const items = [];
  // WAVE-6 (2026-07-15): `extra` lets an item name the RECORDS it summarizes
  // (records: [...ids]) — the food cue counts choice records the surface
  // registry's `decisions` raiser can ALSO raise individually, and eventPlan's
  // record-level dedup needs the ids, not just the count, to drop the summary's
  // claim to exactly the records already raised. Additive: no reader breaks.
  // WHY IT IS OPEN (owner, 12/5/2026, "what decides handled"): an open part
  // carries `why` in `extra`, a few words read from the same facts as its
  // verdict ("2 menu choices left", "16 to buy", "$738 over"). A handled part
  // carries none. Every viewport's reasons list reads it here, nowhere else.
  const add = (id, applies, handled, cueLabel, route, priority, extra) => {
    if (!applies) return;
    const { why, ...rest } = extra || {};
    items.push({ id, handled: !!handled, cueLabel, route, priority, ...rest, why: handled ? null : (why || null) });
  };

  // ── DATE & TIME — ONE area (host directive 2026-07-14) ──────────────────────
  // The day and the hour are both "when", and counting them as two separate areas
  // padded the scoreboard (a host reads "5 of 7" and rightly asks why "when" is two
  // of them). They are now one area, "Date & time", handled only when BOTH the date
  // is set AND the start time is confirmed. The gap still surfaces its own action in
  // the queue — the cue below is "Add the event date" until there's a date, then
  // "Set the start time" — and that action still routes to the editor that drives the
  // run of show and the vendor briefs. Merged for the COUNT; not lost from the queue.
  const _hasDate = !!String(ev.date || '').trim();
  const _timeOk = (() => { try { return startTimeIsConfirmed(ev); } catch (_e) { return false; } })();
  // Priority splits by which half is open: a MISSING DATE is the #1 foundation (everything
  // counts back from it, priority 1); a merely-unconfirmed start time is a real but low-stakes
  // gap (priority 9, same as when it was its own area — it surfaces without crowding the venue,
  // the food or the guest count).
  // MULTI-DAY HONESTY (2026-08-21 spine audit): on a five-day event the cue
  // read "Set the start time", singular — one clock claimed for the whole
  // span. The architecture is actually right (startTime anchors DAY 1;
  // programmeDays derives later days from their own first beat), so the fix
  // is the COPY saying what the clock really governs.
  const _multiDay = (() => { try { return spanNights(ev) >= 1; } catch (_e) { return false; } })();
  // THE DAYS ARE OWED (owner report 11/21/2026): her sentence meant more than
  // one day and did not say which ("a long weekend", "July 4th weekend", a trip
  // with only a start — `datesToConfirm`). Ask for the range: a known start is
  // asked as From – To too, never as "the last day" alone (owner 11/22/2026,
  // "Host should be asked for ranges not last day"). Cleared by lib/eventDates
  // the moment she gives either answer.
  const _owed = !!ev.datesToConfirm;
  add('datetime', true, _hasDate && _timeOk && !_owed,
    _owed ? 'Which dates? From – to'
      : !_hasDate ? 'Add the event date to time the plan'
      : String(ev.startTime || '').trim()
        ? (_multiDay ? 'Confirm the first day’s start time' : 'Confirm the start time')
        : (_multiDay ? 'Set the first day’s start time' : 'Set the start time'),
    (!_hasDate || _owed) ? { tab: 'Event Details', focusField: 'event-date' } : { tab: 'Event Details', focusField: 'event-start' },
    !_hasDate ? 1 : _owed ? 2 : 9,
    // The declared ask kind (six root causes, cause 1, part 2): the hero reads
    // this, never the cue's words. The day (or the days owed), else the hour.
    { askKind: (!_hasDate || _owed) ? 'date' : 'start-time',
      why: _owed ? 'Dates not picked yet' : !_hasDate ? 'No date yet' : String(ev.startTime || '').trim() ? 'Start time not confirmed' : 'No start time yet' });
  // Location essential uses the ONE shared reader (eventLocationStatus) — an
  // at-home host with their city on file has a location (weather and shopping
  // already run off it); only a truly missing location is a readiness gap.
  // (Todd's report: home-hosted event was nagged 'Add the location' while the
  // app was simultaneously using Atlanta, GA for its own features.)
  // A MISSING LOCATION IS A FOUNDATION, NOT A MID-LIST CHORE (live drive,
  // 2026-08-03). At a flat 5 it sat BELOW the lodging axis (4), so the hero
  // asked "Add the location." directly above a cue for "Sort where everyone
  // stays" -- two different asks on one screen, and the louder one impossible:
  // you cannot search Airbnb, Vrbo or hotels without a place, which is exactly
  // what lodgingSearchBlocked says. Promoting the GAP (rather than demoting
  // lodging) is the honest shape: the town also gates weather and shopping, and
  // it leaves lodging's "rooms sell out, menus do not" ranking over food intact.
  // ── THE BOARD SPLIT THIS FACT IN TWO (ruling 2026-08-14) ───────────────────
  // docs/audits/2026-08-14_VENUE_READER_BOARD_RULING.md
  //
  // One row could not answer two questions, and shipped a screen that said both
  // answers at once: the chip read "Venue — handled" off a town while a card
  // below it read "Not set yet" over an empty venue input.
  //
  //   the TOWN    unblocks the TRAVEL layer     — weather, shopping, lodging search
  //   the ADDRESS unblocks the PRODUCTION layer — COI (a certificate names the
  //               venue as additional insured), the dock and load-in window,
  //               final rental counts and spec, power and kitchen, run-of-show
  //               timing, transport — and every signature and deposit
  //
  // TWO FACTS, NOT THREE VALUES OF ONE, because they REGRESS INDEPENDENTLY:
  // when a venue falls through the address goes null while the town stays
  // committed, and an enum cannot tell "never had one" from "just lost one".
  const _locStatus = eventLocationStatus(ev);
  const _locationMissing = _locStatus === 'missing';
  // The town. Unchanged in meaning — including the at-home carve-out and the
  // 2026-08-03 promotion to 3 when missing, both reasoned above.
  // At home her place is set; what is missing is the town, so that is the ask
  // (live 11/23/2026: "Add the location." sat over "Your town — The place is set.").
  const _atHome = venueFor(ev).isHome;
  add('location', true, !_locationMissing, _atHome ? ASK_KINDS.town.replace(/\.$/, '') : 'Add the location',
    { tab: 'Event Details', focusField: 'event-venue' }, _locationMissing ? 3 : 5,
    { askKind: _atHome ? 'town' : 'location', why: _atHome ? 'No town yet' : 'No place yet' });
  // The address. APPLIES ONLY ONCE THERE IS A TOWN — otherwise it and the row
  // above would both fire on a blank event, which is two asks for one thing and
  // the duplicate surface this product forbids. `venue_only` counts as settled:
  // a named venue IS the address for this purpose (`full_address` merely adds
  // the street line), and demanding more would re-open the nag this file's own
  // comment block records.
  //
  // PRIORITY 3 — AHEAD OF LODGING (4), BEHIND NOTHING ELSE. The event seats were
  // unanimous that an unsigned venue is FIRST IN ORDER, NOT ON FIRE: rooms
  // booked against a town can land forty minutes from the eventual site and are
  // rarely refundable, so it must outrank lodging — but a permanent red gate
  // ten months out is noise a host learns to ignore before it is ever true.
  // Order carries this, not severity. (Severity escalates on the countdown; see
  // assembleRevealEngines.)
  // ONE FACT WITH THE PLACE SHEET (six root causes, cause 3; FINDINGS P2,
  // D-09): "Venue address: handled" sat over Space's "Add your street address
  // so guests know exactly where to go" because this row counted a home's
  // name as its address. It reads venueFor's `findable` now, the verdict the
  // Guest arrival row and the outward guard read: at home only a street
  // counts; elsewhere a named place is its address, as before.
  const _vf = venueFor(ev);
  const _addressSigned = _vf.findable;
  // AT HOME THE STREET IS NOT ASKED AGAIN ON THE BOARD (owner, render 11,
  // 11/24/2026): the one address ask takes a street, a city or a ZIP, and
  // when only a city or ZIP is on record the street is asked once more when
  // the invite goes out (lib/outwardReady), not here. Was: asked here once the
  // town was in ("Add your street address").
  add('venueaddress', !_locationMissing && !_vf.isHome, _addressSigned,
    _vf.isHome ? 'Add your street address' : 'Name the venue',
    { tab: 'Event Details', focusField: 'event-venue' }, 3,
    // Away from home the place is asked for as the location; at home the cue's
    // own words ("Add your street address") are the ask.
    _vf.isHome ? { why: 'No street yet' } : { askKind: 'location', decisionId: VENUE_HOLD_ID, why: 'Venue not named yet' });
  const gc = (() => { try { return guestCountResolved(ev); } catch { return { resolved: false }; } })();
  // A real named guest list — even with replies still pending — IS the host
  // having set a count: it's a real floor number, informative on its own.
  // guestCountResolved()'s stricter "zero pending RSVPs" bar is correct for
  // ITS purpose (finalizing food/seating quantities) but was leaking into
  // this essential too, leaving "Set the guest count" open indefinitely
  // right after a host chose "By guest list" and named real people — the
  // one moment they'd already taken real, visible action.
  const hasCount = num(ev.guestCount) > 0 || num(ev.guestEstimate) > 0 || gc.resolved
    || (Array.isArray(ev.guests) && ev.guests.length > 0);
  // THE GUESTS PART IS NOT HANDLED WHILE ITS OWN ASKS ARE OPEN (audit R3, F-R3-2, owner 12/15/2026). A count made the part handled, and
  // the two asks that live in it (who sits where, the reply nudge) never reached this ledger, so the strip said "8 of 8" over "Seat
  // your guests." The ledger now reads the SAME surface raisers the hero's queue reads; it keeps no second rule for either ask.
  let guestsOpen = null;
  for (const id of ['seating', 'rsvpchase']) {
    if (guestsOpen) break;
    const sf = SURFACES.find((x) => x && x.id === id);
    try { guestsOpen = ((sf && sf.raise(ev)) || [])[0] || null; } catch { guestsOpen = null; }
  }
  if (hasCount && guestsOpen) add('headcount', true, false, String(guestsOpen.ask || guestsOpen.title || 'Open guests').replace(/\.$/, ''), guestsOpen.route, 8, { raisedBy: guestsOpen.key || 'surface', why: guestsOpen.title || guestsOpen.ask });  // raisedBy: the surface already raises this ask, so eventPlan adds no second row for it
  else add('headcount', true, hasCount, 'Set the guest count', { tab: 'Guests', focusField: 'guests-entry' }, 8, { askKind: 'guests', why: 'No count yet' });

  // Time-independent essentials below are skipped for no-date events only when
  // they are time-dependent (shopping urgency); decisions still count.
  let plan = null; try { plan = playbookFoodPlan(ev); } catch { plan = null; }
  const usesFood = !!(plan && Array.isArray(plan.list) && plan.list.length);
  // ROW-LEVEL CTA RULE (Todd, 2026-07-07): no cue lands on a tab, screen, or
  // plan-section top — every route targets the exact row/field of the next
  // action. Dietary → the allergies & diets gate card; shopping → the FIRST
  // unbought line (foodFocus expands the spread + group and highlights it).
  // FOOD — the label and the predicate must describe the same thing.
  // This area is called "Food", but `handled` was ONLY `plan.dietaryResolved` — so a
  // host who had noted allergies but never decided what they were serving read as
  // Food ✓. The label said food; the bar said dietary.
  // The app already knows the difference: the food sheet itself renders "3 decisions
  // open" for menu picks the host hasn't made (a choice falls back to a DEFAULT for
  // rendering, but `event.foodChoices[id]` is what the host actually chose). Food is
  // handled when the menu decisions are made AND the dietary question is answered.
  // The cue below asks the ALLERGIES; the diets are a menu call of their own (openChoices), so only the allergies' own word closes it (12/22/2026).
  const dietaryDone = !!(plan && plan.allergiesResolved);
  // THE DIETARY QUESTION IS ANSWERED SOMEWHERE ELSE (2026-08-07).
  // Found by sweeping 12 event types x 12 horizons and comparing the hero's cue
  // against the decision board: on babyShower, bridalShower and dinnerParty, at
  // EVERY horizon, the cue named `dietary` as an open choice while the board had
  // that exact row LOCKED, because: "Collected".
  //
  // Both were reading the truth; the cue was reading the wrong field. Whether
  // dietary is settled is `plan.dietaryResolved` — the host noted allergies, or
  // a guest recorded a need, or there is no list to collect from. It is NOT
  // `foodChoices.dietary`, which nothing in that workflow ever writes. So for
  // the three playbooks that carry `dietary` as a food choice, the axis could not
  // complete: answer every real menu question and the hero still said "1 open"
  // forever, pointing at a question the rest of the app considered closed.
  //
  // This suppresses the ask ONLY when it is genuinely settled. dietaryResolved
  // is false for guestMode 'count' with nothing noted, and for a guest list
  // where nobody has recorded a need — both verified — so a host who really
  // does owe this answer is still asked for it.
  // ONE COUNT (Renna audit P0-12, 11/22/2026): the open calls and what the
  // board parks for later come from menuChoicesTally, which the Plan tab's
  // "Your choices" row reads too. A booked vendor that answers a choice closes
  // it there (openFoodChoices, 11/16/2026); the board owns the deferral rule
  // and is asked for it there (2026-08-07), never re-derived here. A board
  // failure counts every open call as due now.
  const menuTally = plan ? (() => { try { return menuChoicesTally(ev, plan, now); } catch (_e) { return null; } })() : null;
  const openChoices = plan
    ? (menuTally ? menuTally.open : (openFoodChoices(ev, plan) || []))
    : [];
  // A call the host put on hold (lib/litPick) is not asked now; it stays in `openChoices`, so food is still not claimed handled.
  const activeChoices = (menuTally ? menuTally.openNow : openChoices).filter((c) => !isHeld(ev, c.id));
  // `handled` deliberately still counts EVERY open choice. A parked decision is
  // not a made decision, and flipping food to ✓ at 90 days out because nothing
  // is due yet would be the opposite dishonesty — a green dot over an undecided
  // menu. Deferral changes what we ASK FOR NOW, never what we claim is settled.
  const foodHandled = openChoices.length === 0 && dietaryDone;
  // Cue precedence: active menu decisions first, then the dietary question
  // (always active — allergies do not wait for a window), then nothing. A null
  // cueLabel is how pickCue is told this axis has no ask right now; the item
  // stays in the denominator as unhandled, so the count remains honest.
  const foodCue =
    activeChoices.length > 0
      ? {
        // The call's own question is its one name (cohesion F2): the hero
        // asks the same reader, so this row and the NEXT pill cannot drift.
        // The question names a call that is NOT the allergy step while any other call is open: the allergy gate raises its own ask, and the
        // summary keeps the rest (CommandCenter's record-level dedup), so the words must be the rest's (12/22/2026).
        label: `${(() => { const q = foodCallQuestion(ev, (activeChoices.some((c) => !isAllergyDecision(c)) ? activeChoices.filter((c) => !isAllergyDecision(c)) : activeChoices).map((c) => c.id), now); return q ? q.replace(/\.+$/, '') : "Decide what you're serving"; })()} · ${activeChoices.length} open`,
        route: { tab: 'Planning', focusField: 'food-plan' },
        // WAVE-6: the exact choice records the "N open" count claims — the same
        // ids playbookDecisionBoard rows carry, so record-level dedup can
        // subtract the ones the decisions surface raises individually instead
        // of double-counting. Only the ACTIVE ids, matching the number shown.
        extra: { records: activeChoices.map((c) => c.id), askKind: 'menu',
          // When the Allergies call is the ONLY open call, this cue IS the allergy step and is keyed as it (ONE ALLERGY STEP): set aside here or
          // there, it is set aside in both.
          ...(activeChoices.length === 1 && isAllergyDecision(activeChoices[0]) ? { decision: 'allergies', editor: 'allergy' } : null) },
      }
      : !dietaryDone
        ? {
          label: 'Note food allergies on the plan',
          route: { tab: 'Planning', focusField: `fp-allergy-${ev.id}` },
          // Its own question, the one the allergy step asks (owner's iPad,
          // 11/21/2026): under the food domain the hero otherwise read
          // "Decide the menu." over a menu that was already decided.
          // ONE ALLERGY STEP (owner ruling 2, 11/21/2026): it IS the allergy
          // gate's debt ("Collect dietary restrictions & allergies"), so it
          // declares that record and every tier keys it 'decision:dietary' —
          // set aside here or there, it is set aside in both.
          extra: { ask: allergyAsk(ev), decision: 'allergies', editor: 'allergy' },
        }
        : { label: null, route: null, extra: null };
  // THE SHOP CLOCK, read once for both rows below (issue #100 D-11): the
  // playbook's own open shop step carries the lead. Only in the final week.
  const shopWeek = !noDate && daysOut != null && daysOut <= 7 && usesFood && hasCount;
  // THE CLOCK IS A DECLARED STEP (owner ruling 3c, 11/23/2026): a row carries
  // it when its step declares `shopClock` (or the row does, a hand-authored
  // sample). It was the row whose words said "shop"; the declarations were
  // derived once from that rule. Which steps should carry it is an owner call.
  const _shopClock = (t) => t.shopClock === true || ((() => { try { return declaredStepFor(ev, t); } catch (_e) { return null; } })() || {}).shopClock === true;
  const shopTask = shopWeek ? ((Array.isArray(ev.timeline) ? ev.timeline : [])
    .filter((t) => t && !stepIsDone(ev, t) && _shopClock(t))
    .map((t) => ({ t, lead: taskLeadDays(t) }))
    .filter((x) => x.lead != null)
    .sort((a, b) => a.lead - b.lead)[0] || null) : null;
  // DECIDE THE MENU BEFORE THE SHOP (owner, 11/18/2026, a live Friendsgiving 3
  // days out: "Why does the CTA go to shop and not plan first"). The shopping
  // list is built FROM these choices, so while any is open the shop's closing
  // window belongs to the decision: it is what has to happen before the shop
  // can. Shopping keeps its row and count, without the clock it cannot use yet.
  const menuGatesShop = !!shopTask && activeChoices.length > 0;
  // Every open call counts (handled's own rule), not only the ones due now.
  const approachId = (() => { try { return whoCooksCallId(ev.type); } catch (_e) { return null; } })(); // the menu step's own reader
  // Menu calls only, as the menu step counts them; with none, the reason names the call that is open, in that step's words.
  const menuLeft = menuCallsIn(openChoices, approachId).length;
  const foodWhy = menuLeft
    ? `${menuLeft} menu choice${menuLeft === 1 ? '' : 's'} left${dietaryDone ? '' : ' · diets'}`
    : !dietaryDone ? 'Diets not asked yet'
      : openChoices.some(isAllergyDecision) ? 'Allergies still open' : 'Cooking or potluck not decided';
  add('food', usesFood && hasCount, foodHandled,
    foodCue.label, foodCue.route, 6,
    { ...(foodCue.extra || {}), ...(menuGatesShop ? { leadDays: shopTask.lead, closingWindow: true } : null), why: foodWhy });

  // Shopping only becomes an essential inside the final week — a full cart in
  // month two is not a readiness gap.
  if (shopWeek) {
    // What the left-to-buy lines ARE decides the ask: all food → "Get the food.",
    // all supplies → "Get the supplies.", both → "Do the shopping." (12/9/2026).
    const shoppingAskKind = (items) => {
      const sup = items.filter((i) => i && i.group === 'Supplies').length;
      // Drinks are named as drinks (owner 12/11/2026 5:46): all drinks → "Get the drinks.",
      // food and drinks → "Get the food and drinks.".
      const dr = items.filter((i) => i && i.group === 'Drinks').length;
      if (sup === 0) return dr === 0 ? 'get-food' : dr === items.length ? 'get-drinks' : 'get-food-drinks';
      return sup === items.length ? 'get-supplies' : 'do-shopping';
    };
    const unboughtItems = linesLeftToBuy(plan, ev);
    const unbought = unboughtItems.length;
    // THE SHOP IS A CLOSING WINDOW (issue #100, D-11). This row reached the
    // ranker with no clock and no consequence, so two days out "Set your
    // budget." led a main shop due tomorrow. The playbook's own shop task
    // carries the lead; and the window does not reopen — you cannot shop for the
    // event after it — which is exactly what the 2026-09-23 closing-window
    // ruling says a raise must DECLARE rather than leave to inference. Only
    // while a shop task is still open; no task, no clock, no claim.
    // (The clock is read once, above the food row; see menuGatesShop.)
    add('shopping', true, unbought === 0, `Buy the remaining items · ${unbought} left`,
      unbought ? { tab: 'Planning', foodFocus: unboughtItems[0].id } : { tab: 'Planning', focusField: 'food-plan' }, 6,
      { ...(unbought ? { askKind: shoppingAskKind(unboughtItems) } : null), ...(unbought && shopTask && !menuGatesShop ? { leadDays: shopTask.lead, closingWindow: true } : null), why: `${unbought} to buy` });
  }

  // ── LODGING — destination events only ───────────────────────────────────────
  // The destination TIMELINE already carries the real work: call the visitors
  // bureau, confirm the room block, build the arrivals/departures grid, confirm
  // ground transport, send the getting-here note — 6 of 16 tasks on a Santa Fe
  // fixture. None of it reached this READINESS ledger, so "where is everyone
  // sleeping" could never become the next ask and never counted toward "N of M
  // plan parts handled". The app knew this was a destination event when it PRICED
  // it ("ranges run wider because guests are traveling in") and forgot it when
  // deciding what the host should do next. This is the wire, not new content.
  //
  // APPLIES only when the host actually said destination — never inferred from a
  // city, which is the venueCity-pollution trap. HANDLED only on a real stored
  // pick; an absent `lodging` is "not told", never a no.
  //
  // Priority 4 — above location (5) and food (6). Rooms sell out and a group rate
  // carries a deadline; a menu does not.
  // ── A PICK IS NOT A HOLD (2026-08-06, review board, event-pro seat) ───────
  // This read `ev.lodging.hotelName` alone. `stayFromPick` writes that field
  // from a PICK, so one press of "Make it the pick" marked the whole lodging
  // axis DONE — the command board read "sorted" with no rooms held, no booking
  // code and no group-rate cutoff on file. For a group stay that is the exact
  // wrong moment to go quiet: rooms sell out and the rate carries a deadline,
  // which is the very reason this axis outranks food.
  //
  // lodgingStage already had the correct test and disagreed with this line
  // about the same event. It is now one shared predicate (lodgingIsHeld), so
  // the surface and the readiness board cannot drift apart again.
  const _lodgingPicked = lodgingIsHeld(ev);
  // Stays at 4 throughout: it must keep outranking food ("rooms sell out, menus
  // do not"). What changes is that a MISSING location now outranks IT -- see the
  // location axis above.
  // `records` names the decision row this cue summarises — the same mechanism
  // the food cue uses. It exists here so the two surfaces can be CHECKED against
  // each other: an invariant test asserts that nothing this cue leads with may
  // sit on the board's horizon shelf. Without the link there was no way to state
  // the contradiction that shipped on 2026-08-06, where the hero led with
  // lodging while the board filed dest_lodging under "Comes up closer to the
  // date." See destinationOrderingContract / heroBoardAgreement.
  // NAME THE ACT (owner ruling, 11/20/2026): once a place is picked or planned,
  // the open ask is to BOOK it — "Sort where everyone stays" over a named pick
  // read as though nothing had been done.
  // Under a self-book plan the ask names how many guests still need a room.
  // lodgingAsk (lib/lodgingIntel) owns the wording for every surface.
  add('lodging', ev.isDestination === true, _lodgingPicked,
    lodgingAsk(ev, { pair: isPairEvent(ev) }) || stayWords(isPairEvent(ev)).ask,
    { tab: 'Travel', focusField: 'lodging' }, 4,
    // Its ask is its own words (cause 1, part 2): the title ladder asked
    // "Add who's coming." over "3 guests still need a room".
    { records: ['dest_lodging'], ask: (lodgingAsk(ev, { pair: isPairEvent(ev) }) || stayWords(isPairEvent(ev)).ask) + '.', why: 'Rooms not held yet' });

  // Vendors — only when the host uses vendors; first-undone routing.
  const vendors = (Array.isArray(ev.vendors) ? ev.vendors : []).filter(isVendorNamed);
  // A caterer the host chose to hire and has not booked is open here too, with
  // or without vendor rows — the same row the hero asks about (design batch 4).
  let caterer = null;
  try { caterer = chosenCatererUnbooked(ev); } catch (_e) { caterer = null; }
  if (caterer && !vendors.some(v => !isVendorSettled(v))) {
    add('vendors', true, false, `Book your ${String(caterer.category).toLowerCase()}`,
      caterer.vendorId ? { tab: 'Vendors', vendorId: caterer.vendorId } : { tab: 'Vendors' }, 7,
      { why: `${String(caterer.category).toLowerCase()} not booked` });
  } else if (vendors.length) {
    // POP-1C: canonical status predicate (was a regex that missed 'Deposit
    // Paid'); the unpaid-deposit guard stays as this surface's extra concern.
    // The area dot is "handled" ONLY when the vendor is fully locked in (same
    // predicate the "Confirm vendor" action uses) — "Deposit Paid" is one rung
    // short, so it reads as open (grey), never green-with-a-pending-confirm.
    // The deposit half now lives in lib/workstreams (isVendorSettled), so the
    // vendor sheet's hero reads the same bar (hero-clears sweep, 11/20/2026).
    const gap = vendors.find(v => !isVendorSettled(v));
    // Route even when handled — the chip is also review-navigation to the area,
    // not only a fix-the-gap link (host: every area chip should open its area).
    const unsettled = vendors.filter(v => !isVendorSettled(v)).length;
    // THE VENDORS PART IS NOT HANDLED WHILE ITS OWN ASKS ARE OPEN (re-score of 6322a30bf, F-R4-2): the strip said "9 of 9" over a vendor
    // conflict and over "Fix the catering count." The ledger reads the same raiser and the same drift rule the hero reads; no second rule.
    let vOpen = null;
    if (!gap) {
      try { const sf = SURFACES.find((x) => x && x.id === 'vendor-conflicts'); const c = ((sf && sf.raise(ev)) || [])[0]; if (c) vOpen = { label: String(c.ask || c.title).replace(/\.$/, ''), route: c.route, why: c.title || 'Vendors need untangling' }; } catch (_e) { vOpen = null; }
      if (!vOpen) { const cv = cateringDriftVendor(ev); if (cv) vOpen = { label: 'Fix the catering count', route: { tab: 'Vendors', vendorId: cv.id }, why: 'Catering count off' }; }
    }
    add('vendors', true, !gap && !vOpen, gap ? `Follow up with ${gap.name}` : vOpen ? vOpen.label : null, gap ? { tab: 'Vendors', vendorId: gap.id } : vOpen ? vOpen.route : { tab: 'Vendors' }, 7,
      { why: vOpen ? vOpen.why : `${unsettled} to confirm` });
  }

  // Rain plan — outdoor-relevant events only.
  // The host's indoors/outside answer wins; the type and venue guess only
  // fill in when she has not said (11/18/2026).
  const outdoor = ev.indoorOutdoor ? placeIsOutdoors(ev)
    : (OUTDOOR_TYPE.test(String(ev.type || '')) || (() => { try { return placeIsOutdoors(ev); } catch { return false; } })());
  if (outdoor && !noDate) {
    const rp = (() => { try { return rainPlanStatus(ev); } catch { return { hasPlan: false }; } })();
    // THE RAIN PART WAITS FOR ITS WINDOW (batch 11; audit 2 lane C P1-1). At
    // 300 days the 150-guest vineyard wedding led with "Add a rain backup."
    // The playbook says when the rain plan is due: a tent or rental booking's
    // lead, or the step that decides the rain plan (the wedding: rentals at
    // T-180d, "DECIDE the rain plan" at T-7d). Before the earliest such lead the
    // part still COUNTS (the denominator never moves on a clock), but ranks
    // after every other part instead of leading. No lead authored: unchanged.
    const lead = rainLeadDays(ev.type);
    const early = lead != null && daysOut != null && daysOut > lead;
    add('rain', true, rp.hasPlan, 'Add a rain backup', { tab: 'Event Details', focusField: 'rain-plan' }, early ? 10 : 5, { why: 'No backup yet' });
  }

  // Crab order — crab events with a plan started (CRAB-PRICING-1 handled state).
  try {
    if (ev.crabPlan) {
      const crab = buildCrabPlan(ev);
      if (crab.relevant && (crab.lines || []).length) add('crabs', true, crab.handled, 'Finish the crab order', { tab: 'Planning', focusField: 'crab-plan' }, 6, { why: 'Order not finished' });
    }
  } catch { /* skip */ }

  // Optional goods: count only once they EXIST (they never manufacture a gap).
  // BUDGET — SSOT #1 / R4. This was `add('budget', true, true, ...)`: handled was
  // the literal `true`, so once a host typed any number the Budget area could NEVER
  // be a gap again. It was either absent from the ledger or permanently green — it
  // could not report an overspend even in principle, and a green Budget dot sat on
  // events with thousands owed. Presence of a number is not control of the money.
  //
  // Honest bar: a budget is handled while the KNOWN costs still fit inside it.
  // Known costs = hostSpending().committed (food/supplies/capacity/crab + entered
  // rows) PLUS what is owed to committed vendors — the term hostSpending has never
  // had, which is why every host money surface was blind to vendor balances. Both
  // numbers come from canonical sources; neither is re-derived here.
  //
  // THE DENOMINATOR MUST NOT MOVE WHEN SHE ANSWERS (sim drive 2026-08-04).
  // This whole block sat behind `if (totalBudget > 0)`, so an unset budget was not
  // a part of the plan at all: the hero asked "Set your budget." while the ledger
  // one line below counted 6 parts, and the instant she answered it counted 7 —
  // "2 of 6" became "3 of 7" in a single tap. Answering a question must never
  // enlarge the question set; that reads as running in place, and it made the
  // ledger disagree with the very ask the hero was making. Budget ALWAYS applies
  // to a host planning an event. Unset is the open state, not an absent one.
  {
    // C1: hostSpending().committed NOW INCLUDES what is owed to vendors (it had no
    // vendor term at all until then, which is why this used to add vendorOutstanding
    // separately). Adding it again here would double-count the balance — caught by
    // this file's own test 11c. One source: read `committed` and nothing else.
    // ONE BUDGET READER (2026-09-18). This read `ev.totalBudget` alone, so on any
    // event whose budget lives in ROWS it raised "Set your budget" — over a plan
    // with $18,900 across six categories, while `hostSpending` two lines below
    // was already reporting that same $18,900 as the total, and taskEngine was
    // marking "Set the budget" DONE. The over-budget arithmetic was dead there
    // too: `over` could never be non-zero without a totalBudget, so a rows-only
    // host was never told they had gone past their own numbers.
    //
    // budgetFor answers it once. `total` is the number to plan against whatever
    // field it lives in; the ask below now fires only when there is genuinely no
    // number anywhere, which is the state that sentence describes.
    const b = budgetFor(ev);
    const totalBudget = num(b.total);
    const budgetSet = b.isSet;
    // THE SHEET'S PRICES (hero-clears sweep, 11/20/2026). This priced the host's
    // bought lines at the national baseline while her money sheet priced them at
    // her region's; where local prices run lower she read "left to spend" on the
    // sheet and "Known costs are $N over your budget" from the hero. The caller
    // that holds the price context passes it; nothing here guesses one.
    const money = (() => { try { return hostSpending(ev, prices && prices.priceFactor, prices && prices.itemFactors); } catch { return null; } })();
    // ONE BASIS: EXPECTED (owner ruling 11/22/2026; audit 2 D-03) — the same
    // reader the Your money hero and After use (budgetCopy expectedHeadroom).
    const room = budgetSet && money ? expectedHeadroom({ planned: totalBudget, expected: money.expected, leftOut: money.leftOut }) : null;
    const over = room != null && room < 0 ? Math.round(-room) : 0;
    add('budget', true, budgetSet && over <= 0,
      !budgetSet ? 'Set your budget'
        : over > 0 ? `Expected costs are $${over.toLocaleString()} over your budget` : null,
      { tab: 'Budget' }, 9,
      // Declared (cause 1, part 2): a set budget the plan runs past is asked
      // to be brought inside, never to be set.
      // Unset, the reason proposes the figure the app suggests (the BUDGET
      // slot's own: suggestedBudget at the same prices); "Not set yet" only
      // when there is nothing to propose (theBudgetSlotIsNotScolding).
      { askKind: budgetSet ? 'budget-over' : 'budget', why: budgetSet ? `$${over.toLocaleString()} over` : (() => {
        let n = null;
        try { n = suggestedBudget(ev, prices); } catch { n = null; }
        return n > 0 ? `$${n.toLocaleString()} suggested` : 'Not set yet';
      })() });
  }
  if (String(ev.must_have_moment || '').trim()) add('moment', true, true, null, null, 9);

  const total = items.length;
  const done = items.filter(i => i.handled).length;
  const left = total - done;

  // ── WHEN DOES THIS LEDGER NEXT CHANGE? (board finding, 2026-08-03) ──────────
  //
  // THE DENOMINATOR MOVES. Shopping is not an essential until the final week
  // (see the `daysOut <= 7` gate above), so a host reading "5 of 5 handled" at 43
  // days becomes "5 of 6" on day 7 — having done nothing wrong, and having been
  // told nothing. Every completion claim this ledger supports is therefore a claim
  // with a fuse, and the surfaces had no way to know it.
  //
  // This is the fuse, named. DERIVED from the same condition that gates the axis,
  // read forward instead of now — never a guess, and null whenever nothing is
  // pending (the axis is already counted, or can never apply to this event).
  //
  // A completion state MUST print this. "Settled" without "until when" is the
  // defect; "settled until Sep 12, when the shopping list opens" is the fix.
  const nextLedgerChange = (() => {
    if (noDate || daysOut == null) return null;
    // Shopping is the only date-gated axis today. If another is added, it joins here.
    if (!(daysOut > 7 && usesFood && hasCount)) return null;
    const start = String(ev.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    const d = new Date(start + 'T00:00:00');
    d.setDate(d.getDate() - 7);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { date: iso, days: daysOut - 7, id: 'shopping', what: 'the shopping list opens' };
  })();
  const label = noDate ? 'Planning setup' : 'Planning readiness';
  // SSOT #1 / R4 — a claim must not outrun its own scope. This said "Ready for
  // event day", which is a claim about the EVENT. The ledger is only the areas that
  // APPLY: an event type with no food playbook never adds Food or Shopping, so an
  // event carrying nothing but a date, a location and a headcount printed
  // "3 of 3 · Ready for event day" — nothing was planned, and the app called it
  // ready. Excluding inapplicable areas is correct (that is the denominator-honesty
  // rule this file already documents); what was wrong is CLAIMING THE WHOLE EVENT
  // off a partial ledger. The count now names its own scope. The genuine
  // "you're set" moment belongs to the engine, which can see every open action
  // (see lib/exhaleGate) — not to a checklist that cannot.
  const summary = noDate && !String(ev.date || '').trim()
    ? 'Add the event date to time the plan'
    : (planPartsLine({ total, done, allHandled: left === 0 }) || '');
  return {
    phase, label, completedCount: done, totalCount: total,
    progress: total ? done / total : 0,
    summary,
    nextCue: pickCue(items),
    // The date this ledger's DENOMINATOR next moves, or null. Additive; a reader
    // that ignores it is unchanged, but a surface claiming completion must not.
    nextLedgerChange,
    // The per-essential ledger behind the counts — same rows pickCue ranks.
    // Additive: readers that only want the counts are unaffected.
    items,
  };
}

// ── THE CUE'S KEY NAMES ITS WORK (owner 12/16/2026; was: host ruling 2026-07-28, no "Do this" CTAs) ───────
// Every cue carried a hand-written destination ("Open the food plan", "Open the list"): a label that names the place the host
// is going, not the work. The cue's own label IS the work ("Add the location.", "Return the rentals", "Send thank-yous · 3 left"),
// written once beside its count by the axis that raises it, so the key reads that one source (lib/partPath workWords) and no
// per-axis button literal exists to drift. The hero swaps in the part page's own act when the cue lands on a part step
// (HostShellV2 heroWorkKey), so the hero and the page say one thing.
// The coverage gate (cueActionCoverage) scans the axes straight from the add('<id>', …) calls, so no second list of axes exists to drift.
// An unknown cue gets NO label here (null), never a generic one: the hero then falls back to ctaLabelFor (HostShellV2 `nc.actionLabel || ctaLabelFor(null, …)`).
export const cueActionLabel = (cue) => workWords(cue && (cue.label || cue.cueLabel), Infinity) || null;

// One cue: nearest meaningful finishable step, spec priority order.
function pickCue(items) {
  // A part held open by a surface's own raise (raisedBy) is not the ledger's cue: the hero already asks it as that raise.
  const open = items.filter(i => !i.handled && i.cueLabel && i.route && !i.raisedBy);
  if (!open.length) return null;
  const best = open.sort((a, b) => (a.priority || 9) - (b.priority || 9))[0];
  return {
    id: best.id, label: best.cueLabel, route: best.route, source: best.id,
    actionLabel: workWords(best.cueLabel, Infinity),
    // `records` names the decision rows this cue summarises. It was being
    // DROPPED here: axes declare it (food since wave 6, lodging since the
    // 2026-08-06 ruling) and this narrowing returned an object without it, so
    // every consumer read undefined. Found because an invariant test written
    // against cue.records passed while the defect it targeted was live — the
    // helper was silently comparing an empty list. Carried through now, so the
    // hero can be checked against the board it is supposed to agree with.
    ...(Array.isArray(best.records) && best.records.length ? { records: best.records } : null),
    ...(best.ask ? { ask: best.ask } : null),
    ...(best.askKind ? { askKind: best.askKind } : null),
    ...(best.decision ? { decision: best.decision } : null),
  };
}

// ── Live event — the day's cues, never stale planning gaps ────────────────────
function liveProgress(ev, now) {
  let ros = []; try { ros = (effectiveRos(ev) || []).filter(r => r && r.segment); } catch { ros = []; }
  const timed = ros.filter(r => r.time).sort((a, b) => rowMin(a) - rowMin(b));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nextSeg = timed.find(r => { const m = rowMin(r); return m != null && m > nowMin && !doneOf(r); });
  const total = timed.length;
  // SSOT #1 / R4 — ELAPSED TIME IS NOT DONE. This used to count the cues whose
  // clock time had PASSED (`past.length`) as completed, so on event day the bar
  // filled itself and the header said "Cake handled" because 4pm arrived — not
  // because anyone cut the cake. By 9pm it read "All cues run — enjoy the rest"
  // to a host who had ticked nothing. The run of show carries a REAL per-cue flag
  // (event.rosDone, overlaid by effectiveRos) — the same one the day-of hero reads.
  // The clock still says what's NEXT; only the host says what's DONE.
  const doneRows = timed.filter(r => doneOf(r));
  const done = doneRows.length;
  const open = total - done;
  const lastDone = doneRows[doneRows.length - 1];
  const summary = total === 0
    ? 'Event day — run it your way'
    : open === 0
      ? 'All cues run — enjoy the rest'
      : nextSeg
        ? `${lastDone ? `${lastDone.segment} handled · ` : ''}${nextSeg.segment} next`
        : `${open} cue${open === 1 ? '' : 's'} still open`;
  return {
    phase: 'live_event', label: 'Event flow', completedCount: done, totalCount: total,
    progress: total ? done / total : 0,
    summary,
    nextCue: nextSeg ? { id: 'ros-next', label: `Next: ${nextSeg.segment}${nextSeg.time ? ` · ${nextSeg.time}` : ''}`, actionLabel: 'Open the day plan', route: { tab: 'Event Day Schedule', focusField: 'ros-now' }, source: 'ros' } : null,
    items: [], // live day has no essentials rail — the run of show owns the rows
  };
}

// ── Post-event — closeout only; stale planning is retired ─────────────────────
function postProgress(ev) {
  const items = [];
  const vendors = (Array.isArray(ev.vendors) ? ev.vendors : []).filter(isVendorNamed);
  // ── A STATUS WORD IS NOT A RECEIPT (2026-09-18) ─────────────────────────────
  // This line used to decide whether the host still owes a vendor with a private
  // regex, /confirmed|booked|contracted/i, over vendor.status. Two things were
  // wrong with it, and only the first is about vocabulary.
  //
  // 1. THE VOCABULARY. The regex is a sixth private copy of a predicate that has
  //    ONE canonical home (workstreams.js BOOKED_STATUSES / isVendorBooked, read
  //    through vendorMoney.vendorIsCommitted). It omitted 'Deposit Paid' and
  //    'Paid'. MEASURED on an event 5 days past with one vendor, cost 6000,
  //    balancePaid false, no depositPaid/contractSigned:
  //      Contracted / Confirmed / Booked → handled:false, "Settle up with X",
  //                                         summary "1 thing left"
  //      Deposit Paid / Paid             → handled:TRUE, cueLabel null,
  //                                         summary "ALL WRAPPED UP"
  //    'Deposit Paid' is ONE pill tap away in hostv2 (cycleVendorStatus patches
  //    {status} alone, touching no money field), so a host could tap a pill and
  //    have the app tell them they were finished with 6000 outstanding.
  //
  // 2. THE BIGGER ONE: A STATUS SHOULD NOT DECIDE WHETHER MONEY IS SETTLED AT
  //    ALL. Even a regex with a perfect word list is answering the wrong
  //    question. "Is the word in this set?" is a proxy; "is there a balance
  //    outstanding?" is the fact, and vendorMoney.js already owns it —
  //    vendorBalance = cost - (balancePaid ? cost : depositPaid ? depositAmt : 0),
  //    the same math hostSpending and vendorOutstanding report to the host. If
  //    the wrap-up ledger and the budget read the same number, they cannot
  //    contradict each other; if the ledger reads a word instead, they can, and
  //    did. So the predicate is now MONEY, with status used only where it
  //    belongs — vendorIsCommitted, to answer "is the host on the hook for this
  //    cost at all", which is exactly the question a status CAN answer.
  //
  // The `depositPaid || contractSigned` legs are KEPT as an extra commitment
  // signal rather than folded away: a host who paid a deposit to a vendor still
  // parked on 'Considering' has real money out the door, and dropping that leg
  // would have made this fix lose a row the old code caught. This predicate is
  // therefore a strict superset of the old one.
  const owesMoney = (v) =>
    vendorBalance(v) > 0 &&
    (vendorIsCommitted(v) || v.depositPaid === true || v.contractSigned === true);
  const unpaid = vendors.find(owesMoney);
  if (vendors.some(v => num(v.cost) > 0)) {
    items.push({ id: 'payments', handled: !unpaid, cueLabel: unpaid ? `Settle up with ${unpaid.name}` : null, route: unpaid ? { tab: 'Vendors', vendorId: unpaid.id } : null, priority: 1 });
  }
  // A skip is her answer (audit DL11): the thank-yous are owed to every yes she has not skipped.
  const confirmed = (Array.isArray(ev.guests) ? ev.guests : []).filter(g => g && /^y/i.test(String(g.rsvp || '')) && !(g.thankYouSkipped === true && g.thankYouSent !== true));
  if (confirmed.length) {
    const thanked = confirmed.filter(g => g.thankYouSent === true).length;
    items.push({ id: 'thankyous', handled: thanked >= confirmed.length, cueLabel: `Send thank-yous · ${confirmed.length - thanked} left`, route: { tab: 'Guests', focusField: `guests-invites-${ev.id}` }, priority: 3 });
  }
  // A day of mourning owes no thank-you.
  if ((mourningPlan(ev) || {}).noThankYous) items.splice(0, items.length, ...items.filter((i) => i.id !== 'thankyous'));
  let cap = null; try { cap = playbookCapacity(ev); } catch { cap = null; }
  const rented = cap && Array.isArray(cap.groups)
    ? cap.groups.flatMap(g => g.items || []).filter(i => i && !i.skipped && i.kind === 'rent' && (ev.capacityChecked || {})[i.key])
    : [];
  if (rented.length) {
    const returned = (ev.rentalsReturned === true);
    items.push({ id: 'rentals', handled: returned, cueLabel: 'Return the rentals', route: { tab: 'Planning', focusField: `cap-hero-${ev.id}` }, priority: 2 });
  }
  const total = items.length;
  const done = items.filter(i => i.handled).length;
  // SSOT #1 / R4 — ZERO IS NOT DONE (UX_08: "zero is a value, null is missing").
  // `progress: total ? done/total : 1` rendered an EMPTY ledger as a full green bar
  // and "All wrapped up" — on an event where no vendor cost was ever entered, no
  // RSVPs were tracked and no rentals were checked, so there was nothing to wrap
  // and nothing was wrapped. An empty ledger means we have nothing TRACKED, which
  // is not the same claim as "you're finished". preProgress (line ~143) already
  // gets this right with `: 0` — this is now consistent with it.
  return {
    phase: 'post_event', label: 'Wrap-up', completedCount: done, totalCount: total,
    progress: total ? done / total : 0,
    summary: total === 0
      ? 'Nothing tracked to wrap up'
      : (total - done) === 0 ? 'All wrapped up' : `${total - done} thing${total - done === 1 ? '' : 's'} left`,
    nextCue: pickCue(items),
    items,
  };
}


/** Earliest dated work already declared by eventPlan; never re-ranks its actions. */
// THE CHECKLIST'S OWN DATES COUNT (batch 11; audit 2 lane C P1-2). "next dated
// work: Jun 5" (the day the shopping list opens) sat over a checklist with
// "Send invites…" due May 25. Given the event, its open checklist steps
// (`event.timeline`, the rows the checklist prints; a ticked, proven or retired
// step is handled, timelineStepResolved) join the plan's rows and the ledger's
// next change, each at its own due date (taskDueInDays, the one date rule).
// Without the event the answer is the one it always was.
export function nextPlanAttentionDate(plan, ledgerChange, now, event) {
  let earliest = ledgerChange && daysUntil(ledgerChange.date, now) != null
    ? { ...ledgerChange, days: daysUntil(ledgerChange.date, now) } : null;
  const steps = event && Array.isArray(event.timeline) ? event.timeline : [];
  for (const t of steps) {
    if (!t || stepIsDone(event, t)) continue;
    try { if (timelineStepResolved(event, t)) continue; } catch (_e) { continue; }
    const due = (() => { try { return taskDueInDays(t, event, now); } catch (_e) { return null; } })();
    if (due == null || (earliest && due >= earliest.days)) continue;
    const date = getToday(now);
    date.setDate(date.getDate() + due);
    earliest = { date: localISO(date), days: due, id: t.id || null, what: t.task || null };
  }
  const rows = [...((plan && plan.nextActions) || []), ...((plan && plan.worries) || []), ...((plan && plan.setAside) || [])];
  for (const action of rows) {
    if (!action || action.done) continue;
    const dates = [];
    if (Number.isFinite(action.dueInDays)) {
      const date = getToday(now);
      date.setDate(date.getDate() + action.dueInDays);
      dates.push(localISO(date));
    }
    if (action.snoozedUntil) dates.push(action.snoozedUntil);
    for (const date of dates) {
      const days = daysUntil(date, now);
      if (days == null || (earliest && days >= earliest.days)) continue;
      earliest = { date, days, id: action.id || null, what: action.title || null };
    }
  }
  return earliest;
}
