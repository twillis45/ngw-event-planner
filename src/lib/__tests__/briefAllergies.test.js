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
  expect(briefDietLine(dc)).toBe('1 nut allergy · 1 celiac, gluten or wheat allergy · ask the host about 2 other allergies'
    + ' · ask the host about 2 food notes · shellfish allergy · celiac allergy');
  expect(briefDietLine({ 'Other allergy: ?allergy': 1, 'Other allergy: ?note': 1 })).toBe('ask the host about 1 other allergy · ask the host about 1 food note');
  expect(dietPhrase({ 'Other allergy: ?allergy': 1 })).toBe('ask me about 1 other allergy');
});
