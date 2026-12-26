// Where a name ends, tried on generated tables. All data is invented.
import { eventNameFrom } from './eventName';

const DATES = ['June 5', 'June 2027', 'June the 5th', 'the 5th of June'];
const LEADS = ['', 'early ', 'mid ', 'late ', 'sometime ', 'next ', 'this ', 'spring ', 'fall ', 'week of ', 'weekend of ', 'the week of ', 'end of ', 'around ', 'on '];
const OCCASIONS = [['wedding', 'Wedding', 'Wedding'], ['brunch', 'Brunch', 'Brunch'], ['birthday Sam', 'Birthday', 'Birthday Sam']];
describe('a name ends where her date begins', () => {
  it.each(OCCASIONS.flatMap(([head, occ, name]) => LEADS.flatMap((l) => DATES.map((d) => [`${head} ${l}${d}`, occ, name]))))('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
  it.each([
    ['dinner Meatless Monday Jan 5', 'Dinner Party', '2027-01-05', 'Dinner Meatless Monday'],
    ['brunch Small Business Saturday Nov 29', 'Brunch', '2027-11-29', 'Brunch Small Business Saturday'],
    ['girls weekend June 5', 'Girls Weekend', '', 'Girls Weekend'],
    ['cookout Fourth of July 4', 'The Cookout', '', 'Cookout Fourth of July'],
    ['brunch party Sunday Dec 30', 'Brunch', '2026-12-30', 'Brunch Party'],
  ])('%s', (sentence, milestoneName, date, name) => {
    expect(eventNameFrom({ sentence, milestoneName, date }).name).toBe(name);
  });
});

describe('a name never ends part way through a date', () => {
  it.each([
    ['birthday Aunt Rosa June 5', 'Birthday', 'Birthday Aunt Rosa'],
    ['graduation party Sam May 22', 'Graduation', 'Graduation Party Sam'],
    ['wedding Sam June 2027', 'Wedding', 'Wedding Sam'],
    ['birthday Sam June the 5th', 'Birthday', 'Birthday Sam'],
    ['birthday Sam the 5th of June', 'Birthday', 'Birthday Sam'],
    ['birthday Aunt May June 5', 'Birthday', 'Birthday Aunt May'],
    ['birthday Aunt May 3', 'Birthday', 'Birthday Aunt May'],
    ['Wedding Mark & May 3', 'Wedding', 'Wedding Mark & May'],
  ])('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
});

describe('a weekday that is not her date is not in the name', () => {
  // 2026-12-30 is a Wednesday; 2027-01-02 a Saturday.
  it.each([
    ['brunch party Sunday Dec 30', 'Brunch', '2026-12-30', 'Brunch Party'],
    ['brunch party Friday night Dec 30', 'Brunch', '2026-12-30', 'Brunch Party'],
    ['brunch party Saturday Jan 2', 'Brunch', '2027-01-02', 'Brunch Party Saturday'],
    ['taco Tuesday Jan 2', 'Taco Night', '2027-01-02', 'Taco Tuesday'],
    ['dinner Good Friday Jan 2', 'Dinner Party', '2027-01-02', 'Dinner Good Friday'],
    // Dec 30, 2026 is a Wednesday: the weekday leaves the name wherever it sits (owner, 12/25/2026).
    ['Sunday brunch Dec 30', 'Brunch', '2026-12-30', 'Brunch'],
    ['Sunday brunch Dec 27', 'Brunch', '2026-12-27', 'Sunday Brunch'],
  ])('%s', (sentence, milestoneName, date, name) => {
    expect(eventNameFrom({ sentence, milestoneName, date }).name).toBe(name);
  });
});

// Fourth review (12/26/2026): a season can be her person's name, and the words that only lead into a date leave with it.
describe('a season typed as a name is kept', () => {
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const HEADS = [['wedding Bob &', 'Wedding', 'Wedding Bob &'], ['birthday Aunt', 'Birthday', 'Birthday Aunt'],
    ['baby shower', 'Baby Shower', 'Baby Shower'], ['birthday Cousin', 'Birthday', 'Birthday Cousin']];
  it.each(HEADS.flatMap(([head, occ, name]) => SEASONS.flatMap((s) => ['June 5', 'October 2027'].map((d) => [`${head} ${s} ${d}`, occ, `${name} ${s}`]))))('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
  it('a name said all small after a person word is still a name', () => {
    expect(eventNameFrom({ sentence: 'wedding bob & summer june 5', milestoneName: 'Wedding' }).name).toBe('Wedding Bob & Summer');
  });
  it('a name never ends in "&"', () => {
    expect(eventNameFrom({ sentence: 'wedding Bob & June 5 2027', milestoneName: 'Wedding' }).name).not.toMatch(/&$/);
  });
  it.each(['brunch summer June 5', 'brunch end of summer June 5', 'brunch early Summer June 5'])('a season that leads a date leaves: %s', (sentence) => {
    expect(eventNameFrom({ sentence, milestoneName: 'Brunch' }).name).toBe('Brunch');
  });
});

describe('no word that only led into her date is left behind', () => {
  const ORDINAL_RUNS = ['first', 'second', 'third', 'fourth', 'last'].flatMap((o) => ['weekend of June 5', 'weekend June 2027', 'Saturday June 12', 'week of June 5', 'weekend in June'].map((t) => `${o} ${t}`));
  const VAGUE = ['Early June', 'early June', 'Mid-June', 'mid June', 'Late October', 'End of June', 'the end of June', 'start of May', 'the last weekend in June', 'noon June 5', 'midnight Dec 31'];
  const HEADS = [['brunch', 'Brunch', 'Brunch'], ['birthday Sam', 'Birthday', 'Birthday Sam']];
  it.each(HEADS.flatMap(([head, occ, name]) => [...ORDINAL_RUNS, ...VAGUE].map((w) => [`${head} ${w}`, occ, name])))('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
  it.each([
    ['birthday John the Third', 'Birthday', 'Birthday John the Third'],
    ['birthday Aunt June', 'Birthday', 'Birthday Aunt June'],
    ['Black Friday brunch', 'Brunch', 'Black Friday Brunch'],
    ['dinner Second Sunday', 'Sunday Dinner', 'Dinner'],
  ])('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
});
it('a name is not left ending in "&" when what followed it was her date', () => {
  expect(eventNameFrom({ sentence: 'wedding Bob & the week of June 5', milestoneName: 'Wedding' }).name).toBe('Wedding Bob');
});
it.each(['the week of June 5', 'the first weekend of June', 'early in June 5', 'the end of June'])('the five-word limit does not stop the date being found: %s', (when) => {
  expect(eventNameFrom({ sentence: `graduation party Sam ${when}`, milestoneName: 'Graduation' }).name).toBe('Graduation Party Sam');
});
it('a counted date before the occasion is part of her name for it', () => {
  expect(eventNameFrom({ sentence: 'annual second Saturday brunch', milestoneName: 'Brunch' }).name).toBe('Annual Second Saturday Brunch');
});
