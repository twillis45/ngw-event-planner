// ─── PAID KEEPS ITS CENTS; AN ESTIMATE IS WHOLE DOLLARS (owner, 12/5/2026) ───
//
// The owner's ruling on cents in the money summary: money already paid or
// spent keeps its cents ($50.25 shows as $50.25, the 11/05 ruling that
// moneyKeepsCents pins), and estimates and ranges show whole dollars. The rule
// lives in ONE place, lib/currency formatMoney, keyed on whether the figure is
// an actual or an estimate; lib/moneyFigures says which kind each figure is,
// and every money surface prints through moneyText.
import { formatMoney } from '../currency';
import { moneyFigures, moneyText, moneyBar, moneyPartsLine } from '../moneyFigures';

describe('formatMoney: one formatter, keyed on the kind of figure', () => {
  test('an actual keeps its cents', () => {
    expect(formatMoney(50.25)).toBe('$50.25');
    expect(formatMoney(4799.51, { estimate: false })).toBe('$4,799.51');
  });
  test('an actual in whole dollars shows none', () => {
    expect(formatMoney(600)).toBe('$600');
  });
  test('an estimate is whole dollars', () => {
    expect(formatMoney(218.4, { estimate: true })).toBe('$218');
    expect(formatMoney(509.5, { estimate: true })).toBe('$510');
  });
  test('a range is two estimates, each whole dollars', () => {
    const range = (lo, hi) => `${formatMoney(lo, { estimate: true })}–${formatMoney(hi, { estimate: true })}`;
    expect(range(19.6, 80.4)).toBe('$20–$80');
  });
});

describe('moneyFigures says which kind each figure is', () => {
  // The live mid plan: $600 budget, $250 photographer with $100 paid, a $41.50
  // turkey receipt, the rest of the food estimated.
  const MID = { planned: 600, expected: 509.5, committed: 291.5, spent: 141.5 };

  test('paid and booked are actuals and keep their cents', () => {
    const mf = moneyFigures(MID);
    expect(moneyText(mf, 'spent')).toBe('$141.50');
    expect(moneyText(mf, 'booked')).toBe('$150');
    expect(moneyText(mf, 'planned')).toBe('$600');
  });

  test('a total with an estimate in it is an estimate, whole dollars, and left is measured on it', () => {
    const mf = moneyFigures(MID);
    expect(moneyText(mf, 'expected')).toBe('$510');
    expect(moneyText(mf, 'headroom')).toBe('$90');
    expect(mf.headroom).toBe(mf.planned - mf.expected);
  });

  test('with nothing estimated, expected is an actual and keeps its cents', () => {
    const mf = moneyFigures({ planned: 100.5, expected: 50.25, committed: 50.25, spent: 50.25 });
    expect(moneyText(mf, 'expected')).toBe('$50.25');
    expect(moneyText(mf, 'headroom')).toBe('$50.25');
  });

  test('the sheet sentence and the bar print each figure by its kind', () => {
    const mf = moneyFigures(MID);
    expect(moneyPartsLine(mf)).toMatch(/^\$510 expected: \$141\.50 paid, \$150 booked but not paid and \$\d+ still estimated\./);
    expect(moneyBar(mf).key).toMatch(/^\$141\.50 paid · \$150 booked but not paid · \$\d+ still estimated · \$90 left$/);
  });
});
