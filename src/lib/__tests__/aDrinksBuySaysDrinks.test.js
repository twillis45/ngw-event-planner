// DRINKS ARE NOT "THE FOOD" (owner's phone 12/11/2026 5:46): the board led "Get the food." over the
// beer line and its note, and he asked "where is this taking me and what do you want me to do?".
// A drinks buy says drinks; the note leads with what to buy.
import { heroAskFor, askForKind } from '../heroAsk';
import { getPlaybook } from '../playbooks';

const beer = { id: 'pb-c1-p_drinks', category: 'operational', phase: 'beverage', title: 'Buy beer — 40 drinks', route: { tab: 'Planning', foodFocus: 'p_drinks' } };
const ribs = { ...beer, id: 'pb-c1-p_ribs', phase: 'food', title: 'Buy ribs', route: { tab: 'Planning', foodFocus: 'p_ribs' } };

test('a drinks buy is asked as drinks, food stays food', () => {
  expect(heroAskFor(beer, {})).toBe('Get the drinks.');
  expect(heroAskFor(ribs, {})).toBe('Get the food.');
});

test('the Shopping part names drinks, or food and drinks', () => {
  expect(askForKind('get-drinks')).toBe('Get the drinks.');
  expect(askForKind('get-food-drinks')).toBe('Get the food and drinks.');
});

test('the beer note opens with what to buy and keeps the caterers\' pace', () => {
  const note = String((getPlaybook('Watch Party').purchases || []).find((p) => p.id === 'p_drinks').note);
  expect(/^Buy 4 a guest/.test(note)).toBe(true);
  expect(/5 if it runs 4 hours/.test(note)).toBe(true);
  expect(/2 the first hour, then 1 an hour/.test(note)).toBe(true);
});
