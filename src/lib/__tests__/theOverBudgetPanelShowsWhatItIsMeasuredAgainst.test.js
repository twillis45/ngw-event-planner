// THE OVER-BUDGET PANEL SHOWS WHAT IT IS MEASURED AGAINST (owner-approved
// renders, 12/4/2026). Live: the hero said "Bring the plan inside your
// budget." and the Where you stand line read "$0 spoken for · $77 spent (est.)
// · $24 over, expected" — the expected total the overrun is measured against
// was never printed, so $77 of $200 read as under budget. The panel names both
// figures, the bar, and the expected cost by part, from hostSpending only.
import { budgetOverPanel, moneyPartLabel, moneyPartKind, openStepsNeedYou } from '../budgetOverPanel';
import { hostSpending } from '../hostSpending';
import { openFoodChoices } from '../playbooks';

const cat = (label, expected, extra = {}) => ({ label, source: 'estimate', expected, spent: 0, spentEstimated: 0, ...extra });
// The owner's live figures: $224 expected, all estimate; $77 bought, all estimated.
const LIVE = {
  expected: 224, expectedEstimated: 224, spent: 77, spentEstimated: 77,
  categories: [
    cat('Catering', 120, { spent: 60, spentEstimated: 60 }),
    cat('Bar / Beverage', 40, { spent: 17, spentEstimated: 17 }),
    cat('Supplies', 34),
    cat('Rentals', 30),
  ],
};

describe('when the plan is expected over the budget', () => {
  const p = budgetOverPanel({ planned: 200, spend: LIVE });

  test('the sentence names the expected cost and the budget, with the est. mark', () => {
    expect(p.sentence).toBe('The plan is expected to cost $224 (est.). Your budget is $200.');
  });

  test('the head is the overrun, and beside it the two figures it is measured on', () => {
    expect(p.head).toBe('$24 over, expected');
    expect(p.figures).toBe('Expected $224 / Budget $200');
  });

  test('the bar: bought so far, still expected, and the budget line, on one scale', () => {
    // The scale is the larger of expected and budget, so nothing clips.
    expect(p.bar.boughtPct).toBeCloseTo((77 / 224) * 100, 5);
    expect(p.bar.stillPct).toBeCloseTo(((224 - 77) / 224) * 100, 5);
    expect(p.bar.budgetPct).toBeCloseTo((200 / 224) * 100, 5);
    expect(p.legend).toBe('$77 bought so far (est.)');
  });

  test('the parts are hostSpending’s own, in host words, biggest first', () => {
    expect(p.parts.map((x) => [x.label, x.amount, x.onList])).toEqual([
      ['Food', 120, true], ['Drinks', 40, true], ['Supplies', 34, true], ['Rentals', 30, false],
    ]);
  });

  test('list parts carry expected cost, so trimming the list is the main action', () => {
    expect(p.trimMain).toBe(true);
  });
});

test('never invents a part: a part with nothing expected is not shown', () => {
  const p = budgetOverPanel({ planned: 100, spend: { expected: 150, expectedEstimated: 0, spent: 0, spentEstimated: 0,
    categories: [cat('Rentals', 150), cat('Supplies', 0, { spent: 0 })] } });
  expect(p.parts.map((x) => x.label)).toEqual(['Rentals']);
});

test('with no list part carrying expected cost, Change the budget is the main action', () => {
  const p = budgetOverPanel({ planned: 500, spend: { expected: 900, expectedEstimated: 0, spent: 300, spentEstimated: 0,
    categories: [{ label: 'DJ', source: 'vendor', expected: 900, spent: 300, spentEstimated: 0 }] } });
  expect(p.trimMain).toBe(false);
  expect(p.parts).toEqual([expect.objectContaining({ label: 'DJ', amount: 900, onList: false, kind: 'vendors' })]);
  // Nothing estimated: no est. mark anywhere.
  expect(p.sentence).toBe('The plan is expected to cost $900. Your budget is $500.');
  expect(p.legend).toBe('$300 bought so far');
});

test('a partly estimated figure says how much of it is an estimate', () => {
  const p = budgetOverPanel({ planned: 200, spend: { ...LIVE, expectedEstimated: 150, spentEstimated: 20 } });
  expect(p.sentence).toBe('The plan is expected to cost $224 ($150 est.). Your budget is $200.');
  expect(p.legend).toBe('$77 bought so far ($20 est.)');
});

