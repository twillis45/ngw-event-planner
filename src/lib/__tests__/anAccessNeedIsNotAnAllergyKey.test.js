// Batch 2 item 27. "Wheelchair-accessible seating" under a key that only knew allergies read "Those are all of them".
// Where every unnoted reply is only an access need, the key says "Access needs" and opens them; the allergies stay open.
import { allergyKeyFor, allergyKeyPatch, allergiesNoted } from '../playbooks';
import { ACCESS_NEEDS_LABEL, NOBODY_ALLERGY_LABEL, ALL_ALLERGIES_LABEL } from '../dietRows';

const ev = (needs, over) => ({ id: 'a1', type: 'Birthday', date: '2027-06-12', guestCount: 10, guests: needs.map((n, i) => ({ id: 'g' + i, name: 'G' + i, rsvp: 'Yes', needs: n })), ...over });

test.each(['Wheelchair-accessible seating', 'Step-free entry', 'Needs an accessible seat', 'Step-free / wheelchair', 'uses a walker'])('"%s" alone: the key is Access needs', (needs) => {
  const key = allergyKeyFor(ev([needs]));
  if (needs === 'Step-free / wheelchair') return expect(key.label).toBe(NOBODY_ALLERGY_LABEL); // already understood: nothing to read
  expect(key).toMatchObject({ label: ACCESS_NEEDS_LABEL, needs: [{ name: 'G0', text: needs }] });
});

test.each([
  [['wheelchair, peanut']], [['wheelchair, kiwi']], [['Wheelchair-accessible seating', 'kiwi']],
  [['cane sugar makes me ill']], [['allergic to the wheelchair cushion']], [['kiwi']],
])('%j keeps the allergy key', (needs) => {
  expect(allergyKeyFor(ev(needs)).label).toBe(ALL_ALLERGIES_LABEL);
});

test('tapping it records the needs as seen and never notes the allergies; the allergy key follows', () => {
  const e = ev(['Wheelchair-accessible seating']);
  const { patch } = allergyKeyPatch(e);
  expect(patch).not.toHaveProperty('allergiesNoted');
  expect(patch).not.toHaveProperty('dietaryNoted');
  const after = { ...e, ...patch };
  expect(allergiesNoted(after)).toBe(false);
  expect(allergyKeyFor(after).label).toBe(NOBODY_ALLERGY_LABEL);
});
