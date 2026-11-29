// A REPLY KEEPS ITS TIME (11/29/2026; the owner's call: "take your
// recommendations"). The calendar's Today is to say "3 replies since
// yesterday", and nothing stored when a reply came in. mergeGuestReplies now
// keeps each guest's latest reply time (`repliedAt`, the reply's own server
// time, never "now"). A stamp is bookkeeping, not news: replies re-arrive on
// every visit, and a row that differs only by its stamp is not counted as a
// new reply (the "N new replies" toast). Made-up names.
import { mergeGuestReplies } from '../guestMerge';

const sub = (name, rsvp, at, extra = {}) => ({ name, rsvp, at, idempotencyKey: name.toLowerCase().replace(/\W+/g, '-'), ...extra });

test('a reply carries its own time onto the guest, new or existing', () => {
  const r = mergeGuestReplies([{ id: 'g1', name: 'Ada Pine' }], [
    sub('Ada Pine', 'Yes', '2026-11-28T15:00:00Z'),
    sub('Bo Reed', 'No', '2026-11-29T01:30:00Z'),
  ]);
  const by = Object.fromEntries(r.guests.map((g) => [g.name, g.repliedAt]));
  expect(by).toEqual({ 'Ada Pine': '2026-11-28T15:00:00Z', 'Bo Reed': '2026-11-29T01:30:00Z' });
});

test('a changed answer moves the time to the latest reply', () => {
  const r = mergeGuestReplies([{ id: 'g1', name: 'Ada Pine' }], [
    sub('Ada Pine', 'Maybe', '2026-11-27T10:00:00Z'),
    sub('Ada Pine', 'Yes', '2026-11-28T15:00:00Z'),
  ]);
  expect(r.guests[0]).toMatchObject({ rsvp: 'Yes', repliedAt: '2026-11-28T15:00:00Z' });
});

test('an old reply gaining its stamp is not news', () => {
  const before = [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }];
  const r = mergeGuestReplies(before, [sub('Ada Pine', 'Yes', '2026-11-20T15:00:00Z')]);
  expect(r.guests[0].repliedAt).toBe('2026-11-20T15:00:00Z');   // the stamp is written…
  expect(r.merged).toBe(0);                                       // …but nothing is announced
});

test('a reply with no time stores none', () => {
  const r = mergeGuestReplies([], [sub('Cy Moss', 'Yes', undefined)]);
  expect('repliedAt' in r.guests[0]).toBe(false);
});
