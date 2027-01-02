// ─── budgetCopy — host-friendly budget hero copy (Slice BUD-1) ────────────────
// PURE strings derived from hostSpending(). The budget card must answer, in
// host language: what am I probably spending, how much room is left, what
// still needs a price, do I need to act. Estimate/system words ("estimated
// total", "variance", "projection") never lead — uncertainty lives in the
// SUPPORT line ("based on known costs", "about", "still unpriced").
//
// TRUTHFUL SEMANTICS (do not weaken):
//   spent      = owned payment/purchase records, with estimated prices labeled.
//   committed  = booked contracts and purchases → "known costs" / "spoken for".
//   expected   = category-owned forecast, including allocations and estimates.
//   Unbought quotes and estimates are NEVER "paid" or "spent".
import { hostSpending } from './hostSpending';
import { hiredVendors } from './workstreams';
import { aOccasion } from './occasionWords';
import { perHeadRange, perHeadText } from './perHead';
import { formatCurrency, roundCurrency } from './currency';
import { isOwnEvidence } from './knowledge/lodgingBasisLadder';
import { moneyFigures, moneyPartsLine, moneyText, expectedLabel, notPricedText, noPriceText, NOTHING_PRICED, beforeMealText } from './moneyFigures';

export const NEAR_BUDGET_HEADROOM = 0.15; // <15% left = "getting close"

const fmt = (n) => formatCurrency(Math.abs(Number(n) || 0));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Named HIRED vendors that still have no price — the "this can change" caveat.
// UX_11 rule 12 (cohesion audit #20, 11/24/2026): it counted every row on the
// vendor list, so Renna's money read "4 vendors are still unpriced" while the
// hiring screen showed two; the other two are friends helping, not hired, and
// owe no price. It reads hiredVendors, the one vendor reader.
export function unpricedVendorCount(event) {
  return hiredVendors(event).filter(v =>
    v && String(v.name || '').trim() && !(Number(v.cost) > 0)
      && !(v.cost === 0 && v.costAgreed === true)).length;
}

// Returns { state, title, line, caveat|null, numbers } — plain strings.
// States: unset | waiting | under | near | over
// `itemFactors` rides with `priceFactor` (hero-clears sweep, 11/20/2026): this
// copy dropped it, so the sheet's star and its own headline priced lines two ways.
export function budgetHeroCopy(event, priceFactor, itemFactors) {
  const sp = hostSpending(event, priceFactor, itemFactors);
  const { total, spent, committed } = sp;
  const unpriced = unpricedVendorCount(event);
  const caveat = [
    unpriced > 0 ? `${unpriced} vendor${unpriced === 1 ? ' still needs' : 's still need'} a price, so this can change.` : null,
    sp.moneyDiscrepancies.length > 0 ? 'Payment records differ — review them before relying on spent.' : null,
  ].filter(Boolean).join(' ') || null;

  // Every figure below is moneyFigures' (budget audit, 12/5/2026, classes D
  // and E): rounded once, to the cent, and its parts add up to expected,
  // so this copy and the bar under it print the same numbers.
  const mf = moneyFigures({ planned: total, expected: sp.expected, committed, spent, booked: sp.booked, notBooked: sp.notBooked, leftOut: sp.leftOut, listOnly: sp.listOnly, mealToPrice: sp.mealToPrice });

  // 1. No budget set. With a priced plan it says what the plan costs (class L:
  // "Once food and vendors have prices, you'll see what's left" sat above the
  // priced rows); with nothing priced, it asks for the ceiling.
  if (!(total > 0)) {
    if (mf.expected > 0) {
      return {
        state: 'unset',
        title: 'No budget yet.',
        line: mf.notPriced && !(mf.expected > 0) ? `${notPricedText(mf.notPriced)}. Set a budget to compare.`
          : mf.notPriced ? `${expectedLabel(mf)}: about ${moneyText(mf, 'expected')}. ${notPricedText(mf.notPriced)}. Set a budget to compare.`
          : `The plan is expected to cost about ${moneyText(mf, 'expected')}. Set a budget to see what’s left.`,
        caveat: null, numbers: sp,
      };
    }
    return {
      state: 'unset',
      title: 'Set a budget so overspend gets flagged early.',
      line: "Once food and vendors have prices, you'll see what's left.",
      caveat: null, numbers: sp,
    };
  }

  // ONE BASIS: EXPECTED (owner ruling 11/22/2026, "Expected spending"; audit 2
  // D-03). Every screen judges over/under on what the plan is expected to cost
  // (expectedHeadroom); what is spent and booked is the secondary sentence.
  // 2. Budget set, nothing priced yet — waiting on real costs.
  if (mf.expected <= 0) {
    return {
      state: 'waiting',
      title: "Your budget's set — nothing priced yet.",
      line: 'Add costs as you book vendors or make purchases.',
      caveat, numbers: sp,
    };
  }

  const left = mf.headroom;
  const parts = moneyPartsLine(mf);

  if (left == null) {
    return { state: 'waiting', title: `${notPricedText(mf.notPriced)}.`, line: parts, caveat, numbers: sp };
  }

  // 5. Over — direct, not alarming; the action is in the line.
  if (left < 0) {
    return {
      state: 'over',
      title: `${cap(expectedOverClause(moneyText(mf, 'headroom')))}.`,
      line: `${parts} Review costs before adding more commitments.`,
      caveat, numbers: sp,
    };
  }

  // 4. Getting close — inside the headroom threshold.
  if (left < total * NEAR_BUDGET_HEADROOM) {
    return {
      state: 'near',
      title: "You're getting close to your budget.",
      line: mf.beforeMeal ? `${beforeMealText(mf)}. ${parts}` : `Expected costs leave about ${moneyText(mf, 'headroom')}. ${parts}`,
      caveat, numbers: sp,
    };
  }

  // 3. Comfortably under — the exhale.
  return {
    state: 'under',
    title: mf.beforeMeal ? `${beforeMealText(mf)}.` : `You've got about ${moneyText(mf, 'headroom')} left.`,
    line: parts,
    caveat, numbers: sp,
  };
}

