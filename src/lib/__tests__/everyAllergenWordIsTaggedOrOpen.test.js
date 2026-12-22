// ─── PROPERTY (Opus round 10, 12/22/2026): no allergen word, in any template, ever reads as "no unnoted allergy" ──────────
// Generated, so no other word can slip the way "milk" did: every allergen word the vocabulary knows (and its plural or alias) x every template
// must be known and open when nothing is noted, and a noted allergy must never cover a DIFFERENT allergen named beside it.
import { allergiesNoted, allergyKnown } from '../playbooks';
import { dietTagsFor, ALLERGY_TAGS, guestNeedCounts, personNeeds } from '../dietRows';
import { allergyKeyPatch } from '../playbooks';
import { dietReopen } from '../dietReopen';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const WORDS = ['peanut', 'peanuts', 'nut', 'nuts', 'tree nuts', 'almond', 'almonds', 'cashews', 'walnuts', 'pecans', 'pistachios', 'hazelnuts',
  'shellfish', 'shell fish', 'shell-fish', 'shrimp', 'crab', 'lobster', 'clams', 'oysters', 'mussels', 'scallops', 'prawns', 'fish',
  'egg', 'eggs', 'soy', 'soya', 'tofu', 'edamame', 'sesame', 'tahini', 'milk', 'milk allergy', 'dairy allergy', 'gluten', 'wheat', 'celiac', 'coeliac'];
const ONE = ['no X', 'X allergy', 'allergic to X', 'X allergies', 'allergies: X', 'vegan, no X', 'X only', 'severe X', 'X-free', 'X', 'X.', 'allergy to X', 'no X please', '(X)', 'X!'];
const TWO = ['X and Y', 'X/Y', 'X, Y', 'X & Y', 'X + Y', 'X or Y', 'X plus Y', 'no X, no Y', 'vegetarian, X, Y', 'allergic to X and Y', 'X; Y', 'no X or Y'];
const ev = (needs, extra = {}) => ({ id: 'p', name: 'p', type: 'Cookout', date: daysFromNow(6), guestMode: 'list', guestCount: 12, guestCountSource: 'host', venue: 'Home', venueKind: 'home',
  guests: [{ id: 'a', name: 'Ana', rsvp: 'yes', needs }], vendors: [], budget: [], timeline: [], totalBudget: 60000, createdAt: new Date().toISOString(), ...extra });
const allergyTagsOf = (w) => dietTagsFor(w).filter((t) => ALLERGY_TAGS.includes(t));

describe('every allergen word is tagged or open, in every template', () => {
  test('(premise) every word names an allergy tag on its own', () => {
    expect(WORDS.filter((w) => !allergyTagsOf(w).length)).toEqual([]);
  });
  test('one word, any template: known and open when nothing is noted', () => {
    const bad = [];
    for (const w of WORDS) for (const t of ONE) {
      const text = t.replace('X', w);
      const e = ev(text);
      if (!allergyKnown(e) || allergiesNoted({ ...e, allergiesNoted: true, dietaryNotedTags: [] })) bad.push(text);
    }
    expect(bad).toEqual([]);
  });
  test('two words, any template: known and open when nothing is noted', () => {
    const bad = [];
    for (const x of WORDS) for (const y of ['kiwi', 'milk', 'eggs', 'shrimp', 'peanut', 'sesame']) for (const t of TWO) {
      const text = t.replace('X', x).replace('Y', y);
      if (!allergyKnown(ev(text))) bad.push(text);
    }
    expect(bad).toEqual([]);
  });
  test('two words: noting only the first allergy never covers a different second one', () => {
    const bad = [];
    for (const x of WORDS) for (const y of WORDS) {
      const tx = allergyTagsOf(x); const ty = allergyTagsOf(y);
      if (ty.every((t) => tx.includes(t))) continue;   // the same allergy, said twice
      for (const t of TWO) {
        const text = t.replace('X', x).replace('Y', y);
        if (allergiesNoted(ev(text, { allergiesNoted: true, dietaryNotedTags: tx }))) bad.push(text);
      }
    }
    expect(bad.slice(0, 15)).toEqual([]);
  });
  test.each(['no shell', 'no sesam', 'no glut', 'eggs and milk', 'milk/eggs'])('"%s" is never "no unnoted allergy"', (text) => {
    const e = ev(text);
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted({ ...e, allergiesNoted: true, dietaryNotedTags: ['Egg allergy'] })).toBe(false);
  });
  test('"shell fish" is Shellfish and not also Fish', () => {
    expect(dietTagsFor('shell fish')).toEqual(['Shellfish']);
    expect(dietTagsFor('shell-fish')).toEqual(['Shellfish']);
  });
  test('a host custom entry that names an allergen is an allergy: never "Nobody has an allergy"', () => {
    const bad = [];
    for (const k of ['Peanut', 'Peanuts', 'Nuts', 'Shrimp', 'Eggs', 'Milk', 'Soy', 'Fish', 'Sesame', 'Wheat', 'Almonds']) {
      const e = ev('', { guests: [], guestMode: 'count', dietCounts: { [k]: 1 } });
      if (!allergyKnown(e)) bad.push(k);
    }
    expect(bad).toEqual([]);
  });
  test('Dairy-free stays a diet', () => {
    expect(allergyKnown(ev('', { guests: [], guestMode: 'count', dietCounts: { 'Dairy-free': 2 } }))).toBe(false);
    expect(Object.keys(guestNeedCounts(ev('dairy-free')))).not.toContain('Milk allergy');
  });
});

