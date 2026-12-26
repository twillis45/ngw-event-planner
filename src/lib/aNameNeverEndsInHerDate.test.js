// "brunch Sunday Dec 30" was named "Brunch Sunday Dec" (simulator pass 12/25/2026). All data is invented.
import { eventNameFrom } from './eventName';

describe('the name never ends inside her date', () => {
  it.each([
    ['brunch Sunday Dec 30', 'Brunch', 'Brunch'],
    ['cookout Saturday June 5', 'Cookout', 'Cookout'],
    ['game night Fri Oct 9', 'Game Night', 'Game Night'],
    ['brunch May 3', 'Brunch', 'Brunch'],
    ['brunch Sunday, December 30', 'Brunch', 'Brunch'],
    // A lone weekday stays: "Taco Tuesday" is a name.
    ['friendsgiving Saturday', 'Friendsgiving', 'Friendsgiving Saturday'],
    ['taco Tuesday', 'Taco Night', 'Taco Tuesday'],
    ['brunch Sunday Morning', 'Brunch', 'Brunch'],
    ['dinner Friday Night', 'Dinner Party', 'Dinner'],
    ['game night Friday night', 'Game Night', 'Game Night'],
    ['brunch Sunday 12/30', 'Brunch', 'Brunch'],
    // Names that hold a month or a day are kept whole.
    ['cookout Fourth of July', 'The Cookout', 'Cookout Fourth of July'],
    ['cookout Fourth of July 4', 'The Cookout', 'Cookout Fourth of July'],
    ['dinner Good Friday', 'Dinner Party', 'Dinner Good Friday'],
    ['dinner Good Friday April 3', 'Dinner Party', 'Dinner Good Friday'],
    ['birthday Aunt May', 'Birthday', 'Birthday Aunt May'],
    ['birthday Aunt May 3', 'Birthday', 'Birthday Aunt May'],
    ['Wedding Mark & May', 'Wedding', 'Wedding Mark & May'],
    ['Easter Sunday April 5', 'Easter', 'Easter Sunday'],
    ['dinner tonight', 'Dinner Party', 'Dinner'],
    // A day or month BEFORE the occasion is part of its name.
    ['Sunday brunch Dec 30', 'Brunch', 'Sunday Brunch'],
    ['Friday fish fry at 6', 'Fish Fry', 'Friday Fish Fry'],
    ['Fourth of July cookout', 'Cookout', 'Fourth of July Cookout'],
  ])('%s', (sentence, milestoneName, name) => {
    expect(eventNameFrom({ sentence, milestoneName }).name).toBe(name);
  });
});