// ─── THE ONE OVER/UNDER READER (owner ruling 11/22/2026, "Expected spending") ─
// Budget less what the plan is expected to cost. Positive is room left,
// negative is over. The Your money hero, the ledger's Budget part, the board's
// budget tile and heads-up, and After before the day all read this. null when
// no budget is set. `money` is { planned, expected }.
export function expectedHeadroom(money) {
  const m = money || {};
  const planned = Number(m.planned) || 0;
  if (!(planned > 0)) return null;
  const room = roundCurrency(planned - (Number(m.expected) || 0));
  // A booking with no price: room is not known (owner ruling 12/29/2026).
  return room >= 0 && m.leftOut && m.leftOut.length ? null : room;
}

// ─── THE WORDS FOR "OVER" (owner approved 12/25/2026) ────────────────────────
// Over/under is judged on what the plan is expected to cost, so the words are
// "expected costs are", never "spending is": a brunch with $0 spent read
// "spending is $80 over your budget". The hero line, the all-handled line under
// it and the money card's title take the sentence from here.
/** The clause, lower-case. `amount` is the overage already formatted, or omitted. */
export function expectedOverClause(amount) {
  return `expected costs are ${amount ? `${amount} ` : ''}over your budget`;
}

// ─── WHEN THE PLAN'S OWN VENDORS COST MORE THAN THE ESTIMATE ────────────────
//
// `estimateTotalRange` has reported `requiredVendorFloor` and
// `belowRequiredVendors` since 2026-09-19 and NOTHING READ THEM. Measured then:
// Surprise Proposal's own roster requires a photographer and a ring — a $1,750
// floor — under a budget estimate of $100-300. Conference: $47,000 required
// against $20,000 estimated.
//
// THE CALL WAS "REFUSE OR FLOOR", AND IT IS NEITHER (decision 2026-09-23).
//
//   REFUSING the headline costs those hosts the one number they came for, and
//   the estimate is not wrong about what a typical event of that type costs —
//   it is silent about what THIS plan already commits to.
//
//   FLOORING it — raising the headline to the vendor floor — builds a host's
//   primary number out of 224 playbook vendor cost ranges that carry ZERO
//   provenance (moneyProvenance.js#vendor.playbookCostRange, registered at the
//   floor with empty sources). That is laundering an unsourced figure into the
//   most load-bearing position on the screen, which is the exact thing this
//   programme exists to stop.
//
// So the host gets BOTH numbers and is told which is which. That is strictly
// more information than either option, and it is the same answer this codebase
// reaches everywhere else: disclose rather than invent or withhold.
//
// The floor itself is an estimate too, and says so. It is never presented as a
// price — "start around" — because a range's bottom is the only honest reading
// of a band with no sources behind it.

