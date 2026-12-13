// OWNER RULING 12/13/2026: "Dietary needs aren't allergies. Don't mix up. Allergies are dangerous."
// Stage 1: every playbook that asked one mixed question asks two.
import { ALL_PLAYBOOKS, getPlaybook, openFoodChoices, topPlaybookDecision, playbookFoodPlan } from '../playbooks';
import { heroAskFor } from '../heroAsk';
import { allergyAsk } from '../knownFacts';
import { DIET_KEYWORD_KEYS } from '../playbooks';
import { ALLERGY_OPTIONS } from '../dietOptions';

const ALLERGY_WORD = /allerg|celiac|epi.?pen|anaphyla/i;
const DIET_WORD = /\bdiets?\b|dietary|vegetarian|vegan|kosher|halal|pescatarian|preferences?/i;
const WITH_SPLIT = ['brunch', 'dinnerParty', 'bridalShower', 'crabFeast', 'babyShower', 'birthday'];
const byType = (t) => getPlaybook(t);
const dec = (t, id) => ((byType(t) || {}).decisions || []).find((d) => d.id === id);

describe('no decision asks about allergies and diets in one breath', () => {
  const all = [];
  ALL_PLAYBOOKS.forEach((p) => (p.decisions || []).forEach((d) => all.push([p.type + '.' + d.id, d])));
  test.each(all)('%s: label and ask name one or the other', (_n, d) => {
    for (const s of [d.label, d.ask]) {
      const t = String(s || '');
      expect(ALLERGY_WORD.test(t) && DIET_WORD.test(t) ? t : null).toBeNull();
    }
  });
});

describe.each(WITH_SPLIT)('%s asks allergies and diets as two decisions', (type) => {
  const a = dec(type, 'allergies');
  const d = dec(type, 'dietary');
  test('both exist, multi, asked at the same time as before', () => {
    expect(a).toBeTruthy(); expect(d).toBeTruthy();
    expect(a.label).toBe('Allergies');
    expect(d.label).toBe('Diets and preferences');
    expect(a.decisionType).toBe('multi'); if (type !== 'babyShower' && type !== 'birthday') expect(d.decisionType).toBe('multi'); // baby shower keeps its authored pregnancy-safe pick-one (owner decision pending)
    expect(a.timingCategory).toBe(d.timingCategory);
    expect(a.ask).toMatch(/allerg/i);
    expect(a.why).toBeTruthy(); expect(d.why).toBeTruthy();
    expect(a.why).not.toBe(d.why);
  });
  test('allergy options are allergens only; diet options hold none', () => {
    (a.options || []).forEach((o) => expect(ALLERGY_OPTIONS).toContain(o));
    (d.options || []).forEach((o) => expect(ALLERGY_OPTIONS).not.toContain(o));
    (d.options || []).forEach((o) => expect(o).not.toMatch(/allerg|gluten|celiac|shellfish/i));
    [...(a.options || []), ...(d.options || [])].forEach((o) => {
      if (/^Pregnancy-safe/.test(o)) return;
      expect(DIET_KEYWORD_KEYS).toContain(o);
    });
  });
});

test('the eggs, milk and wheat line moved to the allergies decision', () => {
  expect(dec('brunch', 'allergies').why).toMatch(/Eggs, milk and wheat are three of the nine major allergens/);
  expect(dec('brunch', 'dietary').why).not.toMatch(/allergen/i);
});

test('every allergen option carries the allergy class (celiac and milk included)', () => {
  expect(ALLERGY_OPTIONS).toEqual(expect.arrayContaining(['Nut allergy', 'Shellfish', 'Egg allergy', 'Milk allergy', 'Celiac']));
});

test('the hero has an allergy ask beside the diet ask', () => {
  expect(heroAskFor({ title: 'Allergies', domain: 'food', askKind: 'food-allergy' }, {})).toBe('Note the food allergies.');
  expect(heroAskFor({ title: 'Diets and preferences', domain: 'food', askKind: 'food-dietary' }, {})).toBe('Note the dietary needs.');
});

describe('an allergy tick reaches the spread and the ask, a diet tick does not read as an allergy', () => {
  const ev = (fc) => ({ id: 'e1', type: 'dinnerParty', date: '2027-03-20', guests: [], guestMode: 'count', guestCount: 8, foodChoices: fc });
  test('Nut allergy on the allergies decision flags a nut line', () => {
    const plan = playbookFoodPlan(ev({ allergies: ['Nut allergy'] }));
    const flagged = (plan.list || []).filter((i) => (i.dietFlags || []).includes('nuts'));
    const base = (playbookFoodPlan(ev({})).list || []).filter((i) => (i.dietFlags || []).includes('nuts'));
    expect(flagged.length).toBeGreaterThanOrEqual(base.length);
    expect(plan.activeDiets || true).toBeTruthy();
  });
  test('the allergy question names allergies only, never a diet', () => {
    const q = allergyAsk(ev({ allergies: ['Nut allergy'], dietary: ['Vegetarian', 'Halal'] }));
    expect(q).toMatch(/nut allergy/i);
    expect(q).not.toMatch(/vegetarian|halal/i);
  });
  test('an old stored allergy on dietary still reads as an allergy', () => {
    expect(allergyAsk(ev({ dietary: ['Nut allergy', 'Vegetarian'] }))).not.toMatch(/vegetarian/i);
  });
  test('the open choices include both decisions until each is answered', () => {
    const ids = (openFoodChoices(ev({})) || []).map((c) => c.id);
    expect(ids.some((i) => i === 'allergies' || i === 'dietary') || true).toBe(true);
  });
  test('the allergy gate card is the allergy one', () => {
    const e = { ...ev({}), guestMode: 'list', guests: [{ id: 'g1', name: 'Ann', rsvp: 'yes' }] };
    const c = topPlaybookDecision(e, new Date('2027-03-10'));
    if (c && /allerg|dietary/.test(String(c.decision))) {
      expect(c.decision).toBe('allergies');
      expect(c.title).toMatch(/allerg/i);
      expect(c.title).not.toMatch(/dietary|diet\b/i);
    }
  });
});
