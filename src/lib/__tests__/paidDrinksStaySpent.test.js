// ─── WHAT SHE PAID STAYS SPENT, WHATEVER THE DRINKS ANSWER (12/31/2026) ──────
// $30 paid for a drink, the answer changed to BYOB, "guests bring" or dry, and
// "spent" read $0: the answer took the row off the list before the money was
// counted. Every playbook's drinks call, from every answer to every answer.
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { shoppingSpent } from '../shoppingSpent';

const callOf = (pb) => (pb.decisions || []).find((d) => d && d.drinksCall === true);
const WITH_CALL = ALL_PLAYBOOKS.filter(callOf).map((pb) => [pb.type, callOf(pb)]);
const event = (type, id, pick) => ({
  id: 'pd', type, date: '2027-06-12', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host',
  foodChoices: { [id]: pick },
});
const spent = (ev) => shoppingSpent(ev, playbookFoodPlan(ev)).total;
// Every row she could have bought under this answer, paid at $10.
const payAll = (ev) => {
  const rows = playbookFoodPlan(ev).list.filter((r) => !r.skipped && !r.friendBrings && !r.broughtByCommunity);
  const by = (v) => Object.fromEntries(rows.map((r) => [r.id, v]));
  return { ...ev, foodGot: by(true), foodReal: by(true), foodLocked: by(10) };
};

test('premise: the playbooks with a drinks call', () => {
  expect(WITH_CALL.length).toBeGreaterThanOrEqual(25);
});

test.each(WITH_CALL)('%s: paid money is counted under every drinks answer', (type, call) => {
  const lost = [];
  // Some answer must have something to pay, or the loop proves nothing. (Client
  // Dinner's "No alcohol" lists no priced row.)
  expect(call.options.some((o) => spent(payAll(event(type, call.id, o))) > 0)).toBe(true);
  for (const from of call.options) {
    const paid = payAll(event(type, call.id, from));
    const had = spent(paid);
    for (const to of call.options) {
      const got = spent({ ...paid, foodChoices: { [call.id]: to } });
      if (got !== had) lost.push(`${from} -> ${to}: $${had} became $${got}`);
    }
  }
  expect(lost).toEqual([]);
});
