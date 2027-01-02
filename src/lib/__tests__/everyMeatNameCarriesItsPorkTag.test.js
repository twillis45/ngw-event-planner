// DIET TAGS IN THE DATA (owner "Clear the gaps", 1/2/2027; BRIEF-rule-gaps item 1). The no-pork rule read dish names by word; every meat name the
// app can put on a list now carries a tag, one per name (lib/dishPorkTags), and a new name with no tag fails here.
import { ALL_PLAYBOOKS, normalizeAlternative } from '../playbooks';
import { ALL_SUBSTITUTES } from '../sourcing';
import { isMeatLine, isPorkLine, EXCLUDES, _test } from '../dietAlternatives';
import { PORK_TAGS, porkTagOf } from '../dishPorkTags';

const food = ALL_PLAYBOOKS.flatMap((p) => (p.purchases || []).filter((l) => l.category === 'food' || l.category === 'beverage'));
const items = food.map((l) => l.item);
const swapNames = [...food.flatMap((l) => l.alternatives || []), ...ALL_SUBSTITUTES].map((a) => normalizeAlternative(a).name);
// A line is named by its own words; a swap by the name the list stores for it.
const names = [...new Set([...items, ...swapNames])];
const tagged = Object.values(PORK_TAGS).flat();

test('(premise) the sweep reaches the data and the shared substitutes', () => {
  expect(names).toEqual(expect.arrayContaining(['Pork tenderloin', 'Sausage links', 'Turkey sausage', 'Burger patties']));
  expect(names.filter(isMeatLine).length).toBeGreaterThan(80);
});

test('every meat name carries a tag', () => {
  expect(names.filter((n) => (isMeatLine(n) || isPorkLine(n)) && !porkTagOf(n))).toEqual([]);
});

test('each name is tagged once, and no tag outlives its dish', () => {
  expect(tagged.filter((n, i) => tagged.indexOf(n) !== i)).toEqual([]);
  expect(tagged.filter((n) => !names.includes(n))).toEqual([]);
});

test('a name tagged pork or not pork says so itself', () => {
  expect(PORK_TAGS.pork.filter((n) => !/\b(pork|ham|bacon)\b/i.test(n))).toEqual([]);
  expect(PORK_TAGS.notPork.filter((n) => !/\b(turkey|chicken|beef|cheese)\b/i.test(n) || /\b(pork|ham|bacon)\b/i.test(n))).toEqual([]);
});

// Until the owner rules on the names that do not say, each stays where the word rule had it, so none changes sides unseen.
test('an unstated name is held or offered as the word rule reads it', () => {
  expect(PORK_TAGS.unstatedHeld.filter((n) => !_test.isPork(n))).toEqual([]);
  expect(PORK_TAGS.unstatedOpen.filter((n) => _test.isPork(n))).toEqual([]);
});

test.each(['Halal', 'Kosher'])('%s reads the tag: pork and the held names are off, the rest stay', (diet) => {
  expect([...PORK_TAGS.pork, ...PORK_TAGS.unstatedHeld].filter((n) => !EXCLUDES[diet](n))).toEqual([]);
  // Kosher also rules out shellfish, whatever the pork tag says.
  expect([...PORK_TAGS.notPork, ...PORK_TAGS.unstatedOpen].filter((n) => isPorkLine(n) || (diet === 'Halal' && EXCLUDES.Halal(n)))).toEqual([]);
});
