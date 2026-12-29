// P8a (NYE list, 12/28/2026). "my 2 kids, 40 guests" read 2 guests, "3 kids plus 20 guests" read 3,
// and "deposit $500, budget $3000" read a $500 budget: the first number won, whatever it was tied to.
// The rule: a count of the children gives way to a count of the whole party that holds it, and a
// number tied to "budget" outranks any other amount.
import { parseSmartEventText } from '../smartParseEvent';

const now = new Date(2026, 11, 28, 12);
const read = (s) => parseSmartEventText(s, { now });

describe('the whole party outranks the children in it', () => {
  const CASES = [
    ['my 2 kids, 40 guests', 40],
    ['2 kids, table for 8 people, 40 guests', 40],
    ['birthday for 3 kids and 20 guests', 20],
    ['cookout, 2 children and 30 people', 30],
    ['2 kids, forty guests', 40],
    ['two kids and forty people', 40],
    ['3 grandkids, headcount 25 attendees', 25],
  ];
  test.each(CASES)('%s', (s, n) => expect(read(s).guests).toBe(n));

  // Parts that do not overlap add up: "plus" says so, and so do adults beside kids.
  const ADDED = [
    ['3 kids plus 20 guests', 23],
    ['20 guests plus 3 kids', 23],
    ['3 kids + 20 friends', 23],
    ['two kids plus forty guests', 42],
    ['dinner for 20 plus 3 kids', 23],
    ['30 people plus my 2 grandkids', 32],
    ['10 kids plus 10 people', 20],
    ['3 kids plus 20 adults', 23],
    ['5 kids and 20 adults', 25],
    ['20 adults, 10 kids', 30],
    ['one adult and two kids', 3],
    ['10 adults, 5 teens and 3 kids', 18],
    // Adults are never read as the whole, even when the other parts add up to them.
    ['10 adults plus 5 kids plus 5 teens', 20],
    ['5 kids plus 5 teens plus 10 adults', 20],
    ['20 adults, 10 kids, 10 teens', 40],
  ];
  test.each(ADDED)('added: %s', (s, n) => expect(read(s).guests).toBe(n));

  const KEPT = [
    ['40 guests: 30 adults and 10 kids', 40],
    // A whole she named beside its parts is not one more part.
    ['25 guests, 5 kids plus 20 adults', 25],
    ['30 people, 10 kids plus 20 adults', 30],
    ['30 guests, 5 kids plus 20 adults', 30],
    ['5 kids plus 20 adults, 25 guests', 25],
    ['for 30, 5 kids plus 20 adults', 30],
    ['25 people: 5 kids plus 20 adults', 25],
    // Parts that add up to a first or last count make it the whole, whatever its noun or joiner.
    ['25 friends, 5 kids plus 20 adults', 25],
    ['25 family members, 5 kids plus 20 adults', 25],
    ['25 guests and 5 kids plus 20 adults', 25],
    ['5 kids plus 20 adults and 25 friends', 25],
    ['party with 15 kids', 15],
    ['12 kids, 3 people are vegan', 12],
    ['10 kids, 2 guests of honor', 10],
    ['30 people, 3 kids', 30],
    ['dinner for 30, 4 people are vegetarian', 30],
    ['16 guests, 8 couples', 16],
  ];
  test.each(KEPT)('unchanged: %s', (s, n) => expect(read(s).guests).toBe(n));
});

describe('the number tied to "budget" is the budget', () => {
  const CASES = [
    ['deposit $500, budget $3000', 3000],
    ['deposit $500, budget around $3000', 3000],
    ['deposit $500, budget about 3000', 3000],
    ['deposit $500, my budget would be $3000', 3000],
    ['deposit $500, budget is about $3k', 3000],
    ['deposit $500, budget for this is roughly 3000', 3000],
    ['deposit $500, budget should be up to $3000', 3000],
    ['deposit $500, budget 3000', 3000],
    ['deposit $500, budget of $3k', 3000],
    ['deposit $500, budget is $3,000', 3000],
    ['deposit $500, $3000 budget', 3000],
    ['deposit $500, 3000 budget', 3000],
    // the per-person rate belongs to the number it follows, not to the total
    ['40 guests, $20 per person for drinks, budget $3000', 3000],
  ];
  test.each(CASES)('%s', (s, n) => expect(read(s).budget).toBe(n));

  const KEPT = [
    ['cookout $500', 500],
    ['March 20 2027, budget 5000', 5000],
    ['5000 budget, 40 people', 5000],
    ['low budget 20 guests, $500', 500],
    ['on a budget for 40 people, $500', 500],
    ['10 people, budget $200 a person', 2000],
    ['10 people, $200 a person for the rental house', 2000],
  ];
  test.each(KEPT)('unchanged: %s', (s, n) => expect(read(s).budget).toBe(n));
});
