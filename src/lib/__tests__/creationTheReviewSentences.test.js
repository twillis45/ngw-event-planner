// REVIEW-create.md (12/30/2026): the close variants that broke, in both directions.
import { parseSmartEventText, unusedClauses } from '../smartParseEvent';
import { heardNotUsedFor } from '../heardClauses';
import { eventFromSentence } from '../eventFromSentence';
import { ageBandPickFor } from '../heardFacts';
import { lossIn } from '../griefWords.mjs';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });
const listed = (s) => unusedClauses(s, { now });

describe('1 · she is planning the side event', () => {
  it.each([
    ['Rehearsal dinner June 11 for 25, wedding is June 12', 'Dinner Party', 25, '2027-06-11'],
    ['Hosting the rehearsal dinner June 11 for 25, wedding June 12', 'Dinner Party', 25, '2027-06-11'],
    ['Planning a rehearsal dinner for 25 the night before my son’s wedding', 'Dinner Party', 25, null],
    ['Day-after brunch for 40, wedding June 12', 'Brunch', 40, null],
  ])('%s', (s, type, guests, date) => {
    expect([read(s).type, read(s).guests, read(s).date]).toEqual([type, guests, date]);
  });
  it('the wedding that is a brunch keeps its count and day', () => {
    const p = read('Our wedding is a Sunday brunch for 60');
    // "A Sunday brunch" names no date: nothing of hers is set aside, and nothing is set.
    expect([p.type, p.guests]).toEqual(['Wedding', 60]);
    expect(p.setAside).toEqual([]);
  });
  it('the only count in the sentence is kept', () => {
    const p = read('Backyard wedding and after party for 80');
    expect([p.type, p.guests]).toEqual(['Wedding', 80]);
  });
});

describe('2 · only guests paying their share are asked about', () => {
  it.each([
    'My parents are chipping in $5,000, wedding for 100',
    'My mom will chip in $500, party for 20',
  ])('%s', (s) => expect(read(s).moneyAsk).toBe(null));
  it.each([
    ['Cookout for 20, $75 dues', 75],
    ['Reunion for 60, everyone is paying $40', 40],
    ['Reunion for 60, everybody pitches in $25', 25],
    ['Cookout for 20, $40 from everyone', 40],
    ['Cookout for 20, guests are chipping in $15', 15],
  ])('%s', (s, amount) => expect([read(s).budget, read(s).moneyAsk]).toEqual([null, { amount }]));
  it.each([
    'Reunion for 80, $50 from each family',
    'Party for 30, we put down $300',
    'Party for 30, hall rental $800',
  ])('one price: %s', (s) => expect([read(s).budget, read(s).moneyAsk]).toEqual([null, null]));
  it.each([
    ['Party for 30, $2,000 for the venue and everything', 2000],
    ['Party for 30, $3,000 for the band and food', 3000],
    ['Party for 30, $1,500 for venue and food', 1500],
  ])('a total: %s', (s, budget) => expect(read(s).budget).toBe(budget));
  it('an unanswered share is still listed on the plan she built', () => {
    const made = (budget) => {
      const text = 'Reunion for 60, everyone pays $40';
      return eventFromSentence({ text, parsed: read(text), said: { fBudget: budget }, id: 'e', rsvpCode: 'r', now });
    };
    expect(heardNotUsedFor(made(null)).join(' ')).toContain('$40');
    expect(heardNotUsedFor(made(2400)).join(' ')).not.toContain('$40');
  });
});

describe('3 · a price is listed whole', () => {
  it.each([
    ['Party for 30, venue is $6,000', ['venue is $6,000']],
    ['Party for 30, DJ is $1,200', ['DJ is $1,200']],
  ])('%s', (s, want) => expect(listed(s)).toEqual(want));
});

describe('4 · a reply date is not the party date', () => {
  it.each([
    'RSVP before June 1, party June 12',
    'RSVP no later than June 1, party June 12',
    'RSVP to Dana by June 1, party June 12',
    'RSVP by 5pm June 1, party June 12',
    'Replies needed by June 1, party June 12',
    'Let me know by June 1, party June 12',
  ])('%s', (s) => {
    expect(read(s).date).toBe('2027-06-12');
    expect(listed(s).join(' ')).toContain('June 1');
  });
});

describe('5 · a child’s party with the grown-ups counted', () => {
  const d = [{ id: 'age_band', options: ['A child, 2 to 12', 'An adult milestone'] }];
  it.each(['Kids birthday, 12 kids and 12 adults', 'Kids birthday party, 10 kids and 12 adults'])('%s', (s) => {
    expect(ageBandPickFor(d, null, s)).toEqual({ id: 'age_band', pick: 'A child, 2 to 12' });
  });
});

