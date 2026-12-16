// THE LIT KEY NAMES THE NEXT WORK, NOT THE CONTAINER (owner 12/16/2026). A Team Retreat with a caterer lit "Open the food plan" on the Food
// page while the open work was "Make the 3 menu calls". The engine decides WHICH step is next; when its label only names the place it opens,
// the key says the part's own act for that step (partPath, one helper for every part). No open work: no action, so no lit key.
import { describe, it, expect } from 'vitest';
import { partPath, isContainerLabel } from '../../src/lib/partPath.js';
import { FOOD_PART } from '../../src/lib/partPaths.js';

const FOOD = (o = {}) => ({ approachCall: false, approachPicked: true, approach: { pick: '' }, menuOpen: [1, 2, 3], dietNoted: true, dietPicked: '', dietNew: [], mealsOpen: 0,
  bring: { total: 0, named: 0 }, lines: 0, bought: 0, noKitchen: false, ...o });

describe('a container label is a place, not the work', () => {
  it.each(['Open the food plan', 'Open', 'Open guests', 'Continue', 'Next', 'Go', 'View the list', 'Start', 'Start to finish'])('%s is a container', (l) => expect(isContainerLabel(l)).toBe(true));
  it.each(['Make the 3 menu calls', 'Go with potluck', 'Pick a venue', 'Add guests', 'Name who brings 2 dishes', 'Add the place', '', null])('%s names work', (l) => expect(isContainerLabel(l)).toBe(false));
});

describe('the one lit key is the part\'s own act for the engine\'s step', () => {
  it('Food with three menu calls open: the engine says "Open the food plan", the key says "Make the 3 menu calls"', () => {
    const p = partPath(FOOD_PART, FOOD(), { engine: { step: 'menu', label: 'Open the food plan' } });
    expect(p.current).toBe('menu');
    expect(p.action.label).toBe('Make the 3 menu calls');
    expect(isContainerLabel(p.action.label)).toBe(false);
  });
  it('the count in the key is the count of the rows (one list)', () => {
    const p = partPath(FOOD_PART, FOOD({ menuOpen: [1, 2] }), { engine: { step: 'menu', label: 'Open the list' } });
    expect(p.action.label).toBe('Make the 2 menu calls');
    expect(p.steps.find((x) => x.k === 'menu').val).toBe('2 to decide');
  });
  it('an engine label that names work keeps its words ("Go with our pick" is the act)', () => {
    const p = partPath(FOOD_PART, FOOD(), { engine: { step: 'menu', label: 'Go with potluck' } });
    expect(p.action).toEqual({ step: 'menu', kind: 'engine', label: 'Go with potluck' });
  });
  it('an engine lead with no words (the shell\'s status paths) still gets the part\'s own act', () => {
    const p = partPath(FOOD_PART, FOOD(), { engine: { step: 'menu', label: '' } });
    expect(p.action.label).toBe('Make the 3 menu calls');
  });
  it('a step the part has no act for keeps the engine label rather than lose the key', () => {
    const p = partPath({ steps: [{ k: 'a', label: 'A', done: () => false }], action: () => null }, {}, { engine: { step: 'a', label: 'Open the plan' } });
    expect(p.action.label).toBe('Open the plan');
  });
  it('no open work: no action, so no lit key', () => {
    const p = partPath(FOOD_PART, FOOD({ menuOpen: [], lines: 4, bought: 4 }), undefined);
    expect(p.action).toBeNull();
  });
});

import { workWords } from '../../src/lib/partPath.js';
describe('the words of the work come from the step\'s own sentence', () => {
  it.each([['Add the location.', 'Add the location'], ['Send the invite — then pick a card', 'Send the invite'], ['Send thank-yous · 3 left', 'Send thank-yous · 3 left'],
    ['Open the food plan', null], ['', null], [null, null]])('%s', (t, w) => expect(workWords(t)).toBe(w));
});
