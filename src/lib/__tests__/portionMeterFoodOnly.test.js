// The portion meter measures food and drink a guest, nothing else (1/2/2027). On the unpriced meal line it read
// "About 1.05 guests (20 planned, 1 extra) a guest"; on supplies and kits, "About 0.05 kit a guest".
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { portionMeter, noAimLine } from '../portionMeter';
import { CATERING_LINE_ID } from '../whoBrings';

const RESTAURANT = { venue: 'Juniper Table', venueKind: 'venue', venueType: 'restaurant', venueConfirmed: true };
const plans = ALL_PLAYBOOKS.flatMap((p) => [{}, RESTAURANT].map((extra) => {
  const d = new Date(); d.setDate(d.getDate() + 30);
  const date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  return playbookFoodPlan({ id: 'x', type: p.type || p.eventType, date, guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 5000, ...extra });
})).filter(Boolean);
const lines = plans.flatMap((f) => f.list.map((it) => ({ it, guests: f.guests })));
const metered = lines.filter(({ it, guests }) => portionMeter(it, guests, { planned: 20 }));
const said = (xs) => [...new Set(xs.map(({ it }) => it.id + ' "' + it.unit + '" (' + it.group + ')'))];

describe('the portion meter runs only on an amount of food or drink', () => {
  it('not on the meal line, whose amount is a head count', () => {
    const meals = lines.filter(({ it }) => it.id === CATERING_LINE_ID);
    expect(meals.length).toBeGreaterThan(0);
    expect(said(meals.filter((l) => metered.includes(l)))).toEqual([]);
  });
  it('not on any line counted in guests, kits, sets, a service or an urn', () => {
    expect(said(metered.filter(({ it }) => /^(guests?|kits?|sets?|service|urn)\b/i.test(it.unit)))).toEqual([]);
  });
  it('not on any Supplies line', () => {
    expect(said(metered.filter(({ it }) => it.group === 'Supplies'))).toEqual([]);
  });
  it('not on the cups for the toast, which are vessels', () => {
    const cups = lines.filter(({ it }) => it.id === 'p_champagne_cups');
    expect(cups.length).toBeGreaterThan(0);
    expect(said(cups.filter((l) => metered.includes(l)))).toEqual([]);
  });
  it('no "no per-guest aim" sentence on those lines either: it is the meter\'s other half', () => {
    const skipped = lines.filter(({ it }) => it.group === 'Supplies' || it.id === CATERING_LINE_ID);
    expect(skipped.map(({ it }) => noAimLine({ ...it, baseQty: null })).filter(Boolean)).toEqual([]);
  });
  it('still on food and drink: every other line that had one', () => {
    const groups = new Set(metered.map(({ it }) => it.group));
    expect([...groups].sort()).toEqual(['Dessert', 'Drinks', 'Food']);
    expect(metered.some(({ it }) => /^lbs?$/.test(it.unit))).toBe(true);
  });
});