// ─── ROUND 11: dairy inside an allergy reply is the Milk allergy; one normalizer feeds both readers; celiac is not the gluten-free diet ───
const person = (needs, extra = {}) => personNeeds({ id: 'a', name: 'Ana', rsvp: 'yes', needs, ...extra })[0];
describe('(r11) bare dairy beside an allergy is the Milk allergy', () => {
  test.each(['allergic to nuts, dairy', 'Allergies: eggs, dairy, soy', 'severe dairy', 'no dairy (severe)', 'epipen, lactose', 'nut allergy and dairy'])('"%s" tags Milk allergy and is known', (text) => {
    expect(person(text).tags).toContain('Milk allergy');
    expect(allergyKnown(ev(text))).toBe(true);
  });
  test('noting the nuts does not settle "allergic to nuts, dairy"', () => {
    expect(allergiesNoted(ev('allergic to nuts, dairy', { allergiesNoted: true, dietaryNotedTags: ['Nut allergy'] }))).toBe(false);
  });
  test.each(['dairy-free', 'nut allergy, dairy-free', 'no dairy', 'lactose free'])('"%s" keeps its dairy a DIET', (text) => {
    expect(person(text).tags).not.toContain('Milk allergy');
  });
});
describe('(r11) one normalizer: the same string reaches the matcher and the tagger', () => {
  const V = (s) => [s, s.replace(/ /g, '\u00a0'), s.replace(/fi/g, '\ufb01'), s.replace(/milk/g, '\uff4d\uff49\uff4c\uff4b'), '  ' + s + '  '];
  test.each(['dairy allergy', 'allergic to dairy', 'fish allergy', 'shellfish', 'shell fish', 'milk', 'allergic to milk'])('"%s": every spelling of it gives the same tags and the same open allergies', (plain) => {
    const want = person(plain);
    for (const v of V(plain)) {
      const got = person(v);
      expect(got.tags).toEqual(want.tags);
      expect(got.otherAllergies.length).toBe(want.otherAllergies.length);
      expect(allergyKnown(ev(v))).toBe(true);
    }
  });
  test('a chip with stray spaces ("Dairy ") is the Milk allergy', () => {
    expect(person('', { allergens: ['Dairy '] }).tags).toContain('Milk allergy');
  });
  test('a host custom entry in another spelling is still an allergy', () => {
    expect(allergyKnown(ev('', { guests: [], guestMode: 'count', dietCounts: { 'ｍｉｌｋ': 1 } }))).toBe(true);
    expect(allergyKnown(ev('', { guests: [], guestMode: 'count', dietCounts: { 'shell\u00a0fish': 1 } }))).toBe(true);
  });
});
describe('(r11) celiac is not the gluten-free diet', () => {
  test("guest A's 'gluten free' noted does not cover guest B's 'celiac'", () => {
    const a = ev('gluten free');
    const noted = { ...a, ...allergyKeyPatch(a).patch };
    expect(allergiesNoted(noted)).toBe(true);
    const both = { ...noted, guests: [...noted.guests, { id: 'b', name: 'Ben', rsvp: 'yes', needs: 'celiac' }] };
    expect(allergiesNoted(both)).toBe(false);
  });
  test('the Celiac chip covers a celiac reply', () => {
    expect(allergiesNoted(ev('celiac', { foodChoices: { allergies: 'Celiac' }, allergiesNoted: true }))).toBe(true);
  });
});

