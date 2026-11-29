// A REPLY THROUGH A GUEST'S OWN LINK FINDS HER ROW BY ITS ID (owner, 11/29/2026:
// "Per-guest link"; backend migration 036). The shared link matches a reply to
// the host's list by the name typed, so a typo made a second row. A reply that
// came through her own link carries her row's id (guestId): it lands on that row
// whatever was typed, keeps the name the host has for her, and is never a new
// row. A reply with an id the list no longer has falls back to the name, as
// before. Made-up names only.
import { mergeGuestReplies } from '../guestMerge';

const LIST = [{ id: 'g1', name: 'Rosa Lane', rsvp: '' }, { id: 'g2', name: 'Bo Reed', rsvp: '' }];

test('a typo through her link answers her row, and her name stays the host’s', () => {
  const { guests, added } = mergeGuestReplies(LIST, [{ name: 'Rosa Lnae', rsvp: 'Yes', guestId: 'g1' }]);
  expect(added).toBe(0);
  expect(guests).toHaveLength(2);
  expect(guests[0]).toMatchObject({ id: 'g1', name: 'Rosa Lane', rsvp: 'Yes' });
});

test('another guest’s name typed through her link still answers her row only', () => {
  const { guests } = mergeGuestReplies(LIST, [{ name: 'Bo Reed', rsvp: 'No', guestId: 'g1' }]);
  expect(guests.find((g) => g.id === 'g1').rsvp).toBe('No');
  expect(guests.find((g) => g.id === 'g2').rsvp).toBe('');
});

test('her link’s deleted reply clears her row, not a namesake', () => {
  const answered = [{ ...LIST[0], rsvp: 'Yes', meal: 'Fish' }, LIST[1]];
  const { guests, withdrawn } = mergeGuestReplies(answered, [{ name: 'Rosa Lnae', guestId: 'g1', withdrawn: true }]);
  expect(withdrawn).toBe(1);
  expect(guests[0]).toMatchObject({ id: 'g1', name: 'Rosa Lane', rsvp: '' });
});

test('an id the list no longer has falls back to the typed name, as the shared link does', () => {
  const { guests, added } = mergeGuestReplies(LIST, [{ name: 'Bo Reed', rsvp: 'Yes', guestId: 'g-gone' }]);
  expect(added).toBe(0);
  expect(guests.find((g) => g.id === 'g2').rsvp).toBe('Yes');
});