/**
 * One host-voiced line when the estimate does not cover the vendors this plan
 * already requires, or null.
 *
 * Reads the estimate result — never re-derives the comparison, which
 * `totalEstimate` already made and reports as `belowRequiredVendors`.
 */
export function estimateShortfallNote(est, opts) {
  if (!est || est.belowRequiredVendors !== true) return null;
  const floor = Math.round(Number(est.requiredVendorFloor));
  const high = Math.round(Number(est.highTotal));
  if (!(floor > 0) || !(high > 0) || floor <= high) return null;
  // The budget ask card's one sentence (owner, 11/24/2026: "Copy is too wordy").
  if (opts && opts.short) return `Your plan’s vendors start around ${fmt(floor)}, above this band’s ${fmt(high)} top, so set your number from them.`;
  // 2026-10-06: was "what a TYPICAL event of this kind costs", which claims the
  // band was measured from real events. It was not — PER_HEAD_BY_FAMILY is
  // authored, tier 'estimate', confidence 'low'. Same correction as the budget
  // ask's "Typical" -> "Mid-range": say what the number IS.
  return `This range is a planning band for an event of this kind. Your own plan already calls for vendors that start around ${fmt(floor)} — more than the ${fmt(high)} top of it. Worth setting your number from the vendors, not the range.`;
}

// ─── THE PLAN ALREADY COSTS MORE THAN THE SUGGESTION ─────────────────────────
//
// Issue #100 (11/5/2026): ten at a game night, "Use $200" one tap away, while
// the same sheet's money section said "$293 expected in total" from the plan's
// own estimates. The band and the plan answer different questions (what an
// event of this kind runs vs what THIS plan's lines add up to), so neither
// replaces the other — same ruling as estimateShortfallNote. The host is told
// both, and offered a figure that covers the plan, rounded up to the hundred
// the way the tiers are. `expected` is hostSpending's expected total.
const roundUpHundred = (n) => Math.ceil(n / 100) * 100;

export function planCostsAboveNote(expected, suggested) {
  const e = Math.round(Number(expected));
  const s = Math.round(Number(suggested));
  if (!(e > 0) || !(s > 0) || e <= s) return null;
  // The lit button offers `cover` (budgetProposalCta), so the sentence names it:
  // a tappable number said nowhere on the screen read as a bug (owner, 11/24/2026:
  // "$300" headline, "about $334" here, "Use $400" lit).
  const cover = roundUpHundred(e);
  return {
    text: `Your plan’s own lines already add up to about ${fmt(e)} — more than this ${fmt(s)}. ${fmt(cover)} covers it, or trim the plan to fit.`,
    cover,
  };
}

/**
 * Which figure the budget proposal lights (audit 2 A P1-7). When the plan's own
 * lines already cost more than the band's middle, the sentence above the
 * buttons recommends the plan's figure, so that is the lit one and the middle
 * becomes the quiet alternative. Otherwise the middle stays lit, alone.
 */
export function budgetProposalCta(expected, suggested, notPriced) {
  const s = Math.round(Number(suggested));
  // Her plan's own total, rounded up (3.2): a range far above it is other events' spending, not her plan's.
  // With a booking out there is no total yet, so the range's middle stands unless the priced part passes it.
  const e = Math.round(Number(expected));
  if (e > 0 && !notPriced) { const own = roundUpHundred(e); return { lit: own, alt: s > 0 && s !== own ? s : null }; }
  const over = planCostsAboveNote(expected, suggested);
  return over ? { lit: over.cover, alt: s } : { lit: s, alt: null };
}