// ─── ROUND 12: dairy context is the WHOLE person; severity words are not filler; gluten/wheat allergy is its own need ───
const dg = (extra) => ev('', { guests: [{ id: 'a', name: 'Ana', rsvp: 'yes', ...extra }] });
describe('(r12) the dairy rule reads the whole person: needs, Diets entries, allergen chips, and split entries', () => {
  test.each([
    ['Diets entry "severe dairy"', { diets: ['severe dairy'] }],
    ['Diets entry "nuts/dairy"', { diets: ['nuts/dairy'] }],
    ['Diets entry "allergic to nuts or dairy"', { diets: ['allergic to nuts or dairy'] }],
    ['split entries ["allergic to nuts", "dairy"]', { diets: ['allergic to nuts', 'dairy'] }],
    ['needs "dairy" beside a Peanut chip', { needs: 'dairy', allergens: ['Peanut'] }],
    ['a "dairy" Diets entry beside a Peanut chip', { diets: ['dairy'], allergens: ['Peanut'] }],
  ])('%s is the Milk allergy, and noting the nuts does not settle it', (_n, g) => {
    const e = dg(g);
    expect(personNeeds(e.guests[0])[0].tags).toContain('Milk allergy');
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted({ ...e, allergiesNoted: true, dietaryNotedTags: ['Nut allergy'] })).toBe(false);
  });
  test('a host custom "Severe dairy" is an allergy candidate', () => {
    expect(allergyKnown(ev('', { guests: [], guestMode: 'count', dietCounts: { 'Severe dairy': 1 } }))).toBe(true);
  });
  test.each(['dairy-free (severe)', 'severe dairy-free', 'dairy-free & severe'])('"%s" is open, not a plain diet', (text) => {
    expect(allergyKnown(ev(text))).toBe(true);
  });
  test.each([['Diets chip Dairy-free', { diets: ['Dairy-free'] }], ['Dairy-free beside a Peanut chip', { diets: ['Dairy-free'], allergens: ['Peanut'] }]])('%s stays a DIET', (_n, g) => {
    expect(personNeeds(dg(g).guests[0])[0].tags).not.toContain('Milk allergy');
  });
});
describe('(r12) a gluten or wheat allergy is its own need, never covered by the noted gluten-free diet', () => {
  test.each(['gluten allergy', 'wheat allergy', 'allergic to gluten', 'allergic to wheat', 'celiac'])('after "gluten free" is noted, a later "%s" asks again', (text) => {
    const a = ev('gluten free');
    const noted = { ...a, ...allergyKeyPatch(a).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, { id: 'b', name: 'Ben', rsvp: 'yes', needs: text }] })).toBe(false);
  });
  test('"gluten-free" alone stays a diet and "wheat" alone is not a gluten allergy reply', () => {
    expect(Object.keys(guestNeedCounts(ev('gluten-free'))).filter((k) => /^Other allergy/.test(k))).toEqual([]);
  });
});

