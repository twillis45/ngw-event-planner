import { tripInsuranceRange, TRIP_INSURANCE_SHARE } from '../tripInsurance';
import { moneyDisclosure, moneySourcesFor, MONEY_PROVENANCE } from '../moneyProvenance';

describe('tripInsuranceRange — a sourced share of what the host entered, never a guess', () => {
  test('4% to 10% of the prepaid amount', () => {
    expect(tripInsuranceRange(5000)).toEqual({ low: 200, high: 500, provenanceKeys: ['budget.tripInsurancePct'] });
    expect(TRIP_INSURANCE_SHARE).toEqual({ low: 0.04, high: 0.10 });
  });
  test('nothing entered, nothing returned', () => {
    for (const v of [0, -5, null, undefined, '', 'x', NaN]) expect(tripInsuranceRange(v)).toBeNull();
  });
  test('stays marked est. and every cited source resolves', () => {
    const r = tripInsuranceRange(3000);
    expect(moneyDisclosure(r.provenanceKeys).mustMark).toBe(true);
    expect(moneySourcesFor(MONEY_PROVENANCE['budget.tripInsurancePct']).length).toBe(1);
  });
});
