// "Too many clicks to mark the whole list" (owner 12/12/2026, After). Thanking every guest is ONE edit, not N: calling
// guestFieldEdit in a loop would each start from the same roster and the last write would win.
import { guestFieldEdit, guestsFieldEdit } from '../guestEdits';

const ev = () => ({ guests: [
  { name: 'Jordan Hale', rsvp: 'Yes' }, { name: 'Dee Park', rsvp: 'Yes' }, { name: 'Sam Ortiz', rsvp: 'No' }, { name: 'Ana Ruiz', rsvp: 'Yes' },
] });

test('one patch sets the fields on every named guest and leaves the rest alone', () => {
  const ed = guestsFieldEdit(ev(), [0, 1, 3], { thankYouSent: true }, 'Marked 3 thanked.');
  expect(ed.msg).toBe('Marked 3 thanked.');
  expect(ed.patch.guests.map((g) => !!g.thankYouSent)).toEqual([true, true, false, true]);
  expect(ed.patch.guests[2]).toEqual({ name: 'Sam Ortiz', rsvp: 'No' });
});

test('one guest through the bulk edit is the single-guest edit, byte for byte', () => {
  const one = guestFieldEdit(ev(), 1, { giftReceived: true }, 'm');
  const many = guestsFieldEdit(ev(), [1], { giftReceived: true }, 'm');
  expect(many).toEqual(one);
});

test('an index that is not on the roster is ignored, and no index changes nothing', () => {
  expect(guestsFieldEdit(ev(), [9, -1], { thankYouSent: true }, 'm').patch.guests.some((g) => g.thankYouSent)).toBe(false);
  expect(guestsFieldEdit(ev(), [], { thankYouSent: true }, 'm').patch.guests.some((g) => g.thankYouSent)).toBe(false);
});