test('no panel when the plan is inside the budget, at it, or when no budget is set', () => {
  expect(budgetOverPanel({ planned: 300, spend: LIVE })).toBeNull();
  expect(budgetOverPanel({ planned: 224, spend: LIVE })).toBeNull();
  expect(budgetOverPanel({ planned: 0, spend: LIVE })).toBeNull();
  expect(budgetOverPanel({ planned: 200, spend: null })).toBeNull();
});

test('host words: the list’s parts and the plan’s own terms', () => {
  expect(moneyPartLabel({ label: 'Catering', source: 'estimate' })).toBe('Food');
  expect(moneyPartLabel({ label: 'Bar / Beverage', source: 'estimate' })).toBe('Drinks');
  expect(moneyPartLabel({ label: 'Supplies', source: 'estimate' })).toBe('Supplies');
  expect(moneyPartLabel({ label: 'Rentals', source: 'estimate' })).toBe('Rentals');
  // A hired caterer's category is the host's own word for it.
  expect(moneyPartLabel({ label: 'Catering', source: 'vendor' })).toBe('Catering');
  expect(moneyPartKind({ label: 'Catering', source: 'estimate' })).toBe('food');
  expect(moneyPartKind({ label: 'Bar / Beverage', source: 'estimate' })).toBe('drinks');
  expect(moneyPartKind({ label: 'Rentals', source: 'estimate' })).toBe('space');
  expect(moneyPartKind({ label: 'Lodging', source: 'estimate' })).toBe('lodging');
  expect(moneyPartKind({ label: 'Venue', source: 'budget' })).toBe('budget');
});

// End to end on the engine: Friendsgiving for 15 at $200 with the menu set
// (the overrun fixture of aChoiceThatSetsTheCostLeadsTheOverrun).
test('on a real plan the panel reads hostSpending’s figures to the dollar', () => {
  let ev = { id: 'fg', name: 'My Friendsgiving', type: 'Friendsgiving', date: '2027-11-25', guestMode: 'count',
    guestEstimate: 15, guestCountSource: 'host', budget: [], vendors: [], guests: [], totalBudget: 200 };
  for (let k = 0; k < 12; k++) {
    const open = (openFoodChoices(ev) || []).filter((c) => (c.options || []).length && !/^dietary(_|$)/.test(c.id));
    if (!open.length) break;
    ev = { ...ev, foodChoices: { ...(ev.foodChoices || {}), [open[0].id]: open[0].options[0] } };
  }
  const spend = hostSpending(ev);
  const p = budgetOverPanel({ planned: 200, spend });
  expect(spend.expected).toBeGreaterThan(200);                      // premise
  expect(p.head).toBe(`$${Math.round(spend.expected - 200)} over, expected`);
  expect(p.figures).toBe(`Expected $${spend.expected} / Budget $200`);
  const sum = p.parts.reduce((s, x) => s + x.amount, 0);
  expect(sum).toBeCloseTo(spend.expected, 2);                       // the parts add up to the expected total
  expect(p.parts.map((x) => x.label)).toEqual(expect.arrayContaining(['Food', 'Supplies']));
  expect(p.trimMain).toBe(true);
});

describe('the open steps, named (replaces "dated work needs you now")', () => {
  test('two open steps', () => expect(openStepsNeedYou(['Shopping', 'Budget'])).toBe('Shopping and Budget need you'));
  test('one open step', () => expect(openStepsNeedYou(['Budget'])).toBe('Budget needs you'));
  test('three open steps', () => expect(openStepsNeedYou(['Food', 'Shopping', 'Budget'])).toBe('Food, Shopping and Budget need you'));
  test('none', () => expect(openStepsNeedYou([])).toBeNull());
});

describe('the plain sentence and the estimated parts (owner 12/11: "unclear — $ not shown")', () => {
  const MIXED = {
    expected: 952, expectedEstimated: 160, spent: 0, spentEstimated: 0,
    categories: [
      { label: 'Pitmaster / BBQ caterer', source: 'vendor', expected: 792, spent: 0 },
      cat('Catering', 160),
    ],
  };
  const p = budgetOverPanel({ planned: 400, spend: MIXED });
  test('says how much of the total is an estimate, in words', () => {
    expect(p.plain).toBe('Your plan adds up to $952 — $160 of that is estimated. Your budget is $400.');
  });
  test('all estimate says so', () => {
    expect(budgetOverPanel({ planned: 200, spend: LIVE }).plain).toBe('Your plan adds up to $224, all of it estimated. Your budget is $200.');
  });
  test('each part says whether its figure is estimated', () => {
    expect(p.parts.map((x) => [x.label, x.amount, x.estimated])).toEqual([['Pitmaster / BBQ caterer', 792, false], ['Food', 160, true]]);
  });
});
