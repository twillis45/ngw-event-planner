// ─── AN ESTIMATE ALWAYS SAYS SO (app-wide pass, 2026-07-29) ────────────────
//
// Host ruling: "be consistent with information to host so they understand what
// is an estimate." UX_08 states the standard outright: "Never display an
// estimate without the marker."
//
// The offender was `committed` — the "spoken for" headline. It is a MIXTURE:
// money genuinely spent, PLUS every not-yet-bought term, and those are all
// plan-priced guesses. It rendered bare in three places and fed two derived
// headroom lines, so a plan whose food and supplies were entirely estimated
// read exactly as firm as one paid in full.
//
// Since the ruling of 12/16/2026 nothing unpaid-for is in `committed` from the
// lists, so the share is read off `expected`: this gate holds that the estimated
// share is a real, derived, single-sourced number. The shell can then say so
// without composing it (the same reason `uncommitted` is derived in there).
const { hostSpending } = require('../hostSpending');
const { playbookFoodPlan } = require('../playbooks');

const base = (over) => ({
  id: 'ev-est-test',
  type: 'The Cookout',
  date: '2027-08-22',
  venue: 'Backyard',
  guestMode: 'count',
  guestEstimate: 30,
  totalBudget: 4000,
  budget: [],
  vendors: [],
  guests: [],
  ...over,
});

describe('the estimated share of the plan’s total is derived, not guessed at by readers', () => {
  it('reports an expectedEstimated that is a real slice of expected', () => {
    const s = hostSpending(base());
    expect(s).toBeTruthy();
    expect(typeof s.expectedEstimated).toBe('number');
    expect(s.expectedEstimated).toBeGreaterThanOrEqual(0);
    // Never exceeds the number it is a share OF — the bug this clamp prevents
    // would print "more estimated than expected".
    expect(s.expectedEstimated).toBeLessThanOrEqual(s.expected);
  });

  it('a plan-priced event with nothing bought is mostly estimate', () => {
    const s = hostSpending(base());
    // A fresh cookout: the food/supplies/capacity terms are all still guesses.
    expect(s.expected).toBeGreaterThan(0);
    expect(s.expectedEstimated).toBeGreaterThan(0);
  });

  it('never counts vendor balances or a chosen stay as an estimate', () => {
    // Those are contracted / real listed figures — the app is not guessing at
    // them, so they must not inflate the "still an estimate" claim.
    const withVendor = base({
      vendors: [{ id: 'v1', name: 'Hearthstone', status: 'Booked', cost: 2000, depositAmt: 500, depositPaid: true, balancePaid: false }],
    });
    const a = hostSpending(base());
    const b = hostSpending(withVendor);
    expect(b.vendorOwed).toBeGreaterThan(0);
    // The vendor's outstanding balance raised `committed`…
    expect(b.committed).toBeGreaterThan(a.committed);
    // …but not the estimated share.
    expect(b.expectedEstimated).toBe(a.expectedEstimated);
  });

  it('a tick with no price she paid stays in the estimated share, so it is never understated', () => {
    const open = hostSpending(base());
    const line = playbookFoodPlan(base(), { priceFactor: 1 }).list.find((i) => i.group !== 'Supplies' && !i.skipped && i.high > 0);
    const s = hostSpending(base({ foodGot: { [line.id]: true } }));
    expect(s.unpricedItems).toBe(1);
    expect(s.expectedEstimated).toBe(open.expectedEstimated);
  });
});
