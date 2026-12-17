// ─── A COUPLES TRIP'S MEALS ARE HONEST (couples food walk, 12/16/2026, gaps 1–4) ───
// 1. no kitchen → no shopping answer ("How it's sourced · Grocery · one-stop") on ANY stay that has no kitchen;
// 2. "Food across the trip" never prints a $0 nobody measured: included / not set / a real number;
// 3. a trip for two never says "group dinner", "group meal" or "at the house" (one source: tripCopy);
// 4. the stay card's intro and its list print ONE name for the stay.
// RED-PROOF: each block names the fault it guards; the same file fails on origin/neu-preview c2a06df5e (see docs/audits/2026-12-16_COUPLES_MEALS_FIX.md).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as stay from '@app/lib/stayTypes';
import * as food from '@app/lib/tripFood';
import * as copy from '@app/lib/tripCopy';
import { MEAL_PLANS } from '@app/lib/tripMeals';

const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, ...extra });
const couple = (extra) => trip('Couples Trip', extra);
const GROUPY = /group (?:dinner|meal)|at the house/i;
const read = (extra, type = 'Couples Trip') => { const ev = trip(type, extra); return food.tripFoodReading(ev, food.tripFoodMoney(ev, {})); };

describe('gap 1: no kitchen, no sourcing row', () => {
  for (const s of stay.STAY_TYPES.filter((x) => x.kitchen === false)) {
    it(`${s.id} (no kitchen) hides the sourcing row`, () => {
      expect(stay.noKitchenWords(couple({ stayType: s.id })).hideSourcing, s.id).toBe(true);
    });
  }
  it('a stay not told, with no kitchen, hides it too', () => expect(stay.noKitchenWords(couple({})).hideSourcing).toBe(true));
  it('the Food page reads ONE gate for both of its sourcing rows', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'PartsKitV2.jsx'), 'utf8');
    expect((src.match(/noKitchenWords\(event\)\.hideSourcing/g) || []).length).toBe(1);
    expect(src).toMatch(/const sourcingEl = showSourcing/);
  });
});

describe('gap 2: the food figure says what is known', () => {
  it('a hotel with nothing planned is "not set", never $0', () => expect(read({ stayType: 'hotel' }).kind).toBe('notSet'));
  it('no stay told and nothing planned is "not set"', () => expect(read({}).kind).toBe('notSet'));
  it('all-inclusive and a cruise say the stay serves the meals', () => {
    expect(read({ stayType: 'allInclusive' }).kind).toBe('included');
    expect(read({ stayType: 'cruise' }).kind).toBe('included');
  });
  it('a hotel where every meal is on their own is a real $0', () => {
    expect(read({ stayType: 'hotel', tripMeals: { plan: 'own' } }).kind).toBe('amount');
  });
  it('a rental where the meals are cooked at the house has no price source, so it is "not set", not $0', () => {
    expect(read({ stayType: 'rental', tripMeals: { plan: 'house' } }).kind).toBe('notSet');
  });
  it('dinners out the host covers are a priced amount', () => {
    expect(read({ stayType: 'hotel', tripMeals: { plan: 'dinners', payer: 'host' } }).kind).toBe('amount');
  });
  it('a group trip in a hotel reads the same rules', () => expect(read({ stayType: 'hotel' }, 'Group Trip').kind).toBe('notSet'));
  it('the sheet prints the reading, not a bare range', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(src).toMatch(/tripFoodReading\(event, mo\)/);
    expect(src).not.toMatch(/data-trip-total>\{money\(mo\.totalLow/);
  });
});

describe('gap 3: a trip for two has no group meal', () => {
  const ev = couple({ stayType: 'rental' });
  it('every meal plan, voiced for a couple, reads as a couple', () => {
    for (const p of MEAL_PLANS) {
      const w = copy.mealPlanWords(ev, p);
      expect(`${w.label} | ${w.sub}`, p.id).not.toMatch(GROUPY);
    }
  });
  it('a group trip keeps its group words', () => {
    const g = trip('Group Trip', {});
    expect(copy.mealPlanWords(g, MEAL_PLANS.find((p) => p.id === 'dinners')).label).toBe('A group dinner each night');
  });
  it('every couples-voiced string in the table is clean', () => {
    const w = copy.tripWords(ev);
    for (const [k, v] of Object.entries(w)) {
      const text = typeof v === 'function' ? [v(1), v(3)].join(' | ') : String(v);
      expect(text, k).not.toMatch(GROUPY);
    }
  });
  it('the around line for a couple says cooked in, not at the house', () => {
    const e = couple({ stayType: 'rental', tripMeals: { plan: 'house' } });
    const line = food.aroundSummary(food.tripFoodMoney(e, {}), e);
    expect(line).toMatch(/cooked in/);
    expect(line).not.toMatch(GROUPY);
    const g = trip('Group Trip', { stayType: 'rental', tripMeals: { plan: 'house' } });
    expect(food.aroundSummary(food.tripFoodMoney(g, {}), g)).toMatch(/at the house/);
  });
});

describe('gap 4: one name for the stay', () => {
  it('a couple books a hotel or resort, never a room block, in the list AND the intro', () => {
    for (const s of stay.STAY_TYPES) expect(copy.stayLabelWords(couple({}), s), s.id).not.toMatch(/room block/i);
    expect(copy.stayLabelWords(couple({}), stay.stayType('hotel'))).toBe('A hotel or resort');
    expect(copy.stayLabelWords(trip('Group Trip', {}), stay.stayType('hotel'))).toBe('A hotel or room block');
  });
  it('the stay card reads the one function, with no per-type literal left beside it', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect((src.match(/stayLabelWords\(event,/g) || []).length).toBeGreaterThanOrEqual(4);
    expect(src).not.toMatch(/a\.id === 'hotel' \? 'A hotel or resort'/);
  });
});
