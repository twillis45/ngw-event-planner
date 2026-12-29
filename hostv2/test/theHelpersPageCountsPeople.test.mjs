// ─── THE HELPERS PAGE COUNTS PEOPLE, AND ITS HEADLINE READS THE ROWS BENEATH IT (owner 12/16/2026, 02:53) ───────────────────────
// "does this make sense to host?" The page said "All covered" over seven helpers marked "Not confirmed", drew the same seven
// twice, and counted jobs as helpers. Owner 02:56: one person can carry seven items; show that person ONCE with their items.
// The ONE grouping is helperPeople (lib/helperResponsibility); the headline, count, key and row words all read it.
// Red-proof: put the headline back to `bring.left ? ... : 'All covered'` and the "never covered over an open helper" case fails;
// group by job instead of person and the one-person case counts seven helpers.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { deriveHelperResponsibilities, helperPeople, helperWord, helperCountWords, helperRowWords, confirmHelpersKey } from '../../src/lib/helperResponsibility.js';
import { spacePathState, spaceHeadline, helpersPathState, helpersHeadline, HELPERS_PART } from '../../src/lib/partPathsB.js';
import { partPath } from '../../src/lib/partPath.js';

const BASE = { id: 'x', name: 'Winter Cookout', type: 'Cookout', date: '2026-12-26', guests: [], guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', venue: 'Our place', venueKind: 'home' };
const task = (id, owner, label) => ({ id, task: label || 'Job ' + id, owner });
const stateOf = (ev) => helpersPathState(ev, { helpers: deriveHelperResponsibilities(ev).responsibilities });
const spaceOf = (ev) => spacePathState(ev, { capacity: { items: [] } });
const ONE = { ...BASE, timeline: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((k) => task(k, 'Vida Hanyes', 'Dish ' + k)) };
const MANY = { ...BASE, timeline: [task('a', 'Jordan Ellis'), task('b', 'Rae Whitfield'), task('c', 'Kim Park')] };
const MIXED = { ...BASE, timeline: [task('a', 'Jordan Ellis'), task('b', 'Jordan Ellis'), task('c', 'Rae Whitfield')], helperConfirmed: { a: true, b: true } };
const SPLIT = { ...BASE, timeline: [task('a', 'Kim Park'), task('b', 'Kim Park'), task('c', 'Jordan Ellis')], helperConfirmed: { a: true, c: true } };
const ALLOK = { ...ONE, helperConfirmed: Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((k) => [k, true])) };

describe('one person with seven items is one helper', () => {
  const s = stateOf(ONE);
  it('counts people, with the items as a second unit', () => {
    expect(s.people).toHaveLength(1);
    expect(s.people[0].items).toHaveLength(7);
    expect(helperCountWords(s.people)).toBe('1 helper, 7 items');
  });
  it('the headline names what is open, never "covered"', () => expect(helpersHeadline(s.people)).toEqual({ text: '1 helper to confirm', done: false }));
  it('the key names the person and how many items it confirms, and carries all seven', () => {
    const k = confirmHelpersKey(s.people);
    expect(k.label).toBe('Confirm Vida Hanyes’s 7 items');
    expect(k.ids).toHaveLength(7);
  });
  it('the status is said once for the person', () => expect(helperRowWords(s.people).row(s.people[0])).toBe('Not confirmed'));
});
describe('several people, each on one item', () => {
  const s = stateOf(MANY);
  it('counts three helpers and says the shared status once, at the list', () => {
    expect(helperCountWords(s.people)).toBe('3 helpers, 3 items');
    const w = helperRowWords(s.people);
    expect(w.list).toBe('Not confirmed');
    expect(s.people.map((p) => w.row(p))).toEqual([null, null, null]);
  });
  it('the key is a count', () => expect(confirmHelpersKey(s.people).label).toBe('Confirm 3 helpers'));
  it('the headline names the open helpers', () => expect(helpersHeadline(s.people).text).toBe('3 helpers to confirm'));
});
describe('mixed', () => {
  it('two people, one with two items confirmed, one not: one open, so one key and a name', () => {
    const s = stateOf(MIXED);
    expect(helperCountWords(s.people)).toBe('2 helpers, 3 items');
    expect(confirmHelpersKey(s.people).label).toBe('Confirm Rae Whitfield');
    expect(helpersHeadline(s.people).text).toBe('1 helper to confirm');
    const w = helperRowWords(s.people);
    expect(s.people.map((p) => w.row(p))).toEqual(['Confirmed', 'Not confirmed']);   // the exception is each row's own
  });
  it('a person whose items differ says each item’s word, and is not one word', () => {
    const s = stateOf(SPLIT);
    const kim = s.people.find((p) => p.name === 'Kim Park');
    expect(kim.status).toBe('mixed');
    expect(helperRowWords(s.people).row(kim)).toBe(null);
    expect(confirmHelpersKey(s.people).label).toBe('Confirm Kim Park');
  });
});
describe('the headline is derived from the rows beneath it', () => {
  it('says "All confirmed" only when everyone is confirmed, and never "covered" over an open helper', () => {
    expect(helpersHeadline(stateOf(ALLOK).people)).toEqual({ text: 'All confirmed', done: true });
    for (const ev of [ONE, MANY, MIXED, SPLIT]) expect(helpersHeadline(stateOf(ev).people).text, 'open helpers').not.toMatch(/covered|All confirmed/i);
  });
  it('agrees with the path: the headline is done exactly when the part\u2019s own confirmed step is', () => {
    for (const ev of [ONE, MANY, MIXED, SPLIT, ALLOK]) {
      const s = stateOf(ev);
      const step = partPath(HELPERS_PART, s).steps.find((x) => x.k === 'confirmed');
      expect(helpersHeadline(s.people).done).toBe(step.state === 'done');
    }
  });
  it('Space keeps its own headline and no longer counts a person: a loan still out is open', () => {
    expect(spaceHeadline(spaceOf({ ...ALLOK, borrowed: [{ id: 'b1', what: 'Canopy', from: 'Dee' }] }))).toEqual({ text: '1 still to go back', done: false });
    expect(spaceOf(ONE).helpers).toBeUndefined();
  });
});
describe('people are told apart by id, then by name', () => {
  it('a typed name in any case or with spaces is one person; two guests who share a name stay two', () => {
    const j = (helperId, helperName, itemId) => ({ helperId, helperName, itemId, status: 'assigned', label: 'x' });
    expect(helperPeople([j('helper-vida', 'Vida', 'a'), j('helper-vida', 'vida ', 'b')])).toHaveLength(1);
    expect(helperPeople([j('g1', 'Sam Lee', 'a'), j('g2', 'Sam Lee', 'b')])).toHaveLength(2);
  });
});
describe('one word per status, one place', () => {
  it('the words', () => expect(['handled', 'confirmed', 'assigned'].map(helperWord)).toEqual(['Brought it', 'Confirmed', 'Not confirmed']));
  it('the Space page, the two-pane page and the Helpers page do not type a helper status word', () => {
    for (const f of ['SpacePartPage.jsx', 'NeuBxB.jsx', 'HelpersPartPage.jsx']) {
      const src = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const w of ["'Not confirmed'", "'Brought it'", "'Confirmed'"]) expect(src.includes(w), f + ' types ' + w).toBe(false);
    }
  });
});
