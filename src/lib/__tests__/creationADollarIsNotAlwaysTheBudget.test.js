// GAPS-workflow #1 (owner approved 12/29/2026: "ask whole budget or each share"; never guess).
import { parseSmartEventText, unusedClauses } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });

describe('one price is not the budget', () => {
  it.each([
    '$500 deposit at Ruby Hall, party June 12 2027 for 50',
    'Wedding for 100, venue is $6,000',
    'Birthday for 30, DJ is $400',
    'Retirement party for 40, $50 gift',
    'Dues are $75 a household, reunion for 80',
    'Cookout for 20, $40 per family',
  ])('%s', (s) => {
    expect(read(s).budget).toBe(null);
    expect(read(s).moneyAsk).toBe(null);
    expect(unusedClauses(s, { now }).join(' ')).toMatch(/\$/);
  });
});

describe('a share is asked about, never guessed', () => {
  it.each([
    ['Reunion for 60, everyone pays $40', 40],
    ['Reunion for 60, dues are $75', 75],
    ['Cookout for 20, guests chip in $15', 15],
    ['Crab feast for 25, $35 a share', 35],
  ])('%s', (s, amount) => {
    expect(read(s).budget).toBe(null);
    expect(read(s).moneyAsk).toEqual({ amount });
  });
});

describe('a budget she named is still the budget', () => {
  it.each([
    ['cookout for 20, budget $500', 500],
    ['cookout, $500, 40 people', 500],
    ['Reunion for 60, $40 per person', 2400],
    ['$200 a person, 10 people', 2000],
    ['$500 deposit, budget $3000', 3000],
    ['$500 deposit, $2,000 total, 40 guests', 2000],
    ['My parents are paying $20,000, wedding for 100', 20000],
    ['cookout for 30, under $300', 300],
    ['wedding, venue budget $6000', 6000],
  ])('%s', (s, budget) => {
    expect(read(s).budget).toBe(budget);
    expect(read(s).moneyAsk).toBe(null);
  });
});