// ─── ROUND 13: a gluten or wheat allergy, said any way, is never hidden by a noted gluten-free diet ───
describe('(r13) a gluten allergy after a noted gluten-free guest asks again', () => {
  const noted0 = () => { const a = ev('gluten free'); return { ...a, ...allergyKeyPatch(a).patch }; };
  const withGuest = (g) => { const n = noted0(); return { ...n, guests: [...n.guests, { id: 'b', name: 'Ben', rsvp: 'yes', ...g }] }; };
  test('the RSVP chip "Wheat / gluten" reopens', () => {
    const e = withGuest({ allergens: ['Wheat / gluten'] });
    expect(allergiesNoted(e)).toBe(false);
  });
  test.each(['severe gluten', 'no wheat (severe)', 'allergies: gluten', 'gluten allergic', 'gluten-free (severe)', 'allergic to nuts and gluten', 'wheat allergy', 'celiac'])('"%s" reopens', (needs) => {
    expect(allergiesNoted(withGuest({ needs }))).toBe(false);
  });
  test('a plus-one\'s "severe gluten" reopens', () => {
    expect(allergiesNoted(withGuest({ needs: 'vegan', plusOneNeeds: 'severe gluten' }))).toBe(false);
  });
  test('"allergic to nuts and gluten" reopens even when the nuts are also noted', () => {
    const n = noted0();
    const e = { ...n, dietaryNotedTags: [...(n.dietaryNotedTags || []), 'Nut allergy'], guests: [...n.guests, { id: 'b', name: 'Ben', rsvp: 'yes', needs: 'allergic to nuts and gluten' }] };
    expect(allergiesNoted(e)).toBe(false);
  });
  test.each([['gluten free'], ['no gluten'], ['wheat'], ['nut allergy, gluten free']])('"%s" adds no extra ask once noted', (needs) => {
    const a = ev(needs);
    expect(allergiesNoted({ ...a, ...allergyKeyPatch(a).patch })).toBe(true);
  });
  test('Gluten-free beside a Peanut chip adds no extra ask once noted', () => {
    const a = dg({ diets: ['Gluten-free'], allergens: ['Peanut'] });
    expect(allergiesNoted({ ...a, ...allergyKeyPatch(a).patch })).toBe(true);
  });
  test('the bringers\' draft does not put a chip label in quotation marks', () => {
    const e = { ...ev(''), guests: [{ id: 'b', name: 'Ben', rsvp: 'yes', allergens: ['Wheat / gluten'] }], allergiesNoted: true, dietaryNotedTags: [] };
    const r = dietReopen(e, { list: [{ id: 'd1', name: 'Salad', broughtByCommunity: true }] });
    expect(r.tell.text).not.toMatch(/[“"]/);
  });
});

// ─── FINAL RECHECK: the bringers' draft says the allergy, and an alcohol allergen is an allergy ───
describe('(final) the draft names each allergy, and a diet-word allergen chip is open', () => {
  const fp = { list: [{ id: 'd1', name: 'Salad', broughtByCommunity: true }] };
  const draft = (g) => dietReopen({ ...ev(''), guests: [{ id: 'b', name: 'Ben', rsvp: 'yes', ...g }], allergiesNoted: true, dietaryNotedTags: [] }, fp).tell.text;
  test('needs "vegan" + allergen Kiwi: the draft says kiwi, and does not repeat "vegan" as the allergy', () => {
    const t = draft({ needs: 'vegan', allergens: ['Kiwi'] });
    expect(t).toMatch(/kiwi/i);
    expect(t).not.toMatch(/“vegan”/);
  });
  test('needs "vegan" + the Wheat / gluten chip: the draft keeps the wheat allergy', () => {
    expect(draft({ needs: 'vegan', allergens: ['Wheat / gluten'] })).toMatch(/wheat|celiac/i);
  });
  test('typed words are still quoted in their own case', () => {
    expect(draft({ needs: 'Severe Kiwi Trouble' })).toMatch(/“Severe Kiwi Trouble”/);
  });
  test.each([['alcohol'], ['alcohol allergy']])('allergen %s is known and open', (a) => {
    const e = dg({ allergens: [a] });
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted({ ...e, allergiesNoted: true, dietaryNotedTags: [] })).toBe(false);
  });
});
