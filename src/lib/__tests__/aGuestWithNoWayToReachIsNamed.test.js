/** @jest-environment node */
// A GUEST WITH NO WAY TO REACH IS NAMED (owner report, 12/2/2026, 11:22 PM EST:
// "Email · 1 guest / Todd" next to "Send to one guest instead (2)", and Ryan,
// with no email or phone, in no list at all). inviteRecipients sorted guests
// into email, text and a malformed address; a guest with neither fell out of
// every list, so the sheet could not say who was left out or why.
import { inviteRecipients } from '../inviteBatch';

test('a guest with no email and no phone is in its own list, by name', () => {
  const r = inviteRecipients([
    { id: 'g1', name: 'Todd', email: 'todd.guest@example.com' },
    { id: 'g2', name: 'Ryan' },
    { id: 'g3', name: 'Ana', phone: '(555) 010-0101' },
    { id: 'g4', name: 'Bo', rsvp: 'No' },
  ], {});
  expect(r.email.map((g) => g.name)).toEqual(['Todd']);
  expect(r.text.map((g) => g.name)).toEqual(['Ana']);
  expect(r.noContact).toEqual([{ id: 'g2', name: 'Ryan' }]);
  expect(r.unreachable).toEqual([]);
});

test('an already-invited guest with no contact is not listed as missing one', () => {
  const r = inviteRecipients([{ id: 'g2', name: 'Ryan', invitedAt: '2026-12-01T10:00:00.000Z' }], {});
  expect(r.noContact).toEqual([]);
  expect(r.alreadyInvited).toBe(1);
});
