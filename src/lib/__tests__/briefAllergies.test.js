// EVERY ALLERGY REACHES THE CATERER (audit 12/19, G9 follow-up). The server twin reads the same rows
// (backend/tests/test_brief_allergies.py).
import rows from './fixtures/briefAllergies.fixture.json';
import { briefDietCounts, briefDietLine } from '../vendorBrief';
import { dietPhrase } from '../vendorDetailsMessage';

const extras = (ev) => Object.fromEntries(Object.entries(briefDietCounts(ev)).filter(([k]) => k.includes(': ')));

test.each(rows.map((r) => [r.id, r]))('%s', (_id, r) => {
  expect(extras(r.event)).toEqual(r.expect);
});

test('the lines say each one', () => {
  const dc = { 'Nut allergy': 1, 'Other allergy: celiac, gluten or wheat allergy': 1,
    'Other allergy: ?allergy': 2, 'Other allergy: ?note': 2, 'Host allergy: Shellfish': 1, 'Host allergy: Celiac': 1 };
  expect(briefDietLine(dc)).toBe('1 nut allergy · 1 celiac, gluten or wheat allergy · 2 other allergies, ask the host'
    + ' · 2 dietary notes, ask the host · shellfish allergy · celiac allergy');
  expect(dietPhrase({ 'Other allergy: ?allergy': 1 })).toBe('1 other allergy, ask me');
});
