// ─── A GUEST'S WORDS STAY WHOLE, AND ONLY AN ALLERGY IS CALLED ONE (owner's iPad, 12/26/2026) ─────────────────────
// The sample retirement's reply card read "9) allergy", "Two kids' meals (ages 6, 9) allergy" and "Wheelchair-accessible
// seating allergy": a note was split inside its brackets, and every reply the list cannot name was suffixed " allergy".
// Detection still fails closed (the reply reopens the question); only the words the app puts on it change.
import fs from 'fs';
import path from 'path';
import * as samples from '../../data/sampleEventsExtra';
import { personNeeds, guestNeedCounts, tableNeeds, notedRepliesPatch, unnotedGuestNeeds, needLabel, noteBeyondChips, guestNeedLists } from '../dietRows';
import { guestRowTags } from '../guestRows';
import { listToggleEdit } from '../guestEdits';
import { dietReopen } from '../dietReopen';
import { foodPathState, FOOD_PART } from '../partPaths';
import { importRows } from '../guestImport';
import { splitList } from '../splitList';

// The sentence is the owner's (approved 12/26/2026).
const UNSORTED = 'We’re not sure what a guest meant. Read their note and ask if it could be an allergy.';
const UNSORTED_MANY = 'We’re not sure what some guests meant. Read their notes and ask if any could be an allergy.';
const yes = (id, extra = {}) => ({ id, name: 'Guest ' + id, rsvp: 'Yes', ...extra });
const ev = (guests, extra = {}) => ({ id: 'w', type: 'Cookout', guestMode: 'list', guests, vendors: [], timeline: [], budget: [], dietaryNoted: true, dietaryNotedTags: [], ...extra });
const labels = (e) => (dietReopen(e, null) || { chips: [] }).chips.map((c) => c.label);
const balanced = (s) => (s.match(/\(/g) || []).length === (s.match(/\)/g) || []).length;
const retirement = () => Object.values(samples).flat().find((e) => e && e.id === 'ev-x-retirement-party');

describe('splitList never splits inside brackets', () => {
  test.each([
    ["Two kids' meals (ages 6, 9)", ["Two kids' meals (ages 6, 9)"]],
    ['nuts (almonds, cashews), kiwi', ['nuts (almonds, cashews)', 'kiwi']],
    ['a [x, (y, z)], b', ['a [x, (y, z)]', 'b']],
    ['ages 6, 9)', ['ages 6', '9)']],                       // a bracket with no partner protects nothing
    ['meals (ages 6, peanut', ['meals (ages 6', 'peanut']],
  ])('%s', (text, parts) => expect(splitList(text)).toEqual(parts));
});

describe('the sample the owner saw', () => {
  const e = retirement();
  const noted = { ...e, dietaryNoted: true, ...notedRepliesPatch(e) };
  const reopened = { ...noted, dietaryNotedTags: noted.dietaryNotedTags.filter((t) => !['Vegetarian', 'Dairy-free'].includes(t)) };
  test('every note is one need, whole', () => {
    for (const g of e.guests) for (const p of personNeeds(g)) {
      expect(p.items.filter((i) => !balanced(i))).toEqual([]);
      expect(p.otherAllergies.length).toBeLessThanOrEqual(1);
    }
    expect(tableNeeds(e).map((n) => n.need).filter((n) => !balanced(n))).toEqual([]);
  });
  test('no chip is a fragment, and a seating or meal request is not called an allergy', () => {
    expect(labels(reopened)).toEqual(expect.arrayContaining(["Two kids' meals (ages 6, 9)", 'Wheelchair-accessible seating']));
    expect(labels(reopened).filter((l) => /allergy/i.test(l) || !balanced(l))).toEqual([]);
  });
  test('two new needs: the vegetarian and the dairy-free', () => {
    expect(dietReopen(reopened, null).title).toBe('2 new needs from replies.');
    expect(foodPathState(reopened, null).dietNew).toEqual(['Vegetarian', 'Dairy-free']);
  });
  test('a plan that already stored the fragment does not show it again', () => {
    const stale = { ...reopened, dietaryNotedTags: [...reopened.dietaryNotedTags, 'Other allergy: 9) @@ev-x-retirement-party-g4'] };
    expect(labels(stale).filter((l) => !balanced(l))).toEqual([]);
    expect(unnotedGuestNeeds(stale)).toEqual(['Vegetarian', 'Dairy-free']);
  });
});

