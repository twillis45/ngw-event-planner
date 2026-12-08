// EVERY SUPPLY NAME IS A WHOLE NOUN (owner's iPad review, 12/4/2026).
//
// "Space, seats & helpers" read "Rent folding", "Have these second screen" and
// "Still to get: coolers, folding and folding table." The playbook data was
// fine ("Folding / extra chairs"); the name builder (playbookCapacity's
// shortRental) cut every item at its first "/", so a modifier shared across the
// slash ("Folding / extra chairs", "Cocktail / high-top tables") lost its noun,
// and the owned verb "Have these" was put before singular names.
//
// This walks every playbook's supplies, every choice a supply is gated on, and
// checks the name each row prints, alone and after its verb.
import { ALL_PLAYBOOKS, playbookCapacity } from '../index';

// Words that only describe a thing: a name may not end on one.
const MODIFIERS = new Set([
  'folding', 'extra', 'second', 'secondary', 'cocktail', 'dining', 'reception', 'small', 'large', 'long', 'big',
  'bar', 'food', 'bluetooth', 'picnic', 'portable', 'outdoor', 'indoor', 'high-top', 'pop-up', 'round', 'banquet',
  'serving', 'seated', 'styled', 'low', 'backup', 'kids', 'kid', 'drink', 'beverage', 'ice', 'card', 'coffee',
  'the', 'a', 'an', 'and', 'or', 'with', 'for', 'of', '+',
]);
// -ing words that are things, not descriptions.
const ING_NOUNS = new Set(['seating', 'lighting', 'uplighting', 'bedding', 'signage', 'setting', 'settings', 'staging', 'flooring', 'awning', 'ceiling']);

const lastWord = (s) => String(s).trim().split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9+-]/g, '');

// Every choice value a supply is gated on, so gated supplies are walked too.
function eventsFor(pb) {
  const type = pb.id || pb.type || pb.key;
  const evs = [{ type, guestCount: 13 }];
  for (const r of pb.rentalsGap || []) {
    const w = r && r.whenChoice;
    if (w && Array.isArray(w.in)) for (const v of w.in) evs.push({ type, guestCount: 13, foodChoices: { [w.id]: v } });
  }
  return evs;
}

function allRows() {
  const rows = [];
  for (const pb of ALL_PLAYBOOKS) {
    for (const ev of eventsFor(pb)) {
      for (const owned of [false, true]) {
        const items = ((playbookCapacity(ev) || {}).items) || [];
        const ownedMap = Object.fromEntries(items.map((it) => [it.key, true]));
        const cap = owned ? playbookCapacity({ ...ev, capacityOwned: ownedMap }) : { items };
        for (const it of (cap && cap.items) || []) rows.push({ pb: pb.name || pb.id, it });
      }
    }
  }
  return rows;
}

describe('every supply name is a whole noun', () => {
  const rows = allRows();

  test('there are supplies to check', () => {
    expect(rows.length).toBeGreaterThan(100);
  });

  test('no name ends on a word that only describes a thing ("folding", "cocktail")', () => {
    const bad = [...new Set(rows.map(({ pb, it }) => {
      const name = it.short || it.item;
      const w = lastWord(name);
      const dangling = MODIFIERS.has(w) || (/ing$/.test(w) && !ING_NOUNS.has(w));
      return dangling ? `${pb}: "${it.item}" → "${name}"` : null;
    }).filter(Boolean))];
    expect(bad).toEqual([]);
  });

  test('a name keeps every word the item shares across a slash ("Folding / extra chairs" → "folding chairs")', () => {
    const byItem = {};
    for (const { it } of rows) byItem[it.item] = it.short;
    expect(byItem['Folding / extra chairs']).toBe('folding chairs');
    expect(byItem['Cocktail / high-top tables']).toBe('cocktail tables');
    expect(byItem['Cocktail (high-top) tables']).toBe('cocktail tables');
    expect(byItem['Second screen / projector']).toBe('second screen');
    expect(byItem['Canopy / tent']).toBe('canopy');
    expect(byItem['Cooler / ice bucket']).toBe('cooler');
  });

  test('the stored key never moves, so what a host saved still lands on its row', () => {
    const byItem = {};
    for (const { it } of rows) byItem[it.item] = it.key;
    expect(byItem['Folding / extra chairs']).toBe('folding');
    expect(byItem['Second screen / projector']).toBe('second screen');
    expect(byItem['Folding table']).toBe('folding table');
  });

  test('a row reads as a phrase with its verb: never "Have these" before a singular', () => {
    const bad = [...new Set(rows.map(({ pb, it }) => {
      const name = it.short || it.item;
      const line = (it.verb ? it.verb + ' ' : '') + name;
      if (/^Have these /.test(line) && !/s$/i.test(lastWord(name))) return `${pb}: "${line}"`;
      if (/^Have an? /.test(line) && /s$/i.test(lastWord(name)) && !/(ss|us)$/i.test(lastWord(name))) return `${pb}: "${line}"`;
      return null;
    }).filter(Boolean))];
    expect(bad).toEqual([]);
  });

  test('the watch party reads whole names, owned or not', () => {
    const ev = { type: 'watchParty', guestCount: 13 };
    const names = playbookCapacity(ev).items.map((it) => (it.verb ? it.verb + ' ' : '') + it.short);
    expect(names).toEqual(expect.arrayContaining(['Rent folding chairs', 'Rent folding table']));
    expect(names.some((n) => /folding$/.test(n))).toBe(false);
    const owned = playbookCapacity({ ...ev, capacityOwned: { 'second screen': true, folding: true } }).items
      .map((it) => (it.verb ? it.verb + ' ' : '') + it.short);
    expect(owned).toEqual(expect.arrayContaining(['Have the second screen', 'Have the folding chairs']));
  });
});
