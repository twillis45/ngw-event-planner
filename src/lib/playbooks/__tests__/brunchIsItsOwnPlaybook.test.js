// A BRUNCH IS ITS OWN PLAYBOOK (owner, 12/12/2026: "There is not Brunch event
// and playbook."). Brunch was an alias of Dinner Party. It is now its own type,
// registered at every point an event type is enumerated, and its food list is
// sized from the headcount and priced only from sources already registered.
// Made-up names only.
import { ALL_PLAYBOOKS, getPlaybook, playbookFoodPlan, playbookRunOfShow } from '../index';
import { priceBasisFor } from '../../priceBasis';
import { resolveCanonicalType, EVENT_TAXONOMY, budgetFamilyFor, intakeFamilyFor } from '../../eventTaxonomyAdapter';
import { parseSmartEventText, HOST_TYPES } from '../../smartParseEvent';
import { proposeStartTime } from '../../startTime';
import { estimateTotalRange } from '../../budgetEstimator/totalEstimate';
import { getStandardLeadDays, isGroundedLead } from '../../workflowCompression';
import { familyFor } from '../../knowledge/claimFamilies';
import { KNOWLEDGE_DOMAINS } from '../../knowledge/domain';
import { localISO } from '../../dates';
import { storeSearchTerm } from '../../knowledge/storeUnitMap';

const future = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return localISO(d); })();
const ev = (extra) => ({ id: 'b1', type: 'Brunch', date: future, guestMode: 'count', guestCount: 10, guestEstimate: 10, ...extra });
const line = (plan, id) => (plan.list || []).find((x) => x.id === id);
const shown = (plan) => (plan.list || []).filter((x) => !x.skipped);

describe('the type resolves', () => {
  test('"Brunch" is its own canonical type, not Dinner Party', () => {
    expect(resolveCanonicalType('Brunch')).toBe('Brunch');
    expect(EVENT_TAXONOMY.Brunch).toBeTruthy();
    expect(getPlaybook('Brunch').type).toBe('Brunch');
  });
  test('it sits with the at-home gatherings, home hosted', () => {
    expect(EVENT_TAXONOMY.Brunch.parent).toBe('At-Home Gatherings');
    expect(budgetFamilyFor('Brunch')).toBe('home_hosted');
    expect(intakeFamilyFor('Brunch')).toBe(intakeFamilyFor('Dinner Party'));
  });
  test.each([
    ["Mother's Day brunch for 12", 12],
    ['Easter brunch at my house, 16 people including 6 kids', 16],
    ['brunch for 10 on a Saturday', 10],
  ])('"%s" is a Brunch', (text, n) => {
    const r = parseSmartEventText(text);
    expect(r.type).toBe('Brunch');
    expect(Number(r.guests || r.guestCount)).toBe(n);
  });
  test('a brunch never opens on a grill', () => {
    const options = getPlaybook('Brunch').decisions.flatMap((d) => d.options || []);
    expect(options.filter((o) => /grill/i.test(String(o)))).toEqual([]);
  });
  test('an Nth birthday brunch is still a birthday', () => {
    expect(parseSmartEventText('50th birthday brunch for 20').type).toBe('Birthday');
  });
});

describe('it is registered', () => {
  test('in ALL_PLAYBOOKS and the create flow\'s occasion list', () => {
    expect(ALL_PLAYBOOKS.map((p) => p.type)).toContain('Brunch');
    expect(HOST_TYPES).toContain('Brunch');
  });
  test('the standard lead is the casual-invite window, grounded', () => {
    expect(getStandardLeadDays('Brunch')).toBe(21);
    expect(isGroundedLead('Brunch')).toBe(true);
  });
  test('its ice line belongs to the ice claim family', () => {
    expect(familyFor('Brunch', 'p_ice')).toBeTruthy();
  });
  test('it is in the intimate-gatherings knowledge domain', () => {
    expect(KNOWLEDGE_DOMAINS.find((d) => d.id === 'intimate-gatherings').playbookTypes).toContain('Brunch');
  });
});

