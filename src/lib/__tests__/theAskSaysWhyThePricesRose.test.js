// THE ASK SAYS WHY THE PRICES ROSE (live check .16, 12/1/2026). The budget
// question names getDatePremium's own reason in one line, only when a premium
// moves the figure. The browser render is hostv2/e2e/theAskSaysWhyThePricesRose.
import { datePremiumLine, getDatePremium } from '../estimatorFactors';

test('Christmas week: "Christmas week prices"', () => {
  expect(datePremiumLine('2026-12-23', 'Birthday Party')).toBe('Christmas week prices');
});

test('a quiet date has no line', () => {
  expect(datePremiumLine('2027-01-05', 'Birthday Party')).toBeNull();
});

test('a flag that moves no dollar is not a reason: a plain Saturday has no line', () => {
  const sat = '2027-03-13';
  expect(getDatePremium(sat, 'Birthday Party').components.some((c) => c.key === 'dow')).toBe(true);
  expect(datePremiumLine(sat, 'Birthday Party')).toBeNull();
});

test('two reasons read as one line, in the premium\'s own names', () => {
  expect(datePremiumLine('2027-07-03', 'Wedding')).toBe('July 4 weekend and peak wedding season prices');
});

test('the line names exactly the components that move the figure', () => {
  for (const [d, t] of [['2026-12-31', 'Birthday Party'], ['2027-02-14', 'Dinner Party'], ['2027-11-26', 'Thanksgiving Hosting']]) {
    const moved = getDatePremium(d, t).components.filter((c) => c.premium > 0).map((c) => c.label);
    const line = datePremiumLine(d, t);
    if (!moved.length) expect(line).toBeNull();
    else expect(line).toBe(`${moved.join(' and ')} prices`);
  }
});
