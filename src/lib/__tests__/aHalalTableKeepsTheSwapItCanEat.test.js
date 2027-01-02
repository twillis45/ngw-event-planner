// THE NO-PORK RULES OVER EVERY PLAYBOOK'S SWAPS (1/2/2027). They set aside a turkey sausage the host chose (any "sausage" read as pork)
// and put the pork sausage back; and they set aside snow crab for blue crab, which Kosher rules out just the same.
import { ALL_PLAYBOOKS, normalizeAlternative, playbookFoodPlan } from '../playbooks';
import { EXCLUDES, isPorkLine } from '../dietAlternatives';

const ev = (type, over = {}) => ({ id: 'e', type, date: '2099-01-10', guestMode: 'count', guestCount: 20, guestCountSource: 'host', guestCountLocked: true, foodChoices: {}, ...over });
const linesOf = (e) => ((playbookFoodPlan(e) || {}).list || []).filter((l) => l && !l.added);
const DIETS = ['Halal', 'Kosher'];
const table = (diet) => ({ foodChoices: { dietary: [diet] } });
const namedBird = (n) => /\b(turkey|chicken|beef)\b/i.test(n) && !/\b(pork|ham)\b/i.test(n);

// Every swap any playbook's list offers at a table with no rules (authored or shared), once per diet.
const swaps = ALL_PLAYBOOKS.flatMap((p) => linesOf(ev(p.type)).flatMap((l) => (l.alternatives || [])
  .map((a) => normalizeAlternative(a).name)
  .flatMap((alt) => DIETS.map((diet) => ({ type: p.type, id: l.id, item: (p.purchases.find((x) => x.id === l.id) || {}).item || l.item, alt, diet })))));
const where = (s) => `${s.diet} ${s.type}::${s.id} ${s.alt}`;
const shown = (s) => linesOf(ev(s.type, { ...table(s.diet), foodSwap: { [s.id]: s.alt } })).find((l) => l.id === s.id);

test('(premise) the sweep reaches the swaps the review named', () => {
  const found = swaps.map((s) => `${s.type}: ${s.alt}`);
  expect(found).toEqual(expect.arrayContaining(['The Cookout: Turkey sausage', 'Crawfish Boil: Turkey sausage', 'Low Country Boil: Turkey sausage', 'Crab Feast: Snow crab clusters', 'Dinner Party: Pork tenderloin']));
});

test('a turkey, chicken or beef swap stays picked and stays offered', () => {
  const birds = swaps.filter((s) => namedBird(s.alt));
  expect(birds.length).toBeGreaterThan(10);
  expect(birds.filter((s) => (shown(s) || {}).item !== s.alt).map(where)).toEqual([]);
  expect(birds.filter((s) => !((linesOf(ev(s.type, table(s.diet))).find((l) => l.id === s.id) || {}).alternatives || []).some((a) => normalizeAlternative(a).name === s.alt)).map(where)).toEqual([]);
});

test('a pick is set aside only for a line the table can eat', () => {
  const wrong = swaps.filter((s) => {
    const line = shown(s);
    const aside = line.item !== s.alt;
    return aside !== (EXCLUDES[s.diet](s.alt) && !EXCLUDES[s.diet](s.item));
  });
  expect(wrong.map(where)).toEqual([]);
});

test.each(DIETS)('%s: sausage named for a bird or beef is not pork, other sausage still is', (diet) => {
  for (const n of ['Turkey sausage', 'Chicken sausage', 'Beef sausage links', 'Beef hot dogs', 'Turkey bacon', 'Turkey smoked sausage']) expect([n, EXCLUDES[diet](n)]).toEqual([n, false]);
  for (const n of ['Sausage links', 'Smoked sausage / andouille', 'Hot dogs', 'Bacon or breakfast sausage', 'Smoked turkey, ham hocks, or neck bones', 'Carved turkey or ham', 'Turkey and pork sausage']) expect([n, EXCLUDES[diet](n)]).toEqual([n, true]);
});

test('the plan says pork is off exactly where a pork pick was set aside, on every swap', () => {
  const wrong = swaps.filter((s) => {
    const plan = playbookFoodPlan(ev(s.type, { ...table(s.diet), foodSwap: { [s.id]: s.alt } }));
    const aside = (plan.list.find((l) => l.id === s.id) || {}).item !== s.alt;
    return JSON.stringify(plan.porkOffFor) !== JSON.stringify(aside && isPorkLine(s.alt) ? [s.diet] : []);
  });
  expect(wrong.map(where)).toEqual([]);
});
