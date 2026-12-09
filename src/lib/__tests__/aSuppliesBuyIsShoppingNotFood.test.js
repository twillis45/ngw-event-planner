// THE STEP AND THE LIT PART AGREE (owner screenshot, 12/9/2026, 4:08 AM): the
// board led "Get the food." over "Bug spray, citronella, sunscreen, paper
// towels — 1 kit today" while "Shopping needs you" — and no part was lit.
// A buy is the Shopping part's work; a supply is not "the food".
import { heroPartId } from '../eventOrientation';
import { heroAskFor, askForKind } from '../heroAsk';

const parts = [
  { id: 'food', handled: true },
  { id: 'shopping', handled: false },
  { id: 'budget', handled: true },
];
const kit = { id: 'pb-c1-p_comfort', category: 'operational', phase: 'logistics', title: 'Buy bug spray, citronella, sunscreen, paper towels — 1 kit today', route: { tab: 'Planning', foodFocus: 'p_comfort' } };
const ribs = { ...kit, id: 'pb-c1-p_ribs', phase: 'food', title: 'Buy ribs — 7 lbs today', route: { tab: 'Planning', foodFocus: 'p_ribs' } };

test('a buy lights the Shopping part when Shopping is open', () => {
  expect(heroPartId(kit, parts)).toBe('shopping');
  expect(heroPartId(kit, parts.map((p) => (p.id === 'shopping' ? { ...p, handled: true } : p)))).toBe(null);
});

test('a supply is asked as supplies, food as food', () => {
  expect(heroAskFor(kit, {})).toBe('Get the supplies.');
  expect(heroAskFor(ribs, {})).toBe('Get the food.');
});

test('the Shopping part names what is left: food, supplies, or both', () => {
  expect(askForKind('get-food')).toBe('Get the food.');
  expect(askForKind('get-supplies')).toBe('Get the supplies.');
  expect(askForKind('do-shopping')).toBe('Do the shopping.');
});
