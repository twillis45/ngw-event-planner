// ─── THE BOUNDARY OF WHAT THE MONEY SCREEN COUNTS, PINNED ───────────────────
//
// `hostSpending` sums seven named terms: the host's own budget rows, the food
// plan's food and supplies totals, playbookCapacity, vendorOutstanding,
// lodgingCommitted, and a Crab Feast special case. Everything else a playbook
// prices is invisible to it.
//
// MEASURED 2026-09-26 across all 45 playbooks at 40 guests. Of 630 priced
// purchase lines, 139 never reach the money screen, and they are NOT one
// population:
//
//     36 lines  $593    food/beverage held out by a DECISION or REGION gate
//                       — correctly excluded, they are unchosen options
//    103 lines  $3,379  excluded by CATEGORY before any gate runs
//                       decor 58 · logistics 41 · rental 4
//
// And the 103 split again, on the rule at playbooks/index.js:5145
// (`if (!p0.essential || !p0.buyAt || !purchaseShown || !regionShown) continue`):
//
//     98 lines  $3,280  NOT essential — optional spend (centerpiece flowers
//                       $60, balloons and banner $40, party favors, candles)
//      0 lines  $0      essential but missing buyAt
//      5 lines  $99     essential and gated out
//
// SO THIS IS NOT A FILTER BUG, AND I CALLED IT ONE TWICE BEFORE MEASURING.
// The shopping list carries ESSENTIAL supplies on purpose; optional decor is
// off it deliberately. What is true is narrower: a host who buys the optional
// $3,280 has spent money the number they plan against has never heard of.
// Whether that money appears as a second figure, a toggle, or folded in with a
// caveat is a PRODUCT decision — folding optional spend into `committed` would
// claim a host has committed to party favors they may never buy.
//
// THE RED-PROOF THAT MAKES THIS REAL, run before writing the test: inflating
// Reunion's decor line `p_games` from $30-90 to $3,000-9,000 — a hundredfold —
// moved `hostSpending.expected` by exactly ZERO. The same perturbation on the
// food line `p_protein` moved it by an order of magnitude. The harness can see
// money; it cannot see decor.
//
// FIGURES CORRECTED 2026-09-26 by a review board that could not reproduce them.
// This header first said "$1,226 before and after" and "$1,226 -> $16,818".
// Those are the SIXTY-guest numbers; every test in this file runs at FORTY
// (GUESTS below), where the same event is $915 and $11,310. The direction and
// the conclusion were right and the numbers were from a different event shape
// than the harness underneath them — an unreproducible number in a committed
// comment, which is the exact thing a reader is entitled to check.
//
// So the absolute figures are now deliberately NOT in this prose. The
// perturbation runs as an assertion below instead, where it cannot drift away
// from the fixture it describes.
//
// WHAT THIS FILE IS FOR. Not to force a fix — the fix needs a ruling. It pins
// the BOUNDARY so the split cannot drift unnoticed: if a category silently
// starts or stops reaching the money screen, this says so, with the lines
// named. That is the failure that produced the $18,400 vendor gap recorded in
// hostSpending's own header, where "the string vendor did not appear anywhere
// in this file."
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import hostSpending from '../hostSpending';

const GUESTS = 40;
const mid = (r) => (Array.isArray(r) ? (Number(r[0] || 0) + Number(r[1] || 0)) / 2 : 0);

const evFor = (type) => ({
  id: 'e', type, date: '2027-06-12', guestMode: 'count', guestCount: GUESTS,
  guestCountLocked: true, guests: [], vendors: [], budget: [], timeline: [],
  foodChoices: {}, totalBudget: 6000,
});

