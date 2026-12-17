// ─── THE COUPLES-MEALS LEFTOVERS (neighbor check, 12/16/2026), at their sources ───
// e2e/couplesLeftovers.spec.mjs reads the screens; this file asks the sources, so a regression fails here by name, in a second, before a build.
//   2. a stay that serves the meals has no "menu" and no "Dietary needs" row on its Food path (its open calls are the stay's own);
//   3. a trip with no meal cooked in has no sourcing row and no "Nothing to buy yet", and the Food hero reads tripFoodReading like the Money sheet.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { FOOD_PART, foodPathState, menuCallsLabel } from '@app/lib/partPaths';
import { partPath } from '@app/lib/partPath';
import { groceriesAsked } from '@app/lib/tripFood';
import { playbookFoodPlan } from '@app/lib/playbooks';

const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [], ...extra });
const couple = (extra) => trip('Couples Trip', extra);
const pathOf = (ev, noKitchen) => { const s = foodPathState(ev, playbookFoodPlan(ev), { noKitchen }); return { s, p: partPath(FOOD_PART, s) }; };
const text = (p) => p.steps.map((x) => [x.label, x.val, x.sub].filter(Boolean).join(' ')).concat(p.action ? [p.action.label] : []).join(' | ');

describe('2. a stay that serves the meals asks no menu question', () => {
  it('all-inclusive: the open calls are named for the stay, and there is no Dietary needs row', () => {
    const { s, p } = pathOf(couple({ stayType: 'allInclusive' }), true);
    expect(s.menuOpen.length, 'the stay’s own calls are open').toBeGreaterThan(0);
    expect(text(p)).not.toMatch(/\bmenu\b|Dietary needs/i);
    expect(p.steps.map((x) => x.label)).toContain('Stay questions');
    expect(p.action.label).toMatch(/stay/);
  });
  it('a cruise reads the same table', () => expect(text(pathOf(couple({ stayType: 'cruise' }), true).p)).not.toMatch(/\bmenu\b|Dietary needs/i));
  it('a hotel and a rental keep Dietary needs but name their calls the stay’s; a party keeps its menu (owner 12/16/2026: no menu to plan, no "menu calls")', () => {
    for (const ev of [couple({ stayType: 'hotel' }), couple({ stayType: 'rental' })]) {
      const labels = pathOf(ev, false).p.steps.map((x) => x.label);
      expect(labels, ev.type + ' ' + (ev.stayType || '')).toEqual(expect.arrayContaining(['Stay questions', 'Dietary needs']));
    }
    expect(pathOf({ id: 'p1', type: 'Birthday Party', guestCount: 20, foodChoices: {}, guests: [] }, false).p.steps.map((x) => x.label)).toEqual(expect.arrayContaining(['The menu', 'Dietary needs']));
    expect(menuCallsLabel(3)).toBe('Make the 3 menu calls');
    expect(menuCallsLabel(1, true)).toBe('Answer the stay’s one question');
  });
});

describe('3. a trip asks about groceries once a meal is cooked in', () => {
  it('a rental with nothing planned: no groceries question, a dash and a question on the list step', () => {
    const ev = couple({ stayType: 'rental' });
    expect(groceriesAsked(ev)).toBe(false);
    const list = pathOf(ev, false).p.steps.find((x) => x.k === 'list');
    expect(list.val).toBe('—');
    expect(list.sub).toBe('Which meals are cooked in?');
    expect(text(pathOf(ev, false).p)).not.toMatch(/Nothing to buy yet/);
  });
  it('a rental with the house plan asks it, and the list step says what is true', () => {
    const ev = couple({ stayType: 'rental', tripMeals: { plan: 'house' } });
    expect(groceriesAsked(ev)).toBe(true);
    expect(pathOf(ev, false).p.steps.find((x) => x.k === 'list').val).toBe('Nothing to buy yet');
  });
  it('a plan where everyone is on their own cooks nothing in', () => expect(groceriesAsked(couple({ stayType: 'rental', tripMeals: { plan: 'own' } }))).toBe(false));
  it('a party, and a trip with no dates, always ask (unchanged)', () => {
    expect(groceriesAsked({ id: 'p1', type: 'Birthday Party', guestCount: 20 })).toBe(true);
    expect(groceriesAsked({ id: 't2', type: 'Couples Trip', isDestination: true })).toBe(true);
  });
  it('the Food hero reads tripFoodReading, like the Money sheet', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(src).toMatch(/!\(t\.high > 0\) && trip && tripFoodReading\(event, trip\.tripMoney\)\.kind === 'notSet'/);
  });
});