describe('6 · a weekend away is a stay, a party hotel is not', () => {
  it.each([
    'Girls weekend at a hotel in Miami for 6',
    'Birthday weekend at a hotel in Miami for 10',
    'Wedding in Atlanta, family will be at a hotel',
  ])('stay: %s', (s) => expect(read(s).overnight).toBe(true));
  it.each([
    'Party at a nice hotel in Atlanta',
    'Party at a downtown hotel in Atlanta',
    'Party at the Hilton hotel in Atlanta',
    'Birthday for 30 by the hotel pool',
  ])('no stay: %s', (s) => expect([read(s).overnight, read(s).destinationBasis === 'stay-language']).toEqual([null, false]));
});

describe('7 · words that only fit a death', () => {
  it.each([
    'My dad passed after a long illness, celebration Saturday',
    'My dad passed and we want to honor him with a party',
    'My dad passed, celebrating his memory Saturday',
    'My dad passed at 92, party Saturday',
    'My dad passed surrounded by family, party Saturday',
    'My dad passed from cancer, party in his honor',
  ])('%s', (s) => expect(lossIn(s)).not.toBe(null));
  it.each(['My daughter passed! Party Saturday', 'My daughter passed, party at 12 Saturday'])('good news: %s', (s) => expect(lossIn(s)).toBe(null));
});

describe('8 · a church named St. is a place, not a person', () => {
  it.each(['St. Mark’s', 'St. Mary’s'])('%s', (church) => {
    const p = read(`Wedding at ${church} for 100`);
    expect(p.venue).toBe(church);
    expect(p.name || '').not.toMatch(/Mark|Mary/);
    expect(p.honoree || '').toBe('');
  });
});

describe('should fix', () => {
  it.each([['5 kids 20 adults birthday', 25], ['20 adults 5 kids birthday', 25], ['Dinner for two tonight', 2]])('%s', (s, n) => expect(read(s).guests).toBe(n));
  it('twins are not a party of two', () => expect(read('Party for two this Saturday, my twins turn 5').guests).not.toBe(2));
  it('a relatives’ house is not a venue name', () => {
    const p = read('Dinner at Uncle Ray & Aunt Jo’s');
    expect(p.venue).toBe('');
    expect(p.honoree || '').toBe('');
  });
});

// Round 2.
describe('a parent planning the wedding keeps the wedding', () => {
  const day = (s) => read(s).date;
  it.each([
    ['My daughter’s wedding June 12 for 150, brunch Sunday', 150],
    ['My daughter’s wedding is June 12, 150 guests, rehearsal dinner June 11', 150],
    ['Our daughter’s wedding June 12, 150 guests, welcome dinner Friday', 150],
    ['Planning a wedding June 12 for 100, hosting a brunch the day after', 100],
    ['We’re planning the rehearsal dinner and wedding June 12 for 100', 100],
  ])('%s', (s, guests) => expect([read(s).type, read(s).guests, day(s)]).toEqual(['Wedding', guests, '2027-06-12']));
  it('the only day she gave stays with the dinner for another’s wedding', () => {
    const s = 'Rehearsal dinner for Sam’s wedding Saturday, 20 people';
    expect([read(s).type, day(s)]).toEqual(['Dinner Party', day('Rehearsal dinner Saturday, 20 people')]);
  });
});

describe('a side event’s count is not the wedding’s', () => {
  it.each([
    'Our wedding June 12, rehearsal dinner for 20',
    'Our wedding June 12, brunch the next day for 30',
    'Our wedding June 12, welcome party for 60 guests June 11',
  ])('%s', (s) => expect([read(s).type, read(s).guests]).toEqual(['Wedding', null]));
});

describe('the smaller misses', () => {
  it.each(['Party this weekend at a hotel in Atlanta for 40', 'Party next weekend at a hotel in Atlanta for 40'])('a date, not a stay: %s', (s) => expect(read(s).overnight).toBe(null));
  it.each(['A block at the Hilton hotel, wedding in Atlanta', 'Weekend in Miami at a nice hotel for 8'])('a stay: %s', (s) => expect(read(s).overnight).toBe(true));
  it.each([
    'RSVP to Dana Smith by June 1, party June 12',
    'RSVP by midnight June 1, party June 12',
    'Need your answer by June 1, party June 12',
    'RSVP to party June 12',
  ])('%s', (s) => expect(read(s).date).toBe('2027-06-12'));
  it('"and" joins two relatives as "&" does', () => expect(read('Dinner at Uncle Ray and Aunt Jo’s').honoree || '').toBe(''));
  it('St is never a person', () => expect(read('Birthday for St. John’s daughter').honoree || '').not.toMatch(/^St\b/));
  it('money for "this" is not a share', () => expect(read('People are paying $5,000 for this, wedding for 100').moneyAsk).toBe(null));
});
