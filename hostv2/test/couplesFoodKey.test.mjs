// ─── A. ON A TRIP WITH NO MENU TO PLAN, THE FOOD KEY NAMES THE STAY QUESTIONS: a stay's own open calls (stay_*) are never "menu calls" (partPaths menuCallsLabel, the one owner) (owner ruling 12/16/2026) ───
// e2e twin: e2e/couplesFoodReading.spec.mjs reads the rendered page at 390 and 1440.
import { describe, it, expect } from 'vitest';
import { FOOD_PART, foodPathState, menuCallsLabel } from '@app/lib/partPaths';
import { partPath } from '@app/lib/partPath';
import { STAY_TYPES } from '@app/lib/stayTypes';
import { playbookFoodPlan } from '@app/lib/playbooks';

const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [], ...extra });
const couple = (extra) => trip('Couples Trip', extra);
const pathOf = (ev, noKitchen) => { const s = foodPathState(ev, playbookFoodPlan(ev), { noKitchen }); return { s, p: partPath(FOOD_PART, s) }; };

describe('A. the key names the stay questions on every stay that asks them', () => {
  for (const st of STAY_TYPES.filter((x) => x.asks.length)) {
    it(`${st.id}: "Answer the ${st.asks.length} stay questions", the step "Stay questions", never "menu"`, () => {
      const { s, p } = pathOf(couple({ stayType: st.id }), st.kitchen === false);
      expect(s.menuOpen.length, 'the stay’s own calls are open').toBe(st.asks.length);
      expect(p.action.label).toBe('Answer the ' + st.asks.length + ' stay questions');
      expect(p.steps.map((x) => x.label)).toContain('Stay questions');
      expect(p.steps.map((x) => x.label)).not.toContain('The menu');
    });
  }
  it('a group trip reads the same table', () => expect(pathOf(trip('Group Trip', { stayType: 'rental' }), false).p.action.label).toBe('Answer the 3 stay questions'));
  it('a party with a menu keeps "menu calls"', () => {
    expect(menuCallsLabel(3)).toBe('Make the 3 menu calls');
    expect(menuCallsLabel(1)).toBe('Make the menu call');
    expect(menuCallsLabel(1, true)).toBe('Answer the stay’s one question');
  });
});