// ─── THE BUDGET ASK, IN FEW WORDS (owner, 11/24/2026: "Copy is too wordy") ───
// Approved for a Thanksgiving for 12 (the plan's lines $334, typical $300):
//   $400  $33 a head · covers your plan · est.
//   Your plan's lines come to about $334. Most Thanksgivings for 12 run about $300.
// The headline is the figure the lit button offers (budgetProposalCta), and the
// per-head is that headline over the guests, rounded as the tiers round
// (perHead), so every number on the card agrees (UX_11 rule 12).

/**
 * The words and figures on the budget ask card.
 * → { headline, covers, perHead, tag, grounding }
 */
export function budgetAskCopy({ expected, typical, guests, named, type, mustMark, notPriced }) {
  const t = Math.round(Number(typical)) || 0;
  const g = Number(guests) || 0;
  // The count as the plan names it ("5–7" while replies are owed), else the number.
  const who = named || (g > 0 ? String(g) : '');
  const cta = budgetProposalCta(expected, t, notPriced);
  // The lit figure is the plan's own (above or below the range), not the range's middle.
  const over = cta.lit !== t || planCostsAboveNote(expected, t);
  const headline = cta.lit;
  const perHead = g > 0 ? perHeadText(perHeadRange(headline, headline, g), fmt) : '';
  // "MID-RANGE", NOT "TYPICAL" (the host's own ruling, 2026-10-06, pinned by
  // theBudgetAskSaysWhoseMoney "A MIDPOINT IS NOT A TYPICAL"): this figure is
  // the midpoint of an authored band, not a measured typical, so the short
  // copy keeps that word. The 11/24 wording asked for "Typical" / "Most
  // Thanksgivings… run about"; that would undo the 10/06 ruling, so it waits
  // on the owner.
  const occasion = `${who ? `for ${who} ` : ''}at ${aOccasion(type)}`;
  if (over) {
    // With a booking out it covers only what is priced (owner ruling 12/29/2026).
    const covers = notPriced ? 'covers what’s priced so far' : 'covers your plan';
    return {
      headline, covers: true, perHead,
      tag: mustMark ? `${covers} · est.` : covers,
      grounding: `Your plan’s lines come to about ${fmt(Math.round(Number(expected)))}. The mid-range ${occasion} is ${fmt(t)}.${notPriced ? ` ${notPricedText(notPriced)}.` : ''}`,
    };
  }
  return {
    headline, covers: false, perHead,
    tag: mustMark ? 'Mid‑range · est.' : 'Mid‑range',
    grounding: `${who ? `For ${who} at` : 'At'} ${aOccasion(type)}.${mustMark ? ' An estimate, not a quote.' : ''}`,
  };
}

/** The exclusions fold's summary: "5 things not included". */
export function notIncludedLine(lines) {
  const n = (Array.isArray(lines) ? lines : []).filter(Boolean).length;
  return n ? `${n} ${n === 1 ? 'thing' : 'things'} not included` : null;
}

// ─── THE ROOMS ARE ON TOP OF THIS, AND THE HOST HAS THE NUMBER ──────────────
//
// `belowLodgingFloor` has been on the estimate result since 2026-09-22 with
// ZERO UI readers, asserted seven times in test and shown to nobody. This is
// its reader. Two things had to be settled first, and both changed the
// sentence.
//
// 1. THE FLAG'S OWN FRAMING RESTS ON A STRUCK PREMISE. It was written as "the
//    stay alone exceeds everything the estimate allows for". The 2026-10-06
//    board struck the claim that the travel_led band covers lodging, and
//    `TRAVEL_LOGISTICS_NOT_INCLUDED` — shipped, tested, host-facing — names
//    "Lodging beyond the group block" as EXCLUDED. A stay exceeding a
//    party-only band is therefore not a contradiction; the rooms were never
//    in it. So this does not cry contradiction.
//
//    What IS true, and sharper: the headline is not the host's total outlay.
//    The exclusions fold already says lodging is out, as a CATEGORY. The host
//    is simultaneously looking at a real price for it, from their own
//    shortlist, and nothing ever put the two in the same sentence.
//
// 2. IT MINTS NO NEW BAND. Stating "plan on $8,000-$15,000 all in" would be
//    re-authoring a host-facing figure, which `totalEstimate.js` refuses to do
//    for this exact field and for `requiredVendorFloor` beside it. Both
//    numbers are named and the relationship between them is stated; the
//    addition is left to the host, who can do it and whose money it is.
//
// There is deliberately no call to action. The sibling note closes with "worth
// setting your number from the vendors" because those vendors belong IN the
// budget. These rooms do not, so telling the host to raise their party budget
// would be advice the engine's own exclusion list contradicts.
//
// The stay figure is the host's OWN evidence — a price a page showed for a
// place they picked or shortlisted (ladder rungs 1-2). It reaches here through
// `budgetComparableTotal`, which refuses rungs 3 and 4 by construction: a
// regional asking band and a federal per-ROOM ceiling may never speak in a
// whole-event sentence. That guard is the 2026-09-27 board's first finding.

