// 3.2 (CHECKS-batch1 decision 1): the lit suggestion is the plan's own total, rounded up, not the usual
// range far above it. With a booking out the plan has no total yet, so the middle stays lit.
import { budgetChoices } from '../budgetChoices';
import { budgetProposalCta } from '../budgetCopy';
import { hostSpending } from '../hostSpending';
import { ALL_PLAYBOOKS } from '../playbooks';

const PLAYBOOK_TYPES = ALL_PLAYBOOKS.map((p) => p.type);

const make = (type, guestCount) => ({ id: 'e', type, date: '2027-01-21', guestCount, city: 'Denver', state: 'CO' });

test('the reported birthday: $1,112 is offered $1,200, not the middle of the range', () => {
  expect(budgetProposalCta(1112, 4300)).toEqual({ lit: 1200, alt: 4300 });
});

describe.each(PLAYBOOK_TYPES)('%s', (type) => {
  test.each([2, 20, 120])('at %i guests', (n) => {
    const ev = make(type, n);
    const bc = budgetChoices(ev);
    if (!bc) return;
    const s = hostSpending(ev);
    const own = Math.ceil(Math.round(s.expected) / 100) * 100;
    if (own > 0 && !s.leftOut.length) expect(bc.cta.lit).toBe(own);
    else expect(bc.cta.lit).toBe(Math.max(bc.typical, own));
    expect(bc.choices.filter((c) => c.lit).map((c) => c.amount)).toEqual([bc.cta.lit]);
    if (s.leftOut.length) expect([bc.ask.tag, bc.ask.grounding, ...bc.choices.flatMap((c) => [c.label, c.note])].join(' ')).not.toMatch(/covers your plan/i);
  });
});
