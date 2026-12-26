// Owner approved 12/25/2026: when only estimates are over, the words are
// "expected costs are $80 over your budget", never "spending is … over" (the
// brunch with $0 spent). Money really spent over budget still says spending.
// One source: lib/budgetCopy budgetOver + overBudgetClause.
import fs from 'fs';
import path from 'path';
import { heroStatusLine } from '../heroStatusLine';
import { answerPlanQuestion } from '../askPlan';
import { budgetOver, overBudgetClause } from '../budgetCopy';

const usd = (n) => `$${n}`;
const ESTIMATES = { planned: 300, expected: 380, committed: 0, spent: 0, spentEstimated: 0 };
const SPENT = { planned: 300, expected: 420, committed: 350, spent: 350 };
const said = (money) => ({
  hero: heroStatusLine({ compressed: true, ...budgetOver(money), fmt: usd }).text,
  beat: overBudgetClause(budgetOver(money)),
  left: answerPlanQuestion('how much is left?', { money }),
});

describe('nothing spent, the plan expects more than the budget', () => {
  test('no surface says "spending" or "spoken for"', () => {
    const s = said(ESTIMATES);
    for (const text of [s.hero, s.beat, s.left.answer, ...s.left.basis]) expect(text).not.toMatch(/spending|spoken for/i);
  });
  test('each says what is expected', () => {
    const s = said(ESTIMATES);
    expect(s.hero).toBe('The date is close, and expected costs are $80 over your budget.');
    expect(s.beat).toBe('expected costs are over your budget');
    expect(s.left.answer).toBe('Your plan is expected to cost $380, $80 over your $300 budget.');
  });
  test('under budget, "what\'s left" is measured against the expected cost', () => {
    const r = answerPlanQuestion("what's left?", { money: { ...ESTIMATES, planned: 500 } });
    expect(r.answer).toBe('About $120 left after what the plan is expected to cost.');
  });
});

describe('money really spent over the budget', () => {
  test('still says spending, with what was spent over', () => {
    const s = said(SPENT);
    expect(s.hero).toBe('The date is close, and spending is $50 over your budget.');
    expect(s.beat).toBe('spending is over your budget');
    expect(s.left.answer).toBe('Spending is $50 over your $300 budget.');
  });
});

test('only budgetCopy words an overspend as spending, and nothing says it is unspoken for', () => {
  const roots = ['src/lib', 'hostv2/src'].map((d) => path.resolve(__dirname, '../../..', d));
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === '__tests__' || e.name === 'node_modules') return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return /\.jsx?$/.test(e.name) ? [p] : [];
  });
  const hits = roots.flatMap(walk)
    .filter((f) => !f.endsWith(`${path.sep}budgetCopy.js`))
    .flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
      .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l) && /[`'"][^`'"]*(spending is\b.*\b(over|past)\b|isn.t spoken for)/i.test(l))
      .map((l) => `${path.basename(f)}: ${l.trim()}`));
  expect(hits).toEqual([]);
});
