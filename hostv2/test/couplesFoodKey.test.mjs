// ─── A. ON A TRIP WITH NO MENU TO PLAN, THE FOOD KEY NAMES THE MEAL QUESTIONS: a stay's own open calls (stay_*) are never "menu calls" (partPaths menuCallsLabel, the one owner) (owner ruling 12/16/2026) ───
// e2e twin: e2e/couplesFoodReading.spec.mjs reads the rendered page at 390 and 1440.
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { FOOD_PART, foodPathState, menuCallsLabel } from '@app/lib/partPaths';
import { partPath } from '@app/lib/partPath';
import { STAY_TYPES } from '@app/lib/stayTypes';
import { playbookFoodPlan } from '@app/lib/playbooks';

const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [], ...extra });
const couple = (extra) => trip('Couples Trip', extra);
const pathOf = (ev, noKitchen) => { const s = foodPathState(ev, playbookFoodPlan(ev), { noKitchen }); return { s, p: partPath(FOOD_PART, s) }; };

describe('A. the key names the meal questions on every stay that asks them', () => {
  for (const st of STAY_TYPES.filter((x) => x.asks.length)) {
    it(`${st.id}: "Answer the ${st.asks.length} meal questions", the step "Meal questions", never "menu"`, () => {
      const { s, p } = pathOf(couple({ stayType: st.id }), st.kitchen === false);
      expect(s.menuOpen.length, 'the stay’s own calls are open').toBe(st.asks.length);
      expect(p.action.label).toBe('Answer the ' + st.asks.length + ' meal questions');
      expect(p.steps.map((x) => x.label)).toContain('Meal questions');
      expect(p.steps.map((x) => x.label)).not.toContain('The menu');
    });
  }
  it('a group trip reads the same table', () => expect(pathOf(trip('Group Trip', { stayType: 'rental' }), false).p.action.label).toBe('Answer the 3 meal questions'));
  it('a party with a menu keeps "menu calls"', () => {
    expect(menuCallsLabel(3)).toBe('Make the 3 menu calls');
    expect(menuCallsLabel(1)).toBe('Make the menu call');
    expect(menuCallsLabel(1, true)).toBe('Answer the meal question');
  });
});

describe('C. "stay questions" is gone from every string the host can read (12/17/2026: the key and step say meal questions)', () => {
  it('appears nowhere under src/lib or hostv2/src, except the shipped release note in whatsNew.json', () => {
    const root = path.resolve(__dirname, '..', '..');
    const hits = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) { if (e.name !== '__tests__' && e.name !== 'node_modules') walk(f); continue; }
        if (!/\.(js|jsx|mjs|json)$/.test(e.name) || e.name === 'whatsNew.json') continue;
        if (/stay questions?|stay.s one question/i.test(fs.readFileSync(f, 'utf8'))) hits.push(path.relative(root, f));
      }
    };
    walk(path.join(root, 'src', 'lib'));
    walk(path.join(root, 'hostv2', 'src'));
    expect(hits).toEqual([]);
  });
});