/**
 * One host-voiced line placing the stay beside the party range, or null.
 *
 * @param est   the `estimateTotalRange` result — the comparison is READ from
 *              `belowLodgingFloor`, never re-derived here.
 * @param stay  the lodging basis (ladder rung 1 or 2) for its name and rung.
 */
export function stayOnTopOfTheRangeNote(est, stay, opts) {
  if (!est) return null;
  const floor = Math.round(Number(est.lodgingFloor));
  const high = Math.round(Number(est.highTotal));
  if (!(floor > 0) || !(high > 0)) return null;

  // ── IT REFUSES ON ITS OWN, NOT ON THE CALLER'S GOOD MANNERS ─────────────
  // Found by red-proofing rather than by reasoning: with the ladder's
  // `budgetComparableTotal` guard removed, this function happily rendered
  // "The least expensive place on your shortlist showed $167 for the stay" —
  // where $167 was a rung-3 Inside Airbnb PER-NIGHT asking figure for a host
  // with no shortlist at all. False twice over, in one sentence: not her
  // shortlist, and not a stay.
  //
  // The cause was this function trusting its caller. `rung` fell through to
  // the else branch for ANY value, so 'listings' and 'federal' both claimed
  // "your shortlist". The board's own words for why that is not good enough:
  // by construction rather than by a caller's good manners. So the sentence
  // now requires the host's OWN evidence to exist and say so, and a basis it
  // cannot vouch for gets silence.
  if (!isOwnEvidence(stay)) return null;
  const rung = stay.rung;
  const name = stay.name ? String(stay.name).trim() : '';
  // The budget ask card's one sentence (owner, 11/24/2026): same facts, her own
  // place and its price, on top of the party range.
  if (opts && opts.short) {
    const which = rung === 'picked'
      ? (name ? `${name}, the place you chose,` : 'the place you chose')
      : (name ? `${name}, the least expensive place on your shortlist,` : 'the least expensive place on your shortlist');
    return `The rooms are on top of this: ${which} showed ${fmt(floor)} for the stay${est.belowLodgingFloor === true ? `, more than the ${fmt(high)} top of this range` : ''}.`;
  }
  const whose = rung === 'picked'
    ? (name ? `${name}, the place you chose,` : 'The place you chose')
    : (name ? `${name}, the least expensive place on your shortlist,` : 'The least expensive place on your shortlist');
  // THE FLAG'S CLAUSE. This is the one case the stored boolean exists to mark,
  // and it is a different magnitude of fact: the rooms outrun the entire party
  // band on their own.
  const outruns = est.belowLodgingFloor === true
    ? ` On its own that is more than the ${fmt(high)} top of this range.`
    : '';

  // "not the stay" OVERSHOT ITS OWN SOURCE, and a review bench caught it. The
  // shipped exclusion line is "Lodging beyond the group block" — qualified,
  // and it concedes that a group block IS covered. A whole-house shortlist is
  // not a group block, so the conclusion held for this case while the sentence
  // asserted something broader than the constant it leans on. It now mirrors
  // the constant's own wording instead of rounding it off.
  return `The rooms are on top of this. ${whose} showed ${fmt(floor)} for the stay, and this range covers the party — lodging beyond a group block, the flights and travel insurance all sit outside it.${outruns}`;
}

