// Stage 3 (owner, 12/13/2026): a guest can have several allergies AND several diets, kept as two lists, and
// one meal type (the single meal chip stays single). Made-up guests only.
import { guestNeedLists, dietTagsFor, personNeeds, guestDietCounts, DIET_TAGS } from '../dietRows';
import { itemDietaryFlags } from '../playbooks';
import { allergyAsk } from '../knownFacts';
import { importRows } from '../guestImport';
import { applyMerge } from '../csvParsers';
import { guestListCsv } from '../guestEdits';

const robin = { id: 'g1', name: 'Robin Ellis', rsvp: 'Yes', meal: 'Vegetarian', allergens: ['Peanut', 'Shellfish'], diets: ['Kosher'], needs: '' };

describe('the guest row lists, never one merged list', () => {
  test('meal once, allergies first and all of them, diets apart', () => {
    const l = guestNeedLists(robin);
    expect(l.meal).toBe('Vegetarian');
    expect(l.allergies).toEqual(['Peanut', 'Shellfish']);
    expect(l.diets).toEqual(['Kosher']);
  });
  test('a diet is never listed as an allergy, nor an allergy as a diet', () => {
    const l = guestNeedLists({ ...robin, allergens: ['Milk'], diets: ['Dairy-free', 'Halal'] });
    expect(l.allergies).toEqual(['Milk']);
    expect(l.diets).toEqual(['Dairy-free', 'Halal']);
  });
  test('a note repeating a chip is not listed twice; a guest with nothing lists nothing', () => {
    expect(guestNeedLists({ ...robin, needs: 'peanut' }).allergies).toEqual(['Peanut', 'Shellfish']);
    expect(guestNeedLists({ id: 'x', name: 'Sam' })).toEqual({ meal: null, allergies: [], diets: [], note: '' });
  });
});

describe('a phrase that names two needs loses neither', () => {
  test('dietTagsFor returns every tag, in the vocabulary order of the phrase', () => {
    expect(dietTagsFor('nut allergy and vegetarian').sort()).toEqual(['Nut allergy', 'Vegetarian']);
    expect(dietTagsFor('Peanut')).toEqual(['Nut allergy']);
    expect(dietTagsFor('')).toEqual([]);
  });
  test('the allergy ask hears both allergies a host typed in one answer, and no diet', () => {
    const e = { foodChoices: { allergies: ['Nut allergy', 'Shellfish'], dietary: ['Vegetarian'] } };
    const q = allergyAsk(e);
    expect(q).toMatch(/nut allergy/i);
    expect(q).toMatch(/shellfish/i);
    expect(q).not.toMatch(/vegetarian/i);
  });
  test('personNeeds: 2 allergies + 1 diet + a meal are three kinds, each counted once', () => {
    const [p] = personNeeds(robin);
    expect(p.allergies).toEqual(['Nut allergy', 'Shellfish']);
    expect(p.tags).toEqual(expect.arrayContaining(['Nut allergy', 'Shellfish', 'Kosher', 'Vegetarian']));
    const c = guestDietCounts({ guests: [robin] });
    expect(c['Nut allergy']).toBe(1); expect(c.Shellfish).toBe(1); expect(c.Kosher).toBe(1); expect(c.Vegetarian).toBe(1);
  });
  test('an allergen the invite word reads as a diet (Dairy) is still an allergy when it came as an allergen', () => {
    const [p] = personNeeds({ id: 'g3', name: 'Lee Park', rsvp: 'Yes', allergens: ['Dairy'] });
    expect(p.allergies).toEqual(['Milk allergy']);
  });
});

describe('a dish with several flags, and a guest with several needs', () => {
  test('a shrimp-and-peanut-sauce dish flags both allergies and the meat diet', () => {
    const flags = itemDietaryFlags('Shrimp with peanut sauce', ['Nut allergy', 'Shellfish', 'Vegetarian', 'Kosher']);
    expect(flags).toEqual(expect.arrayContaining(['nuts', 'shellfish', 'not veg', 'check kosher']));
    expect(flags.length).toBeGreaterThanOrEqual(4);
  });
  test('a nut-allergic vegetarian: the cashew chicken line carries both, the plain salad neither', () => {
    expect(itemDietaryFlags('Cashew chicken', ['Nut allergy', 'Vegetarian'])).toEqual(expect.arrayContaining(['nuts', 'not veg']));
    expect(itemDietaryFlags('Green salad', ['Nut allergy', 'Vegetarian'])).toEqual([]);
  });
});

describe('the import keeps an Allergies column apart from Dietary', () => {
  const rows = [{ 'Guest Name': 'Casey Moore', RSVP: 'Yes', Dietary: 'Vegetarian', Allergies: 'Peanuts; Shellfish, Egg' }];
  test('Allergies lands in allergens (several), Dietary in the diet note', () => {
    const g = importRows(rows, 'ngw', 1)[0];
    expect(g.allergens).toEqual(['Peanuts', 'Shellfish', 'Egg']);
    expect(g.needs).toBe('Vegetarian');
    const [p] = personNeeds(g);
    expect(p.allergies).toEqual(expect.arrayContaining(['Nut allergy', 'Shellfish', 'Egg allergy']));
    expect(p.allergies).not.toContain('Vegetarian');
  });
  test('a row with no Allergies column has no allergens', () => {
    const g = importRows([{ 'Guest Name': 'Dana Fox', Dietary: 'Vegan' }], 'ngw', 1)[0];
    expect(g.allergens).toBeUndefined();
  });
});

describe('an import never drops an allergy a guest already reported', () => {
  test('a merge keeps the invite allergens and adds the file\'s', () => {
    const existing = [{ id: 'g1', name: 'Casey Moore', email: 'casey@example.com', allergens: ['Peanut'], needs: '' }];
    const incoming = importRows([{ 'Guest Name': 'Casey Moore', Email: 'casey@example.com', Allergies: 'Egg, peanut' }], 'ngw', 1).map((r) => ({ ...r, _valid: true }));
    const out = applyMerge(existing, incoming, 'merge', 'b1');
    expect(out[0].allergens).toEqual(['Peanut', 'Egg']);
  });
  test('a file with no Allergies column leaves the row\'s allergens alone', () => {
    const existing = [{ id: 'g1', name: 'Casey Moore', email: 'casey@example.com', allergens: ['Peanut', 'Milk'], needs: '' }];
    const incoming = importRows([{ 'Guest Name': 'Casey Moore', Email: 'casey@example.com', Dietary: 'Vegan' }], 'ngw', 1).map((r) => ({ ...r, _valid: true }));
    expect(applyMerge(existing, incoming, 'merge', 'b1')[0].allergens).toEqual(['Peanut', 'Milk']);
  });
  test('the exported CSV carries allergies in their own column, apart from Dietary', () => {
    const { content } = guestListCsv({ name: 'Supper', guests: [{ id: 'g1', name: 'Robin Ellis', needs: 'Kosher', allergens: ['Peanut', 'Shellfish'] }] });
    expect(content).toMatch(/Allergies/);
    expect(content).toMatch(/Peanut; Shellfish/);
  });
});
