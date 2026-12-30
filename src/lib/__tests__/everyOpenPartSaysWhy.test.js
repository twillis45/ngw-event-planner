// ─── EVERY OPEN PART SAYS WHY (owner, 12/5/2026: "what decides handled") ────
// Under the progress strip every plan part is listed: a handled part with a ✓,
// an open part with its reason ("Food · 2 menu choices left · diets",
// "Shopping · 16 to buy", "Budget · $738 over"). The reason is `why` on each
// phaseProgress item, carried through planPartsProgress and planRibbon, so
// every viewport reads one source.
//
// The rules, swept over every playbook in four states:
//  1. Every open part has a non-empty reason; a handled part has none.
//  2. Nothing is invented: a reason that names a number names the plan's own
//     count or amount (the open menu calls, the lines left to buy, the amount
//     over the budget, the vendors not yet locked in); a reason with no count
//     behind it (no date, no rain backup) names no number at all.
//  3. The reason rides unchanged to the ribbon and the parts progress.
import { deriveEventPhaseProgress } from '../phaseProgress';
import { planPartsProgress } from '../planProgress';
import { planRibbon } from '../eventOrientation';
import { ALL_PLAYBOOKS, playbookFoodPlan, openFoodChoices, menuCallsIn, foodApproach } from '../playbooks';
import { linesLeftToBuy } from '../itemCounts';
import { isVendorSettled } from '../workstreams';
import { suggestedBudget } from '../budgetChoices';
import { budgetFor } from '../budgetFor';

const NOW = new Date('2026-12-06T12:00:00');
const dayIn = (n) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// Four states per type: bare, five days out with a count and an over budget,
// a vendor not locked in, and outdoors with a backup.
const statesFor = (type) => [
  { id: 'w-bare', name: 'Bare', type },
  { id: 'w-near', name: 'Near', type, date: dayIn(5), guestCount: 30, guestCountSource: 'host', guestMode: 'count', totalBudget: 200,
    venueKind: 'home', venue: 'Home', venueCity: 'Springfield', venueState: 'VA', indoorOutdoor: 'outdoor', guests: [], vendors: [], budget: [], timeline: [] },
  { id: 'w-vend', name: 'Vendors', type, date: dayIn(40), startTime: '18:00', guestCount: 60, guestCountSource: 'host',
    venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', totalBudget: 50000,
    vendors: [{ id: 'v1', name: 'Harvest Table', category: 'Catering', status: 'Considering', cost: 2400 }, { id: 'v2', name: 'Night Shift DJ', category: 'DJ', status: 'Booked', cost: 900 }],
    guests: [], budget: [], timeline: [] },
  { id: 'w-dry', name: 'Rain backup', type, date: dayIn(12), startTime: '15:00', startTimeSource: 'host', guestCount: 20, guestCountSource: 'host',
    venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', indoorOutdoor: 'outdoor',
    rainPlan: 'Move under the carport', dietaryNoted: true, guests: [], vendors: [], budget: [], timeline: [] },
];
const CASES = ALL_PLAYBOOKS.flatMap((pb) => statesFor(pb.type).map((ev) => [pb.type, ev]));

const numbersIn = (s) => (String(s).match(/\d[\d,]*/g) || []).map((n) => Number(n.replace(/,/g, '')));

// The plan's own figure behind each counted reason, from the readers the
// verdicts use (never from the reason's words).
const factFor = (ev, item) => {
  const plan = playbookFoodPlan(ev);
  switch (item.id) {
    // The menu step's own count (menuCallsIn: not the approach, not diets or allergies); with none open and diets
    // answered, the calls that are (12/29/2026: the reason said 5 over a menu step reading 3).
    case 'food': {
      const open = openFoodChoices(ev, plan);
      return [menuCallsIn(open, (foodApproach(ev) || {}).decisionId || null).length || open.length];
    }
    case 'shopping': return [linesLeftToBuy(plan, ev).length];
    // The verdict's own amount, as its ask states it; unset, the figure the
    // app suggests (the one the BUDGET slot shows), when it has one.
    case 'budget': return budgetFor(ev).isSet ? numbersIn(item.cueLabel || '')
      : (suggestedBudget(ev, null) ? [suggestedBudget(ev, null)] : []);
    case 'vendors': return [(ev.vendors || []).filter((v) => v && String(v.name || '').trim() && !isVendorSettled(v)).length];
    default: return [];
  }
};