// ─── AFTER SAYS WHAT THE TOTAL BESIDE IT SAYS (Renna audit P0-15, 11/22/2026) ─
// After's headline read "$3,410 of headroom against the $5,000 plan so far"
// (budget less what is spoken for) directly above "Expected total $5,263 ·
// against $5,000". One screen, two answers. The headline now reads the figure
// its own total row prints: the expected total before the day, what was spent
// after it. `money` is the shell's { planned, expected, committed, spent }.
export function planHeadroomLine(money, isPast) {
  const m = money || {};
  const planned = Number(m.planned) || 0;
  if (!(planned > 0)) return null;
  // After the day, the one verdict (afterSpendVerdict) speaks: no "under"
  // without recorded spend, never under while the expected cost is over.
  if (isPast) return afterSpendVerdict(m).line;
  const basis = isPast ? (Number(m.spent) || 0) : (Number(m.expected) || 0);
  const word = isPast ? 'spent' : 'expected';
  const est = !isPast && basis > (Number(m.committed) || 0) ? ' — some of it is still an estimate' : '';
  const gap = roundCurrency(planned - basis);
  // "Plan" never means the budget, and "headroom" is not her word (budget
  // audit class G, 12/5/2026). The figures are the money sheet's, each printed
  // by its kind (an estimate whole dollars, paid money to the cent).
  const mf = moneyFigures(m);
  if (!isPast && mf.headroom == null) {
    if (!(mf.expected > 0)) return `${notPricedText(mf.notPriced)}. ${NOTHING_PRICED}`;
    return `${expectedLabel(mf)}: ${moneyText(mf, 'expected')} of your ${moneyText(mf, 'planned')} budget. ${notPricedText(mf.notPriced)}.`;
  }
  const g = isPast ? gap : mf.headroom;
  const gt = isPast ? fmt(g) : moneyText(mf, 'headroom'); const b = moneyText(mf, 'planned');
  if (!isPast && mf.beforeMeal) return `${beforeMealText(mf)}.`;
  if (g >= 0) {
    return isPast
      ? `${gt} under your ${b} budget, ${word}.`
      : `${gt} left in your ${b} budget, ${word}${est}.`;
  }
  return isPast
    ? `${gt} over your ${b} budget, ${word}.`
    : `Expected to run ${gt} over your ${b} budget${est}.`;
}

// ─── AFTER THE DAY: WHAT THE MONEY DID (audit 2 lane C P0-3, 11/22/2026) ─────
// "Landed inside the $600 you planned" showed with nothing recorded as spent,
// and Renna read "Landed inside $5,000" against $5,263 expected. Over/under is
// judged on EXPECTED cost (owner ruling D-03, expectedHeadroom); recorded spend
// over the budget is over too. "Inside" needs recorded spend, and both bases
// inside it. `money` is the shell's { planned, expected, committed, spent }.
// null when no budget is set. state: over | inside | unrecorded.
export function afterSpendVerdict(money) {
  const m = money || {};
  const planned = Number(m.planned) || 0;
  if (!(planned > 0)) return null;
  const spent = Number(m.spent) || 0;
  const room = expectedHeadroom(m);
  const overSpent = roundCurrency(spent - planned);
  if (overSpent > 0) {
    return { state: 'over', line: `Landed ${fmt(overSpent)} over the ${fmt(planned)} you planned. Final, not a warning.` };
  }
  if (room != null && room < 0) {
    return { state: 'over', line: `Expected to land ${fmt(-room)} over the ${fmt(planned)} you planned${spent > 0 ? ` — ${fmt(spent)} recorded spent so far` : ''}.` };
  }
  if (m.leftOut && m.leftOut.length) {
    return { state: 'unrecorded', line: `${noPriceText(m.leftOut.length)} here, so this is not the whole cost.` };
  }
  if (!(spent > 0)) {
    return { state: 'unrecorded', line: `Nothing was recorded as spent against the ${fmt(planned)} you planned.` };
  }
  return { state: 'inside', line: `Landed inside the ${fmt(planned)} you planned.` };
}
