// A full list stays full (item 23 follow-up, 12/29/2026): removing one name sent the plan back to the typed-count band and the cost went up.
import { removeGuestEdit, guestFieldEdit, sameGuestEdit } from '../guestEdits';
import { bulkRemoveEdit } from '../guestBulk';
import { hostSpending } from '../hostSpending';
import { sizingGuests } from '../playbooks';
import { duplicateEvent } from '../duplicateEvent';

const full = (type) => ({ id: 'r1', type, date: '2027-06-13', guestMode: 'list', guestEstimate: 25, guestCountSource: 'host', totalBudget: 600, vendors: [], budget: [],
  guests: Array.from({ length: 25 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + i, rsvp: i < 9 ? 'Yes' : 'Pending' })) });

test.each(['Party', 'Brunch', 'Dinner Party'])('%s: a full list, one removed at a time, never sizes or costs more', (type) => {
  let ev = full(type);
  while (ev.guests.length > 0) {
    const next = { ...ev, ...removeGuestEdit(ev, ev.guests.length - 1).patch };
    expect(sizingGuests(next)).toBeLessThanOrEqual(sizingGuests(ev));
    expect(hostSpending(next, 1, {}).expected).toBeLessThanOrEqual(hostSpending(ev, 1, {}).expected);
    ev = next;
  }
  // The list is empty now: naming the next guest does not shrink the food either (item 23).
  const named = { ...ev, guests: [{ id: 'n1', name: 'Next', rsvp: 'Pending' }] };
  expect(sizingGuests(named)).toBe(sizingGuests(ev));
  expect(hostSpending(named, 1, {}).expected).toBe(hostSpending(ev, 1, {}).expected);
});

const cost = (e) => hostSpending(e, 1, {}).expected;

test('every other way a full list gets shorter records it too, and costs no more', () => {
  const ev = full('Party');
  const held = { ...ev, guests: ev.guests.map((g, i) => (i === 24 ? { ...g, name: 'Guest', maybeSameAs: 'g0' } : g)) };
  const plus = { ...ev, guests: ev.guests.slice(0, 24).map((g, i) => (i === 0 ? { ...g, plusOne: 'Sam' } : g)) };
  for (const [before, edit] of [
    [ev, bulkRemoveEdit(ev, ['g20', 'g21'])],
    [held, sameGuestEdit(held, 'g24', true)],
    [plus, guestFieldEdit(plus, 0, { plusOne: '' })],
  ]) {
    const next = { ...before, ...edit.patch };
    expect(next.listReachedCount).toBe(25);
    expect(cost(next)).toBeLessThanOrEqual(cost(before));
  }
});

test('a list that never reached the count records nothing, and a raised count is short again', () => {
  const short = { ...full('Party'), guestEstimate: 40 };
  expect('listReachedCount' in removeGuestEdit(short, 0).patch).toBe(false);
  const ev = full('Party');
  const next = { ...ev, ...removeGuestEdit(ev, 0).patch };
  expect(sizingGuests({ ...next, guestEstimate: 40 })).toBe(sizingGuests({ ...next, listReachedCount: undefined, guestEstimate: 40 }));
});

test('a copied plan does not carry the record: the new occurrence has not reached its count', () => {
  const ev = full('Party');
  const next = { ...ev, ...removeGuestEdit(ev, 0).patch };
  expect(next.listReachedCount).toBe(25);
  expect('listReachedCount' in duplicateEvent(next, { id: 'copy' })).toBe(false);
});
