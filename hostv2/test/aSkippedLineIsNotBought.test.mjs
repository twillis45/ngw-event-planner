// ─── W9: a line the host skipped is not on the list, so it is neither bought nor still to buy ───
// Checker 2 put the fault back (skipped lines counted as bought) and both the unit and the e2e stayed green: nothing
// ticked a line AND skipped it. A line ticked and then skipped leaves the count, the total, "left" and the money.
import { describe, it, expect } from 'vitest';
import { playbookFoodPlan } from '../../src/lib/playbooks/index.js';
import { foodStepWhy } from '../../src/lib/foodStepWhy.js';
import { groupMoney } from '../../src/lib/shoppingSpent.js';

const EV = { id: 'skip-bought', name: 'Cookout', type: 'The Cookout', date: '2027-06-14', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [],
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Full bar + punch', game_day: 'No — cookout only', fire_type: 'Charcoal' } };

describe('a skipped line is not bought', () => {
  it('the plan counts a ticked line as bought, and stops counting it (and removes it from the total) once it is skipped', () => {
    const ticked = playbookFoodPlan({ ...EV, foodGot: { p_ribs: true, p_chicken: true } });
    const skipped = playbookFoodPlan({ ...EV, foodGot: { p_ribs: true, p_chicken: true }, foodSkip: { p_chicken: true } });
    expect(ticked.shoppingBought).toBe(2);
    expect(skipped.shoppingBought, 'a ticked, then skipped, line is no longer bought').toBe(1);
    expect(skipped.shoppingCount, 'and it is no longer a line on the list').toBe(ticked.shoppingCount - 1);
  });
  it('the sentence never lists a skipped line as left, and the money counts it nowhere', () => {
    const items = [{ id: 'r', item: 'Ribs', low: 40, high: 60, got: false }, { id: 'c', item: 'Chicken', low: 20, high: 30, got: true, skipped: true, locked: 25 }, { id: 'p', item: 'Chips', low: 4, high: 6, got: false, skipped: true }];
    expect(foodStepWhy('bought', { lines: 1, bought: 0 }, items)).toBe('0 of 1 bought. Ribs are left.');
    // The money is the list's own count (ruling 1, 12/16/2026): the skipped, ticked, typed $25 is nowhere.
    const ev = { foodGot: { c: true }, foodLocked: { c: 25 }, foodReal: { c: true } };
    expect(groupMoney(ev, items)).toEqual({ paid: 0, planned: 50, unpriced: 0 });
  });
});
