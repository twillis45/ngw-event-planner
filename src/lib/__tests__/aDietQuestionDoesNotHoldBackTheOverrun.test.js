// A DIET QUESTION SETS NO COST (owner ruling 11/22/2026, 12/20/2026 fix).
// An expected-only overrun waits ONLY while a cost-setting call is open. The
// diets_table question ("Who follows a diet to plan around?") is authored
// noCostEffect, but costSettingCallOpen read the food hero's label for the word
// "dietary" and missed "diet", so the open diet question held the overrun back.
import { eventPlan } from '../../CommandCenter';
import { playbookChecklist, openFoodChoices, costSettingCallOpen } from '../playbooks';
import { deriveEventPhaseProgress } from '../phaseProgress';

const NOW = new Date(2026, 10, 18, 12, 0, 0);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mk = (days) => {
  const d = new Date(NOW); d.setDate(d.getDate() + days);
  const ev = { id: 'cust-fg', name: 'My Friendsgiving', type: 'Friendsgiving', date: iso(d), startTime: '4:00 PM',
    venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
    budget: [], vendors: [], guests: [], createdAt: NOW.toISOString(), totalBudget: 200 };
  ev.timeline = playbookChecklist(ev).map((r) => ({ id: r.id, week: r.week || '', leadDays: r.leadDays ?? null, task: r.task || '', done: false }));
  return ev;
};
beforeEach(() => jest.useFakeTimers().setSystemTime(NOW));
afterEach(() => jest.useRealTimers());

// Answer every call that is not a diet question, leaving diets_table open.
const onlyDietOpen = () => {
  let ev = mk(3);
  for (let k = 0; k < 20; k++) {
    const open = (openFoodChoices(ev) || []).filter((c) => (c.options || []).length && c.id !== 'diets_table');
    if (!open.length) break;
    ev = { ...ev, foodChoices: { ...(ev.foodChoices || {}), [open[0].id]: open[0].options[0] } };
  }
  return { ...ev, dietaryNoted: true };
};

test('premise: the diet question is the only call still open', () => {
  const open = (openFoodChoices(onlyDietOpen()) || []).map((c) => c.id);
  expect(open).toEqual(['diets_table']);
});

test('an open diet question is not a cost-setting call', () => {
  const ev = onlyDietOpen();
  expect(costSettingCallOpen(ev, deriveEventPhaseProgress(ev))).toBe(false);
});

test('so the expected overrun is not held back by it', () => {
  expect(eventPlan(onlyDietOpen()).nextActions[0].domain).toBe('budget');
});
