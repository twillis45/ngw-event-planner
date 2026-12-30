// Spirit Airlines ceased operations 5/2/2026
// (https://www.opb.org/article/2026/05/02/spirit-airlines-says-it-will-cease-operations/). One list feeds both
// pickers (hostv2/test/oneAirlineList); a saved "Spirit" value is still the host's own word and is shown as typed.
import { AIRLINE_CHOICES, OFFICIAL, companyContact } from '../companyContacts';

test('a closed airline is not offered and has no contact row', () => {
  expect(AIRLINE_CHOICES.filter((a) => /spirit/i.test(a))).toEqual([]);
  expect(OFFICIAL.filter((r) => /spirit/i.test(r.name))).toEqual([]);
});

test('every offered airline has a contact row', () => {
  for (const a of AIRLINE_CHOICES) expect(companyContact(a).website).toBeTruthy();
});

test('a saved Spirit value keeps its name', () => {
  expect(companyContact('Spirit')).toMatchObject({ name: 'Spirit', website: '' });
});
