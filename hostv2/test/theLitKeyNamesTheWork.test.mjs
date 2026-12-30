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

import { workWords, WORK_KEY_MAX } from '../../src/lib/partPath.js';
import { firstSentence } from '../../src/lib/askVoice.js';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
describe('the words of the work come from the step\'s own sentence', () => {
  it.each([['Add the location.', 'Add the location'], ['Send the invite — then pick a card', 'Send the invite'], ['Send thank-yous · 3 left', 'Send thank-yous · 3 left'],
    ['Open the food plan', null], ['', null], [null, null]])('%s', (t, w) => expect(workWords(t)).toBe(w));
});

// A KEY HOLDS ONE SHORT SENTENCE (12/30/2026): a playbook step carries its sources in the same string as its act, and the Cancun flights key
// printed the whole refund rule. Past WORK_KEY_MAX there are no words for the key (never a cut sentence); the caller keeps the key it had.
describe('the words of the work are one sentence that fits a key', () => {
  it('stops at the first sentence', () => expect(workWords('Book with the airline directly if you can. For a ticket bought a week out, the airline must refund it.')).toBe('Book with the airline directly if you can'));
  it('a first sentence longer than the cap is no key at all', () => {
    const at = 'Book ' + 'x'.repeat(WORK_KEY_MAX - 5);
    expect(workWords(at)).toBe(at);
    expect(workWords(at + 'x')).toBeNull();
  });
  it('over every playbook step: the key is absent, or one sentence within the cap', () => {
    const steps = ALL_PLAYBOOKS.flatMap((pb) => (pb.tasks || []).map((t) => ({ who: pb.type + '/' + t.id, text: String(t.label || t.task || t.title || '') }))).filter((s) => s.text);
    const keys = steps.map((s) => ({ ...s, key: workWords(s.text) })).filter((s) => s.key);
    expect(keys.length).toBeGreaterThan(100); // premise: the census reaches real keys
    expect(keys.filter((s) => s.key.length > WORK_KEY_MAX || firstSentence(s.key) !== s.key).map((s) => `${s.who}: ${s.key}`)).toEqual([]);
  });
});

// A CUE'S LABEL IS AUTHORED AS A KEY ("<the call's question> · 2 open"): the cap is for a step's prose, never for these.
describe('an authored cue label keeps its words past the cap', () => {
  it('cueActionLabel', () => {
    const l = 'How are you feeding everyone on the night you all get in late · 2 open';
    expect(l.length).toBeGreaterThan(WORK_KEY_MAX);
    expect(cueActionLabel({ label: l })).toBe(l);
  });
});
import { cueActionLabel } from '../../src/lib/phaseProgress.js';