describe('every open part says why, from the plan’s own facts', () => {
  test('the sweep reaches every kind of open part', () => {
    const seen = new Set();
    for (const [, ev] of CASES) for (const it of deriveEventPhaseProgress(ev, NOW).items) if (!it.handled) seen.add(it.id);
    // Premise: the sweep is not vacuous.
    for (const id of ['datetime', 'location', 'headcount', 'food', 'shopping', 'vendors', 'budget']) expect(seen).toContain(id);
  });

  test.each(CASES)('%s: an open part has a reason, a handled one has none', (type, ev) => {
    const items = deriveEventPhaseProgress(ev, NOW).items;
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      if (it.handled) expect([it.id, it.why]).toEqual([it.id, null]);
      else expect([it.id, typeof it.why === 'string' && it.why.trim().length > 0]).toEqual([it.id, true]);
    }
  });

  test.each(CASES)('%s: a reason names the plan’s real count or amount, never an invented one', (type, ev) => {
    for (const it of deriveEventPhaseProgress(ev, NOW).items) {
      if (it.handled) continue;
      const said = numbersIn(it.why);
      const facts = factFor(ev, it);
      // A part open on a count names it, and it is the plan's (an unset budget
      // and unasked diets have no count to name).
      // (A chosen caterer not yet booked names the caterer, not a count.)
      const counted = ['food', 'shopping'].includes(it.id) || (it.id === 'vendors' && !/not booked$/.test(it.why))
        || (it.id === 'budget' && facts.length > 0);
      if (counted && !(it.id === 'food' && /^Diets/.test(it.why))) {
        expect([it.id, said.length > 0]).toEqual([it.id, true]);
      }
      for (const n of said) expect([it.id, it.why, facts]).toEqual([it.id, it.why, expect.arrayContaining([n])]);
    }
  });

  test.each(CASES)('%s: the reason rides unchanged to the parts progress and the ribbon', (type, ev) => {
    const cues = deriveEventPhaseProgress(ev, NOW);
    const pp = planPartsProgress(cues);
    const rib = planRibbon(cues, null);
    for (const it of cues.items) {
      expect(pp.parts.find((p) => p.id === it.id).why).toBe(it.why);
      expect(rib.parts.find((p) => p.id === it.id).why).toBe(it.why);
    }
  });
});

describe('the reasons the owner approved, on a backyard birthday five days out', () => {
  const ev = {
    id: 'rosa-bb', name: 'Rosa’s backyard birthday', type: 'Birthday Party', date: dayIn(5), startTime: '15:00', startTimeSource: 'host',
    venueKind: 'home', venue: 'Home', indoorOutdoor: 'outdoor', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA',
    guestMode: 'list', guestCount: 30, guestCountSource: 'host', totalBudget: 400, rainPlan: 'Move under the carport',
    guests: [{ id: 'g0', name: 'Ada Pine', email: 'ada@example.com', rsvp: 'Yes' }], vendors: [], budget: [], timeline: [],
  };
  test('Food, Shopping and Budget say how much; the handled parts say nothing', () => {
    const items = deriveEventPhaseProgress(ev, NOW).items;
    const by = Object.fromEntries(items.map((it) => [it.id, it]));
    expect(by.rain.handled).toBe(true);
    expect(by.rain.why).toBeNull();
    expect(by.food.why).toMatch(/^\d+ menu choices? left · diets$/);
    expect(by.shopping.why).toMatch(/^\d+ to buy$/);
    expect(by.budget.why).toMatch(/^\$[\d,]+ over$/);
    expect(numbersIn(by.budget.why)).toEqual(numbersIn(by.budget.cueLabel));
  });
});

// THE PROPOSAL WINS (CI, PR #505, theBudgetSlotIsNotScolding): the reasons list
// said "Budget · Not set yet" one row above a BUDGET slot proposing $13,200,
// the blank-and-reprimand that spec exists to stop. Unset, the reason names
// the figure the app suggests, read from the same suggestedBudget the slot
// reads; only with nothing to propose does it say "Not set yet".
describe('an unset budget: the reason proposes when the app has a number', () => {
  test('a band to offer: "$N suggested", the slot figure', () => {
    const ev = { id: 'sf-80', name: 'Mom’s 80th', type: 'Birthday Party', date: dayIn(60), guestCount: 30, guestCountSource: 'host', guestMode: 'count',
      venueCity: 'Santa Fe', venueState: 'NM', guests: [], vendors: [], budget: [], timeline: [] };
    const n = suggestedBudget(ev, null);
    expect(n).toBeGreaterThan(0); // premise: there is a number to propose
    const it = deriveEventPhaseProgress(ev, NOW).items.find((i) => i.id === 'budget');
    expect(it.handled).toBe(false);
    expect(it.why).toBe(`$${n.toLocaleString()} suggested`);
    expect(it.why).not.toMatch(/not set/i);
  });
  test('nothing to offer: it still says "Not set yet"', () => {
    const ev = { id: 'bare', name: 'Bare event', type: 'Birthday', date: '2027-06-17', venueCity: 'Annapolis', state: 'MD',
      guestMode: 'count', guestCount: 0, budget: [], vendors: [], guests: [] };
    expect(suggestedBudget(ev, null)).toBeNull(); // premise
    const it = deriveEventPhaseProgress(ev, NOW).items.find((i) => i.id === 'budget');
    expect(it.why).toBe('Not set yet');
  });
});
