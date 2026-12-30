// WHO BRINGS IT (owner, 12/30/2026: "it needs to be systematic, these choices
// affect budget, money, helpers"). Every surface that shows money or a helper
// count is checked after a claim and after the un-claim.
import { ALL_PLAYBOOKS, playbookFoodPlan, playbookCapacity, namedHelperCount } from '../playbooks';
import { canBeNamed, handOffRows, namedRows, nameFoodPatch, handBackPatch, nameGearPatch, CATERING_LINE_ID } from '../whoBrings';
import { deriveHelperResponsibilities, guestHelperRoles } from '../helperResponsibility';
import { hostSpending } from '../hostSpending';
import { shoppingSpent } from '../shoppingSpent';
import { bringingRows, bringingTally } from '../foodBringing';
import { readSplit, settle } from '../costSplit';

const WORK = ['Board Meeting', 'Conference', 'Client Dinner', 'Fundraiser / Gala'];
const types = Object.values(ALL_PLAYBOOKS).map((p) => p.type);
const EV = (type, extra = {}) => ({
  id: 'wb', type, date: '2027-06-12', guestMode: 'count', guestEstimate: 24, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Lee Park', rsvp: 'Yes' }], ...extra,
});
const eff = (i) => (i.locked != null ? i.locked : i.low);
const hers = (plan) => plan.list.filter((i) => !i.skipped && !i.excludeFromFoodTotal).reduce((s, i) => s + eff(i), 0);
const withPatch = (ev, patch) => ({ ...ev, ...patch });
const listTypes = types.filter((t) => { const p = playbookFoodPlan(EV(t)); return p && p.list.length; });

test('premise: the lists this covers', () => { expect(listTypes.length).toBeGreaterThanOrEqual(45); });

describe('the control', () => {
  test('every food, dessert, drink, ice and supply row can be handed off; the caterer line never', () => {
    const missing = [];
    for (const t of listTypes) {
      const ev = EV(t);
      const plan = playbookFoodPlan(ev);
      const offered = new Set(handOffRows(ev, plan).map((r) => r.id));
      for (const r of plan.list) {
        if (r.skipped || r.partOf || r.broughtByCommunity || r.id === CATERING_LINE_ID) continue;
        const hidden = WORK.includes(t) && r.group !== 'Supplies';
        if (offered.has(r.id) === hidden) missing.push(`${t}: ${r.id}`);
      }
      expect(offered.has(CATERING_LINE_ID)).toBe(false);
    }
    expect(missing).toEqual([]);
  });
  test('a catered plate does not offer the caterer line', () => {
    const ev = EV('Wedding', { foodChoices: { food_approach: 'Caterer' } });
    expect(canBeNamed(ev, { id: CATERING_LINE_ID, group: 'Food' })).toBe(false);
  });
});

describe('a claim takes exactly its row off the money, and the un-claim puts it back', () => {
  test('every offered row in every list, supplies included', () => {
    const wrong = [];
    for (const t of listTypes) {
      const ev = EV(t);
      const plan = playbookFoodPlan(ev);
      for (const r of handOffRows(ev, plan)) {
        const claimed = withPatch(ev, nameFoodPatch(ev, r.id, 'Lee Park'));
        const p2 = playbookFoodPlan(claimed);
        const gone = plan.list.filter((i) => i.id === r.id || i.partOf === r.id).reduce((s, i) => s + (i.skipped ? 0 : eff(i)), 0);
        if (Math.abs(hers(plan) - hers(p2) - gone) > 0.01) wrong.push(`${t}: ${r.id} dropped ${hers(plan) - hers(p2)} of ${gone}`);
        const back = playbookFoodPlan(withPatch(claimed, handBackPatch(claimed, r.id)));
        if (Math.abs(hers(back) - hers(plan)) > 0.01) wrong.push(`${t}: ${r.id} did not come back`);
      }
    }
    expect(wrong).toEqual([]);
  });
  test('a price she typed does not stay on a row someone else took', () => {
    const base = EV('The Cookout');
    const drink = handOffRows(base, playbookFoodPlan(base)).find((r) => r.group === 'Drinks' && r.low > 0);
    const ev = { ...base, foodLocked: { [drink.id]: 90 }, foodReal: { [drink.id]: true } };
    const claimed = withPatch(ev, nameFoodPatch(ev, drink.id, 'Lee Park'));
    expect(playbookFoodPlan(claimed).foodLow).toBe(playbookFoodPlan(withPatch(base, nameFoodPatch(base, drink.id, 'Lee Park'))).foodLow);
  });
});

