/** @jest-environment node */
// EACH GUEST GETS ONE LINE, WITH THE RIGHT REASON (Guests path audit
// 12/3/2026, F-07 / F-08). The send sheets named a guest with a mistyped email
// twice, in two ways that contradict ("the address doesn't look right" and "No
// email or phone yet"), and a guest with no email or phone had no reason at
// all on the one-guest list. One rule now says why a guest can't be sent to
// from here, for both sheets.
import { inviteContacts, inviteRecipients, reachReason } from '../inviteBatch';

const GUESTS = [
  { id: 'a', name: 'Avery Stone', email: 'avery@example.com' },
  { id: 't', name: 'Taylor Brooks', email: 'taylor@example' },        // mistyped, no phone
  { id: 'r', name: 'Riley Park' },                                    // nothing at all
  { id: 'c', name: 'Casey Moore', phone: '(555) 010-3333' },
  { id: 'm', name: 'Morgan Hale', email: 'morgan@exa mple.com', phone: '(555) 010-4444' }, // mistyped, has a phone
];

test('a mistyped address is kept as mistyped, not as missing', () => {
  const rows = Object.fromEntries(inviteContacts(GUESTS).map((g) => [g.id, g]));
  expect(rows.t.email).toBe('');
  expect(rows.t.emailBad).toBe(true);
  expect(rows.r.emailBad).toBe(false);
  expect(rows.a.emailBad).toBe(false);
});

test('one reason per guest who has no way to send from here', () => {
  const rows = Object.fromEntries(inviteContacts(GUESTS).map((g) => [g.id, g]));
  expect(reachReason(rows.t, { canEmail: true })).toBe('Check the address — fix it in Guests.');
  expect(reachReason(rows.r, { canEmail: true })).toBe('No email or phone yet — add how to reach them in Guests.');
  expect(reachReason(rows.a, { canEmail: false })).toBe('Sign in to email them from here.');
  // Someone with a way to send has no reason line.
  expect(reachReason(rows.a, { canEmail: true })).toBeNull();
  expect(reachReason(rows.c, { canEmail: true })).toBeNull();
  expect(reachReason(rows.m, { canEmail: true })).toBeNull();
});

test('every guest is in exactly one list of who it goes to', () => {
  const r = inviteRecipients(GUESTS, {});
  const ids = [...r.email, ...r.text, ...r.unreachable, ...r.noContact].map((g) => g.id).sort();
  expect(ids).toEqual(['a', 'c', 'm', 'r', 't']);
  expect(r.unreachable.map((g) => g.id)).toEqual(['t']);
  expect(r.noContact.map((g) => g.id)).toEqual(['r']);
});
