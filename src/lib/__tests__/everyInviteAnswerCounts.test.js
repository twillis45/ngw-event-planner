// ─── EVERY ANSWER THE INVITE OFFERS COUNTS (owner OK, 12/2/2026) ─────────────
// The invite asks from dietOptions (MEALS, ALLERGENS, DIET_RULES) and the food
// plan counts through dietTagFor. Seven of those answers mapped to no tag, so a
// guest who picked "Peanut" or "No alcohol" moved nothing: Peanut, Tree nuts,
// Milk, Wheat / gluten, Sesame, Fish, No alcohol.
// Fish and Sesame get their own tags (Fish allergy, Sesame allergy), which the
// keyword table already flags lines for.
import { dietTagFor, guestDietCounts, dietCountsFor, DIET_TAGS } from '../dietRows';
import { MEALS, ALLERGENS, DIET_RULES } from '../dietOptions';
import { playbookFoodPlan, DIET_KEYWORD_KEYS } from '../playbooks/index';
import { localISO } from '../dates';

const EXPECT = {
  Peanut: 'Nut allergy', 'Tree nuts': 'Nut allergy', Milk: 'Milk allergy',
  'Wheat / gluten': 'Gluten-free', Sesame: 'Sesame allergy', Fish: 'Fish allergy',
  'No alcohol': 'Alcohol-free', Egg: 'Egg allergy', Soy: 'Soy allergy', Shellfish: 'Shellfish',
  'Gluten-free': 'Gluten-free', 'Dairy-free': 'Dairy-free', Halal: 'Halal', Kosher: 'Kosher',
  Vegetarian: 'Vegetarian', Vegan: 'Vegan', Pescatarian: 'Pescatarian',
};

describe('every answer the invite offers resolves to a diet tag', () => {
  for (const answer of [...MEALS.filter((m) => m !== 'Standard'), ...ALLERGENS, ...DIET_RULES]) {
    test(`"${answer}" → ${EXPECT[answer]}`, () => {
      expect(dietTagFor(answer)).toBe(EXPECT[answer]);
    });
  }

  test('"Standard" is a meal, not a diet', () => {
    expect(dietTagFor('Standard')).toBeNull();
  });

  test('every tag it resolves to is a tag the stepper offers', () => {
    for (const tag of Object.values(EXPECT)) expect(DIET_TAGS).toContain(tag);
  });

  test('every resolved tag flags lines, or is declared flag-free', () => {
    for (const tag of ['Nut allergy', 'Dairy-free', 'Milk allergy', 'Gluten-free', 'Sesame allergy', 'Fish allergy', 'Alcohol-free']) {
      expect(DIET_KEYWORD_KEYS).toContain(tag);
    }
  });
});

describe('a reply with those answers moves the count', () => {
  const guests = [
    { id: 'a', name: 'Avery Lane', rsvp: 'Yes', allergens: ['Peanut', 'Tree nuts'] },
    { id: 'b', name: 'Riley Stone', rsvp: 'Yes', allergens: ['Milk', 'Fish'], diets: ['No alcohol'] },
    { id: 'c', name: 'Morgan Vale', rsvp: 'Yes', allergens: ['Wheat / gluten', 'Sesame'] },
    { id: 'd', name: 'Jordan Pike', rsvp: 'No', allergens: ['Peanut'] },
  ];

  test('each guest counts once per tag; a no counts nothing', () => {
    expect(guestDietCounts({ guests })).toEqual({
      'Nut allergy': 1, 'Milk allergy': 1, 'Fish allergy': 1, 'Alcohol-free': 1, 'Gluten-free': 1, 'Sesame allergy': 1,
    });
  });

  test('the food plan flags the lines: a fish fry flags the fish for a Fish reply', () => {
    const d = new Date(); d.setDate(d.getDate() + 40);
    const plan = playbookFoodPlan({ id: 'e', type: 'Fish Fry', date: localISO(d), guestMode: 'list', foodChoices: { sourcing: 'We cook it ourselves' }, guests: [guests[1]] });
    const fish = (plan.list || []).find((i) => i.id === 'p_fish');
    expect(fish.dietFlags).toContain('fish');
    expect(dietCountsFor({ guests: [guests[1]] })['Fish allergy']).toBe(1);
  });
});
