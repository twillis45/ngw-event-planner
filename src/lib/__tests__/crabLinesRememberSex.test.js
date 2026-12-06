// Crab lines remember male or female (owner, 12/5/2026: "We regressed used to
// be able to mix and match male female sizes and quanties"). The male/female
// price buttons only ever copied a price; the line forgot which one was picked,
// so a large-male line and a large-female line read the same. A line now keeps
// an optional `sex` ('male' | 'female'), and a line without it reads as before.

import { buildCrabPlan, crabSex } from '../crabPlan';

const ev = (lines) => ({ id: 'e-crab', type: 'crab feast', guestCount: 20, crabPlan: { lines } });

test('a line keeps its sex through the plan', () => {
  const p = buildCrabPlan(ev([
    { id: 'a', size: 'large', unit: 'dozen', quantity: 2, pricePerUnit: 72, sex: 'male' },
    { id: 'b', size: 'large', unit: 'half_bushel', quantity: 1, pricePerUnit: 145, sex: 'female' },
  ]));
  expect(p.lines.map(crabSex)).toEqual(['male', 'female']);
  expect(p.totalEstimatedCrabs).toBe(24 + 36);
  expect(p.totalEstimatedCost).toBe(144 + 145);
});

test('the order summary names male and female', () => {
  const p = buildCrabPlan(ev([
    { id: 'a', size: 'large', unit: 'dozen', quantity: 2, sex: 'male' },
    { id: 'b', size: 'medium', unit: 'bushel', quantity: 1, sex: 'female' },
  ]));
  expect(p.mixedSummary).toBe('2 dozen large male + 1 bushel medium female');
});

test('a saved line with no sex loads and reads as it always did', () => {
  const p = buildCrabPlan(ev([{ id: 'a', size: 'large', unit: 'dozen', quantity: 2 }]));
  expect(p.mixedSummary).toBe('2 dozen large');
  expect(crabSex(p.lines[0])).toBeNull();
  expect(p.totalEstimatedCrabs).toBe(24);
});

test('anything but male or female is no sex', () => {
  expect(crabSex({ sex: 'either' })).toBeNull();
  expect(crabSex({ sex: null })).toBeNull();
  expect(crabSex(null)).toBeNull();
  expect(crabSex({ sex: 'female' })).toBe('female');
});