describe('a request that names no allergy', () => {
  test.each(['Wheelchair-accessible seating', 'Step-free entry', "Two kids' meals (ages 6, 9)", 'High chair, booster seat', 'kiwi'])('"%s": the guest\'s words, no "allergy"', (needs) => {
    const e = ev([yes('a', { needs })]);
    const r = dietReopen(e, null);
    expect(r).toBeTruthy();                                  // still fails closed: the question reopens
    expect(JSON.stringify([r.title, r.line, r.chips.map((c) => c.label), foodPathState(e, null).dietNew.map((t) => needLabel(t))])).not.toMatch(/(reported an|has a) allergy| allergy['"]/i);
    expect(r.chips.map((c) => c.label.toLowerCase())).toContain(needs.toLowerCase());
  });
});

describe('a real allergy is still caught', () => {
  test.each([
    ['peanut allergy', ['Nut allergy']],
    ['allergic to shellfish, sesame', ['Shellfish', 'Sesame allergy']],
    ['snacks (peanuts, shellfish)', ['Nut allergy', 'Shellfish']],
  ])('"%s"', (needs, tags) => {
    const e = ev([yes('a', { needs })]);
    for (const t of tags) expect(Object.keys(guestNeedCounts(e))).toContain(t);
    expect(dietReopen(e, null).line).toMatch(/^A guest reported an allergy\./);
  });
  // Kept whole for the page, still read piece by piece for tags: a short word inside brackets is not lost.
  test('a short allergen word between commas inside brackets is still tagged', () => {
    expect(Object.keys(guestNeedCounts(ev([yes('a', { needs: 'drinks (no wine, sesam, thanks)' })])))).toContain('Sesame allergy');
  });
  test.each([['allergic to kiwi'], ['kiwi (EpiPen, severe)']])('"%s" outside the list keeps its words and reads as an allergy report', (needs) => {
    const r = dietReopen(ev([yes('a', { needs })]), null);
    expect(r.chips.map((c) => c.label.toLowerCase())).toContain(needs.toLowerCase());
    expect(r.line).toMatch(/^A guest reported an allergy\./);
  });
  test('an answer given AS an allergen is still called an allergy', () => {
    const e = ev([yes('a', { allergens: ['Mustard'] })]);
    expect(labels(e)).toContain('Mustard allergy');
    expect(dietReopen(e, null).line).toMatch(/^A guest reported an allergy\./);
    expect(foodPathState(e, null).dietNew).toHaveLength(1);
    expect(FOOD_PART.steps.find((s) => s.k === 'diet').value(foodPathState(e, null))).toContain('mustard allergy');
  });
});

describe('a severe reaction is an allergy report, never a diet (review, 12/27/2026)', () => {
  test.each(['severe kiwi', 'Deadly reaction to mustard', 'life-threatening: mustard', 'serious kiwi reaction'])('"%s"', (needs) => {
    expect(dietReopen(ev([yes('a', { needs })]), null).line).toMatch(/^A guest reported an allergy\./);
  });
});

describe('words the app cannot sort are never led as a diet', () => {
  test.each([
    [{ needs: 'kiwi' }], [{ plusOne: 'Bo', plusOneNeeds: 'kiwi' }], [{ diets: ['mustard'] }], [{ needs: 'kiwi gives me hives' }],
    [{ needs: 'can’t have mustard' }], [{ needs: 'vegan, kiwi makes my throat close up' }], [{ needs: 'Wheelchair-accessible seating' }],
  ])('%j', (g) => {
    for (const extra of [{}, { allergiesNoted: true }]) {
      expect(dietReopen(ev([yes('a', g)], extra), null).line.startsWith(UNSORTED)).toBe(true);
    }
  });
  test('two guests: the plural sentence; the step is still said to be open', () => {
    expect(dietReopen(ev([yes('a', { needs: 'kiwi' }), yes('b', { needs: 'kiwi gives me hives' })]), null).line).toBe(UNSORTED_MANY + ' It’s open again until you note these.');
  });
  test('one guest with two unsorted entries is still one guest', () => {
    expect(dietReopen(ev([yes('a', { diets: ['mustard', 'kiwi'] })]), null).line.startsWith(UNSORTED)).toBe(true);
  });
  test('a known diet alone still says the diets were noted', () => {
    expect(dietReopen(ev([yes('a', { needs: 'vegan' })]), null).line).toMatch(/^Diets were noted\./);
  });
});

describe('an allergy beside an unsorted reply: both are said (re-review, 12/27/2026)', () => {
  // The mixed case has its own sentences (owner, 12/26/2026).
  const REPORTED = 'A guest reported an allergy. ';
  const ALSO = 'We’re also not sure what one note meant. Read it and ask if it could be an allergy.';
  const ALSO_MANY = 'We’re also not sure what some notes meant. Read them and ask if any could be an allergy.';
  const OPEN = ' It’s open again until you note these.';
  test.each([
    ['a Peanut chip and another guest’s "kiwi"', [yes('a', { allergens: ['Peanut'] }), yes('b', { needs: 'kiwi' })]],
    ['"gluten free" and another guest’s hives', [yes('a', { needs: 'gluten free' }), yes('b', { needs: 'celery gives me hives' })]],
    ['one guest: a Peanut chip and hives', [yes('a', { allergens: ['Peanut'], needs: 'celery gives me hives' })]],
  ])('%s', (_name, guests) => expect(dietReopen(ev(guests), null).line).toBe(REPORTED + ALSO + OPEN));
  test('two unsorted guests beside an allergy: the plural question', () => {
    const e = ev([yes('a', { allergens: ['Peanut'] }), yes('b', { needs: 'kiwi' }), yes('c', { needs: 'celery gives me hives' })]);
    expect(dietReopen(e, null).line).toBe(REPORTED + ALSO_MANY + OPEN);
  });
  test('with allergies already noted the mixed case still reports the new one', () => {
    const e = ev([yes('a', { allergens: ['Peanut'] }), yes('b', { needs: 'kiwi' })], { allergiesNoted: true });
    expect(dietReopen(e, null).line).toBe(REPORTED + ALSO + OPEN);
  });
});

describe('a new reply is never cut', () => {
  test.each(['vegetarian, no onions, celery makes her stop breathing', 'Please seat us by the door, and I am allergic to mustard'])('"%s"', (needs) => {
    const e = ev([yes('a', { name: 'Ana', needs })]);
    const r = dietReopen(e, null);
    const whole = needs.toLowerCase();
    expect(r.chips.map((c) => c.label.toLowerCase())).toContain(whole);
    // Owner, 12/26/2026: whole, and only once. The headline says a note came; the chip below holds the words.
    expect(r.title).toBe('Ana sent a food note.');
    expect(FOOD_PART.steps.find((s) => s.k === 'diet').value(foodPathState(e, null)).toLowerCase()).toContain(whole);
  });
});

describe('any new allergy is said, whatever was noted before (owner, 12/27/2026: "Always say it")', () => {
  const noted = (guests) => dietReopen(ev(guests, { allergiesNoted: true }), null).line;
  test.each([
    ['a short reply', [yes('a', { needs: 'kiwi allergy' })]],
    ['a long mustard note and a vegan guest', [yes('a', { needs: 'Please seat us by the door, and I am allergic to mustard' }), yes('b', { needs: 'vegan' })]],
    ['a Peanut chip and "severe kiwi"', [yes('a', { allergens: ['Peanut'] }), yes('b', { needs: 'severe kiwi' })]],
    ['a named allergy chip', [yes('a', { allergens: ['Shellfish'] })]],
  ])('%s', (_name, guests) => {
    expect(noted(guests)).toMatch(/^A guest reported an allergy\. It’s open again/);
  });
});

describe('a long reply is on the card once, and an allergy still reads as one (owner, 12/26/2026)', () => {
  const long = 'Please seat us by the door, and I am allergic to mustard';
  test.each([[{}], [{ allergiesNoted: true }]])('%j', (extra) => {
    const r = dietReopen(ev([yes('a', { name: 'Ana', needs: long })], extra), null);
    expect(JSON.stringify([r.title, r.line, r.chips]).toLowerCase().split('allergic to mustard')).toHaveLength(2);
    expect(r.line).toBe('A guest reported an allergy. It’s open again until you note this one.');
  });
  test('a long reply the app cannot sort: the headline and the question', () => {
    const r = dietReopen(ev([yes('a', { name: 'Ana', needs: 'vegetarian, no onions, celery makes her stop breathing' })]), null);
    expect(r.title).toBe('Ana sent a food note.');
    expect(r.line.startsWith(UNSORTED)).toBe(true);
  });
  test('a short reply stays in the headline', () => {
    expect(dietReopen(ev([yes('a', { name: 'Ana', needs: 'kiwi' })]), null).title).toBe('Ana reported kiwi.');
  });
});

describe('the title never drops a reply', () => {
  const one = (needs, extra = {}) => dietReopen(ev([yes('a', { name: 'Ana', needs, ...extra })]), null);
  test.each(['severe kiwi allergy, vegan', 'severe kiwi, vegan', 'vegan, kiwi makes my throat close up'])('"%s" is in the title whole', (needs) => {
    expect(one(needs).title).toBe('Ana reported ' + needs + '.');
  });
  test('the reply that says allergy is the first chip', () => {
    expect(one('severe kiwi allergy, vegan').chips[0].label).toBe('Severe kiwi allergy, vegan');
  });
  test('an allergen beside a chip the list names is not dropped from the count', () => {
    expect(one('', { allergens: ['Mustard', 'Peanut'] }).title).toBe('2 new needs from replies.');
  });
  test('a chip and the same words typed are one need', () => {
    expect(one('Mustard', { allergens: ['Mustard'] }).title).toBe('Ana reported mustard allergy.');
  });
});

describe('the table list keeps what a tagged entry also says', () => {
  test('"allergies (peanut, kiwi)" keeps the kiwi', () => {
    const needs = tableNeeds(ev([yes('a', { needs: 'allergies (peanut, kiwi)' })])).map((n) => n.need);
    expect(needs).toEqual(expect.arrayContaining(['Nut allergy', 'allergies (peanut, kiwi)']));
  });
  test('"Nut allergy" alone is listed once', () => {
    expect(tableNeeds(ev([yes('a', { needs: 'Nut allergy' })])).map((n) => n.need)).toEqual(['Nut allergy']);
  });
});

describe('a note is hidden only when the chips already say all of it', () => {
  const beyond = (g) => noteBeyondChips(guestNeedLists(g));
  test.each([
    [{ allergens: ['Peanut'], needs: 'Peanut, kiwi allergy' }, 'Peanut, kiwi allergy'],
    [{ allergens: ['Milk'], needs: 'no milk but kiwi' }, 'no milk but kiwi'],
    [{ allergens: ['Peanut'], diets: ['Halal'], needs: 'Peanut, Halal' }, ''],
    [{ needs: 'seat near the door' }, 'seat near the door'],
  ])('%j', (g, shown) => expect(beyond(g)).toBe(shown));
});

describe('a guest’s Allergies entry is named by the one label rule (needLabel)', () => {
  test.each([['Peanut', 'Peanut allergy'], ['Tree nuts', 'Tree nuts allergy'], ['Peanut allergy', 'Peanut allergy'], ['kiwi', 'Kiwi allergy']])('%s', (item, label) => {
    expect(guestRowTags({ name: 'Ana', allergens: [item] }, [])).toEqual([label]);
    const e = ev([yes('a', { allergens: [] })]);
    expect(listToggleEdit(e, 0, 'allergens', item, 'Ana').msg).toBe('Ana: ' + label + ' noted.');
    expect(listToggleEdit(ev([yes('a', { allergens: [item] })]), 0, 'allergens', item, 'Ana').msg).toBe('Ana: ' + label + ' removed.');
  });
});

describe('typed lists keep brackets whole', () => {
  test('a CSV Allergies cell', () => {
    expect(importRows([{ Name: 'Ana Test', Allergies: 'tree nuts (almonds, cashews); kiwi' }], 'ngw', 1)[0].allergens).toEqual(['tree nuts (almonds, cashews)', 'kiwi']);
  });
  // The guard: a guest's words are split in one place (lib/splitList), in every folder of src. The frozen App.js is left
  // out; hostv2 has its own guard (hostv2/test/aTypedListIsSplitOnce).
  test('no reader splits a needs or allergies string by hand', () => {
    const dir = path.join(__dirname, '..', '..');
    const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(js|jsx)$/.test(f) && !/__tests__|\.test\.|^App\.js$/.test(f));
    expect(files.some((f) => f.startsWith(path.join('lib', 'playbooks') + path.sep))).toBe(true);
    const bad = files.flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n')
      .filter((l) => /\b(needs|plusOneNeeds|allergies|po)\b\)?(\s\|\|\s''\))?\.split\(/.test(l)).map((l) => f + ': ' + l.trim()));
    expect(bad).toEqual([]);
  });
});
