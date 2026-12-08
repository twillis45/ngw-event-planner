// "THE SPREAD" LEFT THE HOST'S WORDS (owner, 12/6/2026), AND HER OLD ANSWERS
// STILL COUNT. Eleven playbook options carried the word ("Full spread (add hush
// puppies…)"). A host who picked one before the change saved that exact text, so
// the option's rename must read as the same pick or her answer silently drops
// back to the default and re-prices. Same mechanism as the 11/22 cash-bar rename
// (cashBarCover ANSWER_ALIASES).
import { aliasedChoices } from '../playbooks/cashBarCover';
import { ALL_PLAYBOOKS } from '../playbooks';

// [playbook type, decision id, the retired wording a saved event may hold]
const SAVED = [
  ['Baby Shower', 'food_style', 'Host makes a brunch spread'],
  ['Bridal Shower', 'food_style', 'Host makes the spread'],
  ['Engagement Party', 'food_style', 'Potluck spread'],
  ['Card Party', 'food_model', 'Host provides the spread'],
  ['Halloween Party', 'food_model', 'Party spread plus the candy table'],
  ['Kwanzaa Gathering', 'food', 'Host cooks the spread'],
  ['Juneteenth Cookout', 'meaning', 'Source the spread from Black-owned businesses'],
  ['Juneteenth Cookout', 'menu', 'Lighter spread: chicken + sides + plenty of red foods'],
  ['Crab Feast', 'sides', 'Full spread (add hush puppies, mac salad, watermelon)'],
  ['Crab Feast', 'drinks', 'Add a non-alcoholic spread for kids/non-drinkers'],
  ['Crawfish Boil', 'drinks', 'Add a non-alcoholic / kids spread'],
  ['Pupusa Gathering', 'fillings', 'Full spread incl. loroco + ayote/squash'],
  ['Ethiopian Coffee Ceremony', 'fasting_spread', 'Always include a full vegan (ye-tsom) spread'],
];

test.each(SAVED)('%s · %s: a saved "%s" reads as a live option of that decision', (type, id, old) => {
  const pb = ALL_PLAYBOOKS.find((p) => p.type === type);
  const d = (pb.decisions || []).find((x) => x.id === id);
  expect(d.options).not.toContain(old);                 // the old wording is retired
  const read = aliasedChoices({ [id]: old })[id];
  expect(d.options).toContain(read);                    // and it reads as one that exists
});

test('a current answer, or one with no alias, is left exactly as it is', () => {
  const c = { food_style: 'Potluck menu', drinks: 'Beer + soda + water + tea' };
  expect(aliasedChoices(c)).toBe(c);
});
