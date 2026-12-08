// The pick-or-new list behind every dropdown that replaced a <datalist>
// (a phone shows no list for a text box over a datalist; owner, 12/8/2026).
import { mergePickOptions, newPickValue } from '../pickOrNew';
import { DEFAULT_GUEST_GROUPS, guestGroupOptions } from '../guestGroups';

describe('mergePickOptions', () => {
  test('defaults first, then what the plan holds, no repeats, blanks dropped', () => {
    expect(mergePickOptions(['A', 'B'], ['C', 'A', '', '  ', null, 'C'])).toEqual(['A', 'B', 'C']);
  });
  test('a stored value that is in no list is appended, so it still shows', () => {
    expect(mergePickOptions(['A'], ['B'], 'Book club')).toEqual(['A', 'B', 'Book club']);
  });
  test('a stored value already listed is not doubled', () => {
    expect(mergePickOptions(['A'], ['B'], 'B')).toEqual(['A', 'B']);
  });
  test('values are trimmed', () => {
    expect(mergePickOptions([' A '], [' A', 'B '], ' B')).toEqual(['A', 'B']);
  });
  test('nothing in, nothing out', () => {
    expect(mergePickOptions()).toEqual([]);
  });
});

describe('newPickValue', () => {
  test('trims the text, and a blank commits nothing', () => {
    expect(newPickValue('  Cousins ')).toBe('Cousins');
    expect(newPickValue('   ')).toBeNull();
    expect(newPickValue(undefined)).toBeNull();
  });
});

describe('guestGroupOptions: one default list for both Group fields', () => {
  test('the defaults are Family, Friends, Work, Neighbors', () => {
    expect(DEFAULT_GUEST_GROUPS).toEqual(['Family', 'Friends', 'Work', 'Neighbors']);
  });
  test('merged with the distinct groups the guests already have, then this guest\'s own', () => {
    const guests = [{ group: 'Cousins' }, { group: 'Family' }, { group: '' }, {}, null, { group: 'Cousins' }];
    expect(guestGroupOptions(guests, 'Book club')).toEqual(['Family', 'Friends', 'Work', 'Neighbors', 'Cousins', 'Book club']);
  });
  test('no guests, no stored group: just the defaults', () => {
    expect(guestGroupOptions(undefined, '')).toEqual(DEFAULT_GUEST_GROUPS);
  });
});

describe('airportPicks: the search-and-pick list for the airport fields', () => {
  const { airportPicks } = require('../airports');
  test('by name the value is the name and the code rides along', () => {
    const [first] = airportPicks('BWI', 'name');
    expect(first.value).toMatch(/Baltimore/i);
    expect(first.raw.code).toBe('BWI');
  });
  test('by code the value is the code and the name rides along', () => {
    const [first] = airportPicks('bw', 'code');
    expect(first.value).toBe('BWI');
    expect(first.raw.name).toMatch(/Baltimore/i);
  });
  test('a blank or unknown query offers nothing, and it is capped', () => {
    expect(airportPicks('')).toEqual([]);
    expect(airportPicks('zzzzqq')).toEqual([]);
    expect(airportPicks('a', 'name', 5).length).toBeLessThanOrEqual(5);
  });
});
