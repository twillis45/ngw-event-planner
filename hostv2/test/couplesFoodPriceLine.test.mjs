// ─── B. THE FOOD PAGE'S PRICE LINE IS THE SAME READING AS "Food across the trip" (tripFood foodLeadReading): Included, or nothing until a meal is planned (owner ruling 12/16/2026) ───
// e2e twin: e2e/couplesFoodReading.spec.mjs reads the rendered page at 390 and 1440.
import { describe, it, expect } from 'vitest';
import { tripFoodReading, tripFoodMoney, foodLeadReading } from '@app/lib/tripFood';

const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, guests: [], timeline: [], vendors: [], budget: [], ...extra });
const couple = (extra) => trip('Couples Trip', extra);

describe('B. the price line reads tripFoodReading', () => {
  const read = (ev) => tripFoodReading(ev, tripFoodMoney(ev, { foodEstimate: null }));
  it('a stay that serves the meals says Included', () => {
    for (const id of ['allInclusive', 'cruise']) expect(foodLeadReading(read(couple({ stayType: id })), false)).toBe('included');
  });
  it('a rental and a hotel with nothing planned say nothing, not "Nothing is priced yet"', () => {
    for (const id of ['rental', 'hotel']) { const r = read(couple({ stayType: id })); expect(r.kind).toBe('notSet'); expect(foodLeadReading(r, false)).toBe('none'); }
  });
  it('a reading that is an amount but has no estimate to explain also says nothing', () => expect(foodLeadReading({ kind: 'amount' }, false)).toBe('none'));
  it('an estimate is explained when there is one', () => { expect(foodLeadReading({ kind: 'amount' }, true)).toBe('estimate'); expect(foodLeadReading({ kind: 'notSet' }, true)).toBe('estimate'); });
  it('no reading (not a trip): the page keeps its own line', () => expect(foodLeadReading(null, false)).toBe('legacy'));
});

