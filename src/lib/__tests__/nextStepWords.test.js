// THE NEXT STEP CARD IN A FRIEND'S WORDS (owner YES 12/10/2026, canvas Light-WM5 / Light-WM2).
// Fixture: Priya's 40th, the day before. Three vendors owe payments, five steps slid.
import { heroLateSubject, heroOwedRows, lateSubjectLine, slidWords } from '../nextStepWords';
import { heroStatusLine } from '../heroStatusLine';
import { planRunwayLine } from '../planRunway';

const vendors = [
  { id: 'v1', name: 'Saffron & Sage Catering', cost: 3000, depositPaid: true, depositAmt: 375 },
  { id: 'v2', name: 'Buttercream & Co.', cost: 300 },
  { id: 'v3', name: 'The Loft', cost: 2000, depositPaid: true, depositAmt: 400 },
  { id: 'v4', name: 'Paid Up Photo', cost: 900, balancePaid: true },
  { id: 'v5', name: 'Spin City Entertainment', cost: 1500 },
];
const pay = (id, d) => ({ key: id, askKind: 'vendor-pay', dueInDays: d, route: { vendorId: id } });
const hero = (...items) => ({ kind: 'bundle', askKind: 'vendor-pay', count: items.length, items });

describe('the line under the headline says the hero\'s own subject', () => {
  test('a payments hero says payments, not decisions', () => {
    const subject = heroLateSubject(hero(pay('v1', -13), pay('v2', -9), pay('v3', -2)));
    expect(subject).toEqual({ noun: 'payment', nouns: 'payments', count: 3 });
    expect(heroStatusLine({ heroLate: subject, overdueDecisions: 4 }).text).toBe('Three payments slid past their due dates.');
  });
  test('one payment, one step', () => {
    expect(lateSubjectLine(heroLateSubject(hero(pay('v1', -1))))).toBe('One payment slid past its due date');
    expect(heroStatusLine({ heroLate: heroLateSubject({ taskId: 't1', dueInDays: -4 }), compressed: true }).text)
      .toBe('One step slid past its window, and the date is close.');
  });
  test('only the late children are counted', () => {
    expect(heroLateSubject(hero(pay('v1', -3), pay('v2', 5))).count).toBe(1);
  });
  test('no fact, no claim: an unknown kind, or nothing late, says nothing about lateness', () => {
    expect(heroLateSubject({ askKind: 'guests', dueInDays: -2 })).toBeNull();
    expect(heroLateSubject(hero(pay('v1', 4)))).toBeNull();
    expect(heroStatusLine({ heroLate: null, overdueDecisions: 4 })).toBeNull();
    expect(heroStatusLine({ heroLate: null, compressed: true }).text).toBe('The date is close.');
  });
  test('the late-step and solemn rules still hold', () => {
    const s = heroLateSubject(hero(pay('v1', -3)));
    expect(heroStatusLine({ heroLate: s, solemn: true })).toBeNull();
    expect(heroStatusLine({ heroLate: s, heroIsLateStep: true })).toEqual({ text: null });
  });
});

describe('the card names who, before how many', () => {
  const h = hero(pay('v1', -13), pay('v2', -9), pay('v3', -2), pay('v5', -1));
  test('largest owed first, with what each is still owed', () => {
    const r = heroOwedRows(h, { vendors }, { max: 3 });
    expect(r.rows.map((x) => [x.name, x.owed])).toEqual([
      ['Saffron & Sage Catering', 2625], ['The Loft', 1600], ['Spin City Entertainment', 1500],
    ]);
    expect(r.more).toBe(1);
  });
  test('few payments: all named, nothing "more"', () => {
    const r = heroOwedRows(hero(pay('v2', -9)), { vendors });
    expect(r.rows).toEqual([{ id: 'v2', name: 'Buttercream & Co.', owed: 300 }]);
    expect(r.more).toBe(0);
  });
  test('a vendor the plan cannot back, or one paid in full, is not listed', () => {
    expect(heroOwedRows(hero(pay('v4', -1), pay('ghost', -1)), { vendors })).toBeNull();
  });
  test('only a payments bundle gets the list', () => {
    expect(heroOwedRows({ kind: 'bundle', askKind: 'decisions', items: [pay('v1', -1)] }, { vendors })).toBeNull();
    expect(heroOwedRows(null, { vendors })).toBeNull();
  });
});

describe('the runway count line', () => {
  test('five slid: a friend, and the calmer order the checklist already shows', () => {
    expect(slidWords(5)).toBe('Five things slid.');
    expect(planRunwayLine({ late: 5, soon: 6, later: 0 })).toBe('Five things slid. Here’s a calmer order. 6 this week');
  });
  test('one slid: the facts, kindly, no order to offer', () => {
    expect(planRunwayLine({ late: 1, soon: 0, later: 2 })).toBe('One thing slid. 2 later');
    expect(planRunwayLine({ late: 1, soon: 0, later: 0 })).toBe('One thing slid.');
  });
  test('nothing slid: the plain counts, as before', () => {
    expect(planRunwayLine({ late: 0, soon: 1, later: 1 })).toBe('1 this week · 1 later');
    expect(planRunwayLine(null)).toBe('');
  });
});
