// Simulator walk, batch 2 (12/29/2026): a reply that said "a plus-one" and left the name blank was not in the headcount.
// The invite sends the +1's meal ('—' when nobody is coming), so that is the record.
import { plusOneCount, plusOneLabel } from '../plusOneCount';
import { attendanceBand } from '../playbooks';
import { guestFieldEdit } from '../guestEdits';

const g = (over) => ({ id: 'g1', name: 'Ana', rsvp: 'Yes', plusOne: '', plusOneMeal: '—', ...over });

test('a +1 with no name is one person; no +1 is none', () => {
  expect(plusOneCount(g({ plusOneMeal: 'Standard' }))).toBe(1);
  expect(plusOneLabel(g({ plusOneMeal: 'Standard' }))).toBe('+1');
  for (const none of [g(), g({ plusOneMeal: '' }), g({ plusOneMeal: undefined })]) expect([plusOneCount(none), plusOneLabel(none)]).toEqual([0, '']);
});

test('the headcount holds them', () => {
  expect(attendanceBand({ type: 'Birthday', guests: [g({ plusOneMeal: 'Vegan' })] }).confirmed).toBe(2);
});

test('clearing a typed name takes the +1 away; a blank save keeps an unnamed one', () => {
  const after = (row, fields) => guestFieldEdit({ guests: [row] }, 0, fields, null).patch.guests[0];
  expect(plusOneCount(after(g({ plusOne: 'Bo', plusOneMeal: 'Vegan' }), { plusOne: '' }))).toBe(0);
  expect(plusOneCount(after(g({ plusOneMeal: 'Standard' }), { plusOne: '' }))).toBe(1);
});