describe('every money and count surface agrees, claim and un-claim', () => {
  const base = EV('The Cookout', { costSplit: { people: [{ id: 'a', name: 'Ana' }], expenses: [] } });
  const plan0 = playbookFoodPlan(base);
  const pick = (g) => handOffRows(base, plan0).find((r) => r.group === g && r.low > 0);
  test.each(['Food', 'Drinks', 'Supplies'])('%s', (group) => {
    const r = pick(group);
    const ev = { ...base, costSplit: { people: [{ id: 'a', name: 'Ana' }], expenses: [{ id: 'x', who: 'a', what: 'it', amount: 20, dishId: r.id }] } };
    const claimed = withPatch(ev, nameFoodPatch(ev, r.id, 'Lee Park'));
    const back = withPatch(claimed, handBackPatch(claimed, r.id));
    const read = (e) => {
      const plan = playbookFoodPlan(e);
      const money = hostSpending(e, { plan });
      const shop = shoppingSpent(e, plan);
      return {
        expected: money.expected, listTotal: shop.listTotal, shoppingCount: plan.shoppingCount,
        suppliesCount: plan.suppliesCount, bringing: bringingRows(plan).map((x) => x.id), tally: bringingTally(plan),
        split: settle(readSplit(e, plan)).total,
        count: namedHelperCount(e), listed: deriveHelperResponsibilities(e).helpers.length,
        guestRows: guestHelperRoles(e, 'g1').map((x) => x.itemId),
      };
    };
    const a = read(ev); const b = read(claimed); const c = read(back);
    expect(c).toEqual(a);
    expect(b.listTotal).toBeLessThan(a.listTotal);
    expect(b.expected).toBeLessThan(a.expected);
    expect(b.shoppingCount).toBe(a.shoppingCount - 1 - plan0.list.filter((i) => i.partOf === r.id && !i.skipped).length);
    if (group === 'Supplies') expect(b.suppliesCount).toBeLessThan(a.suppliesCount);
    expect(b.bringing).toContain(r.id);
    expect(b.tally.named).toBe(a.tally.named + 1);
    expect(b.split).toBeLessThan(a.split);
    expect([b.count, b.listed]).toEqual([1, 1]);
    expect(b.guestRows).toContain(r.id);
  });
});

describe('the helper count is the helpers listed: no ghosts', () => {
  const agree = (e) => [namedHelperCount(e), deriveHelperResponsibilities(e).helpers.length];
  test('a name on the caterer line', () => {
    expect(agree(EV('The Cookout', { foodOwner: { [CATERING_LINE_ID]: 'Lee Park' } }))).toEqual([0, 0]);
  });
  test('a name whose row left the list', () => {
    expect(agree(EV('The Cookout', { foodOwner: { p_not_on_this_list: 'Lee Park' } }))).toEqual([0, 0]);
  });
  test('a supply, and gear, claimed and un-claimed', () => {
    const ev = EV('The Cookout');
    const sup = handOffRows(ev, playbookFoodPlan(ev)).find((r) => r.group === 'Supplies');
    const gear = playbookCapacity(ev).items.find((i) => !i.skipped);
    const s = withPatch(ev, nameFoodPatch(ev, sup.id, 'Lee Park'));
    expect(agree(s)).toEqual([1, 1]);
    const g = withPatch(s, nameGearPatch(s, gear.key, 'Sam Roy'));
    expect(agree(g)).toEqual([2, 2]);
    expect([...new Set(namedRows(g, playbookFoodPlan(g), playbookCapacity(g)).map((x) => x.kind))].sort()).toEqual(['food', 'gear']);
    expect(agree(withPatch(g, nameGearPatch(g, gear.key, '')))).toEqual([1, 1]);
    expect(agree(withPatch(s, handBackPatch(s, sup.id)))).toEqual([0, 0]);
  });
});