describe('the estimate is a morning one, from the playbook', () => {
  test('priced from the Brunch per-guest band with the morning factor', () => {
    const morning = estimateTotalRange({ type: 'Brunch', guestCount: 40, timeOfDay: 'morning' });
    const afternoon = estimateTotalRange({ type: 'Brunch', guestCount: 40, timeOfDay: 'afternoon' });
    expect(morning.provenanceKeys).toContain('budget.playbookPerGuestCost');
    expect(morning.provenanceKeys).not.toContain('budget.perHeadByFamily');
    expect(morning.highTotal).toBeLessThan(afternoon.highTotal);
  });
  test('the start time a brunch is offered is in the morning', () => {
    const p = proposeStartTime({ type: 'Brunch', date: future });
    expect(JSON.stringify(p)).toMatch(/\b(8|9|10|11):\d\d\s*AM\b|"morning"/i);
  });
});

describe('the food list', () => {
  test('sizes eggs to the headcount the plan feeds: 2 a guest', () => {
    for (const n of [10, 24]) {
      const plan = playbookFoodPlan(ev({ guestCount: n, guestEstimate: n }));
      expect(plan.guests).toBeGreaterThanOrEqual(n);
      expect(line(plan, 'p_eggs').qty).toBe(2 * plan.guests);
    }
  });
  test('has a main, sides, drinks and supplies', () => {
    const plan = playbookFoodPlan(ev());
    for (const id of ['p_eggs', 'p_protein_ham', 'p_potatoes', 'p_fruit', 'p_bread', 'p_coffee', 'p_juice', 'p_bubbly', 'p_tableware']) {
      expect([id, !!line(plan, id)]).toEqual([id, true]);
    }
  });
  test('no price is invented: every priced line cites a registered source', () => {
    const plan = playbookFoodPlan(ev({ foodChoices: { drinks: 'Mimosa + Bloody Mary bar' } }));
    const priced = shown(plan).filter((l) => Number(l.high) > 0 || Number(l.low) > 0);
    expect(priced.length).toBeGreaterThan(8);
    const uncited = priced.filter((l) => (priceBasisFor(l, 'Brunch') || {}).kind !== 'cited').map((l) => l.id);
    expect(uncited).toEqual([]);
  });
  test('the drinks call adds or drops the bar lines', () => {
    const bloody = playbookFoodPlan(ev({ foodChoices: { drinks: 'Mimosa + Bloody Mary bar' } }));
    expect(line(bloody, 'p_bloody')).toBeTruthy();
    expect(line(playbookFoodPlan(ev()), 'p_bloody')).toBeUndefined();
    const dry = playbookFoodPlan(ev({ foodChoices: { drinks: 'No alcohol (coffee, tea and juice)' } }));
    expect(shown(dry).find((l) => l.id === 'p_bubbly')).toBeUndefined();
    expect(shown(dry).find((l) => l.id === 'p_coffee')).toBeTruthy();
    expect(shown(dry).find((l) => l.id === 'p_juice')).toBeTruthy();
  });
  test('all savory drops the sweet bake', () => {
    expect(line(playbookFoodPlan(ev({ foodChoices: { sweet_savory: 'All savory, no sweet dish' } })), 'p_bread')).toBeUndefined();
  });
  test('vegetarian guests get the frittata, sized to their count', () => {
    const plan = playbookFoodPlan(ev({ dietCounts: { Vegetarian: 2 } }));
    expect(line(plan, 'diet-veg').qty).toBe(2);
    expect(line(plan, 'diet-veg').item).toMatch(/^Spinach & feta frittata/);
  });
  test('a vegan guest gets the tofu scramble', () => {
    expect(line(playbookFoodPlan(ev({ dietCounts: { Vegan: 1 } })), 'diet-veg').item).toMatch(/^Tofu scramble/);
  });
  test('a pescatarian guest on the list gets the brunch fish main, not a fish fry fillet', () => {
    const plan = playbookFoodPlan(ev({ guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes', meal: 'Pescatarian' }] }));
    const fish = line(plan, 'diet-fish');
    expect(fish.item).toMatch(/^Salmon fillet/);
    expect(fish.qty).toBeCloseTo(0.33, 2);
    expect(priceBasisFor(fish, 'Brunch').kind).toBe('cited');
    expect(storeSearchTerm(fish)).toBe('salmon fillets');
  });
});

describe('the timeline', () => {
  test('an 11 a.m. brunch is back-timed from the doors: oven on at 8, the egg dish out at 10:45', () => {
    const ros = playbookRunOfShow(ev({ startTime: '11:00' })) || [];
    const at = (re) => (ros.find((r) => re.test(r.segment)) || {}).time;
    expect(at(/^Oven on/)).toBe('08:00');
    expect(at(/^Egg dish out of the oven/)).toBe('10:45');
    expect(at(/^Doors/)).toBe('11:00');
  });
});
