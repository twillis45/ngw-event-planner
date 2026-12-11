// ─── COUPLES TRIP ROUTES: THE EDGES (owner request 12/10/2026) ───────────────
// couplesTripRoutes.test.js pins the phrases the rule was written for. This file
// pins the ways a host really types a trip for two that the first rule missed,
// and the sentences next to them that must keep their own type.
import { resolveCanonicalType } from '../eventTaxonomy.mjs';
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { ALL_PLAYBOOKS } from '../playbooks';

const typeOf = (text) => parseSmartEventText(text).type;

describe('a trip for two said without the word "couples"', () => {
  test.each([
    ['romantic weekend trip', 'Couples Trip'],
    ['Romantic weekend getaway to Napa', 'Couples Trip'],
    ['romantic long weekend vacation in Lisbon', 'Couples Trip'],
    ['trip with my wife to Rome', 'Couples Trip'],
    ['Weekend getaway with my husband', 'Couples Trip'],
    ['weekend away with my girlfriend', 'Couples Trip'],
    ['a vacation with my partner in March', 'Couples Trip'],
    ['trip with our fiancé to Lisbon', 'Couples Trip'],
  ])('"%s" is %s', (text, type) => expect(typeOf(text)).toBe(type));

  test('the taxonomy takes "romantic weekend trip" the same way', () => {
    expect(resolveCanonicalType('romantic weekend trip')).toBe('Couples Trip');
    expect(resolveCanonicalType('romantic weekend getaway')).toBe('Couples Trip');
  });
});

describe('a trip with a spouse AND someone else is not a trip for two, and the neighbors do not move', () => {
  test.each([
    ['trip with my wife and kids to Disney', null],
    ['trip with my wife and her sisters', null],
    ['trip with my wife, her parents and our kids', null],
    ["trip with my wife's family to Maine", null],
    ['business trip with my wife to Chicago', null],
    ['girls trip to Nashville', 'Group Trip'],
    ['trip with my friends to Tulum', 'Group Trip'],
    ['50th birthday trip with my husband', 'Birthday'],
    ['anniversary weekend away with my husband', 'Anniversary'],
    ['honeymoon in Maui', null],
    ['bachelorette weekend in Vegas', 'Bachelorette Party'],
    ['cruise to the Bahamas', null],
  ])('"%s" stays %s', (text, type) => expect(typeOf(text)).toBe(type));
});

describe('a "couples" trip with more than two people goes to the plan for a group', () => {
  // Couples Trip is a plan for two (meta.audience 'pair'); it declares where a
  // trip of more people goes (meta.moreThanTwoGoTo), and the parser reads that
  // declaration, naming no type.
  test('the pair plan declares where more than two people go, and that plan exists', () => {
    const pair = ALL_PLAYBOOKS.filter((pb) => pb.meta && pb.meta.audience === 'pair');
    expect(pair.map((pb) => pb.type)).toEqual(['Couples Trip']);
    const to = pair[0].meta.moreThanTwoGoTo;
    expect(ALL_PLAYBOOKS.map((pb) => pb.type)).toContain(to);
    expect(ALL_PLAYBOOKS.find((pb) => pb.type === to).meta.audience).toBeUndefined();
  });

  test.each([
    'couples trip for 8',
    'Couples trip for 4',
    'couples getaway for 3',
    'couples trip with 3 other couples',
    'two couples trip to Cabo',
    'anniversary trip with 6 couples',
    'couples cruise for 5 couples',
  ])('"%s" is a Group Trip', (text) => expect(typeOf(text)).toBe('Group Trip'));

  test.each([
    'couples trip',
    'couples trip for 2',
    'trip for two to Napa',
    'babymoon in Hawaii',
    'romantic getaway for two in Tuscany',
    'anniversary trip to Paris',
  ])('"%s" stays a Couples Trip', (text) => expect(typeOf(text)).toBe('Couples Trip'));

  test('a Group Trip made from it carries the count the host said and the type basis she named', () => {
    const p = parseSmartEventText('couples trip for 8');
    expect(p.type).toBe('Group Trip');
    expect(p.guests).toBe(8);
    expect(p.typeBasis).toBe('named');
  });

  test('a birthday trip for couples is still a Birthday (a type the host named wins)', () => {
    expect(typeOf('50th birthday 8 couples 5 nights Disneyland')).toBe('Birthday');
  });

  test('the event built from the sentence is a Group Trip with its own plan, not a pair plan', () => {
    const text = 'couples trip for 8 to Cabo in June 2027';
    const e = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'cust-ct-8', rsvpCode: 'R'.repeat(22), now: new Date('2026-12-10T15:00:00Z') });
    expect(e.type).toBe('Group Trip');
  });
});
