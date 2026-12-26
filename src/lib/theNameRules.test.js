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
  ])('%s', (sentence, milestoneName, date, name) => {
    expect(eventNameFrom({ sentence, milestoneName, date }).name).toBe(name);
  });
});
