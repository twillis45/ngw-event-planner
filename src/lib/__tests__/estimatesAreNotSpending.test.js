// Owner approved 12/25/2026: "expected costs are $80 over your budget", never
// "spending is … over". Only those words were approved, so every surface shows
// the ONE expected figure (owner basis 11/22/2026), money already spent or not.
// Wording: lib/budgetCopy expectedOverClause. The source scan lives in
// hostv2/test/estimatesAreNeverSpending.test.mjs.
import { heroStatusLine } from '../heroStatusLine';
import { answerPlanQuestion } from '../askPlan';
import { expectedHeadroom, expectedOverClause, budgetHeroCopy } from '../budgetCopy';
import { hostSpending } from '../hostSpending';

const usd = (n) => `$${n}`;
const ESTIMATES = { planned: 300, expected: 380, committed: 0, spent: 0, spentEstimated: 0 };

// $300 budget, a $350 Catering row already paid: spent alone is over.
const PAID = {
  id: 'ens-brunch', name: 'Brunch', type: 'Brunch', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host',
  totalBudget: 300, budget: [{ id: 'c', category: 'Catering', budgeted: 350, actual: 350 }],
};

const said = (money) => ({
  hero: heroStatusLine({ compressed: true, overBy: -expectedHeadroom(money), fmt: usd }).text,
  left: answerPlanQuestion('how much is left?', { money }),
  over: answerPlanQuestion('am I over budget?', { money }),
});

describe('nothing spent, the plan expects more than the budget', () => {
  test('no surface says "spending" or "spoken for"', () => {
    const s = said(ESTIMATES);
    for (const text of [s.hero, expectedOverClause(), s.left.answer, ...s.left.basis]) expect(text).not.toMatch(/spending|spoken for/i);
  });
  test('each says what is expected', () => {
    const s = said(ESTIMATES);
    expect(s.hero).toBe('The date is close, and expected costs are $80 over your budget.');
    expect(expectedOverClause()).toBe('expected costs are over your budget');
    expect(s.left.answer).toBe('Your plan is expected to cost $380, $80 over your $300 budget.');
  });
  test('under budget, "what\'s left" is measured against the expected cost', () => {
    const r = answerPlanQuestion("what's left?", { money: { ...ESTIMATES, planned: 500 } });
    expect(r.answer).toBe('About $120 left after what the plan is expected to cost.');
  });
});

describe('$300 budget with $350 already spent', () => {
  const sp = hostSpending(PAID);
  const money = { ...sp, planned: sp.total };
  const by = Math.round(-expectedHeadroom(money));
  const figure = `$${by.toLocaleString('en-US')}`;

  test('the fixture is the case: spent is over, expected is higher still', () => {
    expect([money.planned, money.spent]).toEqual([300, 350]);
    expect(by).toBeGreaterThan(money.spent - money.planned);
  });
  test('hero, "what\'s left", "am I over" and the money card give the one expected figure', () => {
    const s = said(money);
    expect(s.hero).toBe(`The date is close, and expected costs are $${by} over your budget.`);
    expect(s.left.answer).toBe(`Your plan is expected to cost $${(300 + by).toLocaleString('en-US')}, ${figure} over your $300 budget.`);
    expect(s.over.answer).toBe(`You're about ${figure} over your $300 budget.`);
    expect(budgetHeroCopy(PAID).title).toBe(`Expected costs are ${figure} over your budget.`);
    for (const text of [s.hero, s.left.answer, s.over.answer]) expect(text).not.toMatch(/spending|\$50\b/i);
  });
});