/** Every priced purchase, split by whether the food plan's list carries it. */
const census = () => {
  const out = { gated: [], byCategory: {} };
  for (const pb of ALL_PLAYBOOKS) {
    let fp;
    try { fp = playbookFoodPlan(evFor(pb.type)) || {}; } catch (_e) { continue; }
    const inList = new Set((fp.list || []).map((l) => l.id));
    for (const p of (pb.purchases || [])) {
      if (!(mid(p.unitCostRange) > 0)) continue;
      if (inList.has(p.id)) continue;
      // food/beverage reach the list unless a decision or region gate stopped
      // them — that exclusion is correct and is counted separately.
      if (p.category === 'food' || p.category === 'beverage') { out.gated.push(`${pb.type} · ${p.id}`); continue; }
      (out.byCategory[p.category] ||= []).push(`${pb.type} · ${p.id}`);
    }
  }
  return out;
};

describe('what the money screen can and cannot see', () => {
  test('(premise) the money engine responds to money at all', () => {
    // Without this the invisibility assertions below could pass because the
    // harness is broken rather than because the money is uncounted — which is
    // exactly the mistake the red-proof in the header exists to rule out.
    const a = hostSpending(evFor('Reunion'));
    expect(a.expected).toBeGreaterThan(0);
    expect(a.total).toBeGreaterThan(0);
  });

  test('THE BOUNDARY: which categories never reach the food plan, and how many lines', () => {
    const { byCategory } = census();
    const shape = Object.fromEntries(
      Object.entries(byCategory).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]),
    );
    // Named, not counted: a failure here has to say WHICH category moved.
    //
    // 2026-09-27, decor 58->56 and logistics 41->40. Three lines left this
    // census because they became `essential: true` and the food plan's list
    // then CARRIED them, so `inList.has(p.id)` skips them here: the Kwanzaa
    // mkeka and zawadi (six of the seven symbols were already essential; those
    // two were the odd ones out) and the Repast photo table (a stated host
    // assumption, written into that item's note). Verified by driving
    // playbookFoodPlan with this file's own evFor shape and reading the list:
    // all three now appear on the host's shopping list. See
    // playbooks/__tests__/theSymbolsAreNotOptional.test.js.
    // rental 4->5 on 11/22/2026 (Renna audit P1-5): Retirement's buffet
    // serveware (chafing dishes) is held out under its default drop-off
    // caterer, who brings the warmers; a host who cooks still buys it.
    expect(shape).toEqual({ decor: 57, logistics: 40, rental: 5 }); // decor 57 on 12/12/2026: Brunch's flowers
  });

  test('and the food/beverage lines held out are DECISION-gated, not dropped', () => {
    // These are unchosen options. They must stay out — counting them would
    // price a menu the host did not pick, which is the same error as pricing a
    // caterer for a host who is cooking.
    const { gated } = census();
    // +2 on 11/15/2026: Friendsgiving's main and potluck-vs-host sides are gated on who cooks.
    // +7 on 11/18/2026: Friendsgiving's one host-cooks sides line became eight (one per dish), all gated on who cooks.
    // -8 later on 11/18/2026: under the default potluck those eight sides are no longer held out —
    // they show as friends' dishes at $0 (friendsBringWhen), so they price nothing the host did not pick.
    // +1 then -1 on 11/21/2026: a dry pick now drops the bar (aDryPartyBuysNoBar), which held out
    // Birthday's beer/wine line under its old "No alcohol" default; the owner then made "Beer + wine"
    // Birthday's default, so under the default that line is bought again and is not held out.
    expect(gated).not.toContain('Birthday · p_alcohol');
    // +23 on 11/21/2026 (pricing batch): the cost factors became line rules, so
    // a pick now shows its own lines and the default holds the rest out: Watch
    // Party's chili and pizza (one menu at a time) and its dry soda and water;
    // Get-Together's and Low Country's dry soda/water/tea, seafood boil, batch
    // cocktail and add-ins; Bachelor's food at home; Day Party's food truck;
    // Halloween's batch cocktail; Juneteenth's strawberries; Crawfish boiled-to-
    // order, kids' drinks and iced tea; Fish Fry's second starch and grown
    // section; Friendsgiving's host wine; NYE's all-cider toast; The Cookout's punch.
    // +1 on 11/22/2026 (Renna audit P1-4): Retirement's signature-cocktail batch,
    // bought only on the signature pick.
    // +37 on 12/1/2026 (owner: liquor with complete coverage): the full bar's
    // shared lines (barSpirits.js: liquor, mixers, garnish; a cooler bar has no
    // garnish) on thirteen playbooks, bought only on the full, open or cooler bar.
    // 99 on 12/12/2026: Brunch's sweet bake (sweet_savory) and bar lines (drinks).
    // 101 on 1/1/2027: the dry-only crawfish soda and water (batch 6). A graduation made before batch 6 still buys its beer and wine.
    expect(gated).not.toContain('Graduation · p_alcohol');
    expect(gated.length).toBe(101);
  });

  test('THE RED-PROOF, IN THE TEST: perturbing decor moves nothing, food moves a lot', () => {
    // Lives here rather than in the header because a number in prose drifts
    // away from the fixture it describes — which is exactly what happened to
    // this file's first draft. No absolute figures asserted: the CONTRACT is
    // that one is unmoved and the other is not, at whatever the fixture costs.
    const base = hostSpending(evFor('Reunion')).expected;
    const pb = ALL_PLAYBOOKS.find((p) => p.type === 'Reunion');
    const bump = (cat, mult) => {
      const touched = [];
      for (const p of (pb.purchases || [])) {
        if (p.category !== cat || !Array.isArray(p.unitCostRange)) continue;
        touched.push([p, p.unitCostRange]);
        p.unitCostRange = [p.unitCostRange[0] * mult, p.unitCostRange[1] * mult];
      }
      const after = hostSpending(evFor('Reunion')).expected;
      for (const [p, orig] of touched) p.unitCostRange = orig;   // always restore
      return { n: touched.length, after };
    };
    const decor = bump('decor', 100);
    expect(decor.n).toBeGreaterThan(0);          // premise: Reunion prices decor
    expect(decor.after).toBe(base);              // 100x decor moves NOTHING
    const food = bump('food', 100);
    expect(food.n).toBeGreaterThan(0);
    expect(food.after).toBeGreaterThan(base * 5); // the harness CAN see money
  });

  test('THE CONSEQUENCE, stated as money: a decor price cannot move the total', () => {
    // The behaviour, not the plumbing. This is the assertion that would have
    // caught the gap without anyone reading hostSpending.
    const pb = ALL_PLAYBOOKS.find((p) => p.type === 'Reunion');
    const decor = (pb.purchases || []).filter((p) => p.category === 'decor' && mid(p.unitCostRange) > 0);
    expect(decor.length).toBeGreaterThan(0);          // premise: Reunion really prices decor
    const decorMoney = decor.reduce((s, p) => s + mid(p.unitCostRange), 0);
    expect(decorMoney).toBeGreaterThan(0);
    const sp = hostSpending(evFor('Reunion'));
    // The plan's own food+supplies are in; the decor money is not part of it.
    const fp = playbookFoodPlan(evFor('Reunion'));
    const inListIds = new Set((fp.list || []).map((l) => l.id));
    for (const d of decor) expect(inListIds.has(d.id)).toBe(false);
    expect(sp.expected).toBeGreaterThan(0);
  });

  test('AND THE OPTIONAL MONEY NOW HAS A NUMBER — reported, never committed', () => {
    // The ruling this file asked for, built 2026-09-26. `hostSpending` grew an
    // EIGHTH term. It is the only one that is not a component of `committed`,
    // because folding optional decor in would tell a host they had committed to
    // party favors they may never buy — the invention the neighbours of
    // hostSpending.js spent a day removing.
    //
    // So the contract has two halves and both are asserted: the money is
    // VISIBLE, and the headline did not move to make it so.
    const sp = hostSpending(evFor('Reunion'));
    expect(sp.optionalLines).toBeGreaterThan(0);          // premise: there IS optional spend
    expect(sp.optionalHigh).toBeGreaterThan(sp.optionalLow);
    expect(sp.optionalEstimate).toBeGreaterThan(0);
    // …and it is NOT inside any headline figure.
    expect(sp.expected).toBeGreaterThan(sp.optionalEstimate);
    expect(sp.expected - sp.spent).not.toBe(sp.optionalEstimate);
  });

  test('THE RED-PROOF: optional money moves the new term and NOTHING else', () => {
    // The mirror of the decor perturbation above, and the reason this is a
    // report rather than a fold. A hundredfold on the NON-ESSENTIAL lines must
    // move `optionalHigh` and leave `committed`, `spent`, `expectedEstimated`
    // and `uncommitted` byte-identical. If a later change quietly folds
    // optional spend into the headline, this is what goes red.
    const pb = ALL_PLAYBOOKS.find((p) => p.type === 'Reunion');
    const before = hostSpending(evFor('Reunion'));
    const touched = [];
    for (const p of (pb.purchases || [])) {
      if (p.essential || p.category === 'food' || p.category === 'beverage') continue;
      if (!Array.isArray(p.unitCostRange)) continue;
      touched.push([p, p.unitCostRange]);
      p.unitCostRange = [p.unitCostRange[0] * 100, p.unitCostRange[1] * 100];
    }
    let after;
    try {
      expect(touched.length).toBeGreaterThan(0);     // premise: Reunion prices optional lines
      after = hostSpending(evFor('Reunion'));
    } finally {
      for (const [p, orig] of touched) p.unitCostRange = orig;   // always restore
    }
    expect(after.optionalHigh).toBeGreaterThan(before.optionalHigh * 5);
    expect(before.expectedEstimated).toBeGreaterThan(0);
    expect({
      expected: after.expected, committed: after.committed, spent: after.spent,
      expectedEstimated: after.expectedEstimated, uncommitted: after.uncommitted,
    }).toEqual({
      expected: before.expected, committed: before.committed, spent: before.spent,
      expectedEstimated: before.expectedEstimated, uncommitted: before.uncommitted,
    });
  });

  test('OPTIONAL, NOT MISSING — 95 of the 100 are non-essential spend', () => {
    // The distinction that makes this a ruling rather than a patch. If this
    // ever flips — a line becoming essential, or an essential line losing its
    // buyAt — the shape below moves and somebody has to look.
    let notEssential = 0; let essentialButOut = 0;
    for (const pb of ALL_PLAYBOOKS) {
      let fp;
      try { fp = playbookFoodPlan(evFor(pb.type)) || {}; } catch (_e) { continue; }
      const inList = new Set((fp.list || []).map((l) => l.id));
      for (const p of (pb.purchases || [])) {
        if (!(mid(p.unitCostRange) > 0)) continue;
        if (inList.has(p.id)) continue;
        if (p.category === 'food' || p.category === 'beverage') continue;
        if (!p.essential) notEssential += 1; else essentialButOut += 1;
      }
    }
    // 98 -> 95 on 2026-09-27, and essentialButOut deliberately UNCHANGED at 5:
    // the three lines did not cross from one bucket to the other, they left
    // the census, because becoming essential put them on the food plan's list
    // and the `inList` guard above skips those. That is the intended result —
    // the point of the flag change was to make them visible to the host, not
    // to move them between two invisible buckets.
    // essentialButOut 5->6 on 11/22/2026 (Renna audit P1-5): the same
    // Retirement serveware line, essential for a host who cooks and held out
    // by the caterer default.
    expect({ notEssential, essentialButOut }).toEqual({ notEssential: 96, essentialButOut: 6 }); // 96 on 12/12/2026: Brunch's flowers
  });
});
