// SHELLQ review, 12/28/2026: places still losing or carrying data, and four faults no test caught.
import { transformVendorRows, validateVendorRows, applyVendorMerge } from '../csvParsers';
import { duplicateEvent } from '../duplicateEvent';
import { mergeGuestReplies, confirmSameGuest, askedIds } from '../guestMerge';
import { retitledRow, hostDayRows } from '../itinerary';

const marias = () => [{ id: 'g1', name: 'Maria Garcia', rsvp: '' }, { id: 'g2', name: 'Maria Lopez', rsvp: '' }];
const reply = (extra) => ({ name: 'Maria', rsvp: 'Yes', idempotencyKey: 'k1', at: '2027-01-02T10:00:00Z', ...extra });
const held = 'g-rsvp-k1';

describe('a vendor re-import with a blank Status keeps the stored one (F1)', () => {
  const rows = (status) => validateVendorRows(transformVendorRows([{ Name: 'Tent Co', Status: status }, { Name: 'New Co', Status: '' }]));
  const stored = [{ id: 'v1', name: 'Tent Co', status: 'Confirmed' }];
  test.each(['merge'])('%s', (mode) => {
    const out = applyVendorMerge(stored, rows(''), mode, 'b1');
    expect(out.map((v) => [v.name, v.status])).toEqual([['Tent Co', 'Confirmed'], ['New Co', 'Considering']]);
    expect(out.some((v) => '_noStatus' in v)).toBe(false);
  });
  test('a status the file does give still writes', () => {
    expect(applyVendorMerge(stored, rows('Booked'), 'merge', 'b1')[0].status).toBe(transformVendorRows([{ Name: 'x', Status: 'Booked' }])[0].status);
  });
});

test('a copied plan carries no reply state, so it asks "which Maria?" of nobody (F2)', () => {
  const guests = mergeGuestReplies(marias(), [reply({ email: 'm@example.com' })]).guests;
  guests[0] = { ...guests[0], repliedAt: '2027-01-02T10:00:00Z', repliedAs: { email: 'x@example.com' }, repliedAsKept: '{}', contactFromReply: ['email'], replyKeys: ['k0'] };
  const copy = duplicateEvent({ id: 'a', guests }, { id: 'b' });
  for (const g of copy.guests) {
    for (const k of ['maybeSameAs', 'replyKeys', 'repliedAt', 'repliedAs', 'repliedAsKept', 'contactFromReply']) expect(g).not.toHaveProperty(k);
  }
  expect(copy.guests.map((g) => askedIds(g))).toEqual([[], [], []]);
});

describe('picking which Maria keeps what she had done on the held row (F4)', () => {
  const edits = { table: '4', checkedIn: true, giftReceived: true, giftWhat: 'vase', thankYouSent: true, group: 'Work' };
  const pick = (targetExtra) => {
    const list = mergeGuestReplies(marias().map((g) => (g.id === 'g1' ? { ...g, ...targetExtra } : g)), [reply()]).guests
      .map((g) => (g.id === held ? { ...g, ...edits } : g));
    return confirmSameGuest(list, held, 'g1').find((g) => g.id === 'g1');
  };
  test('onto a guest with none of them', () => expect(pick({})).toMatchObject(edits));
  test('the guest’s own values stay', () => expect(pick({ table: '2', group: 'Family' })).toMatchObject({ table: '2', group: 'Family', giftWhat: 'vase' }));
});

describe('a picked reply brings everything it said (F6)', () => {
  const said = { kids: 2, note: 'Running late', lodgingPick: 'house', datePicks: ['2027-06-01'], plusOne: 'Sam', plusOneNeeds: 'Peanut' };
  const out = () => {
    const list = mergeGuestReplies(marias().map((g) => (g.id === 'g1' ? { ...g, plusOneNeeds: 'Vegan' } : g)), [reply(said)]).guests;
    return confirmSameGuest(list, held, 'g1').find((g) => g.id === 'g1');
  };
  test('kids, note, stay pick and date ticks', () => {
    expect(out()).toMatchObject({ kids: 2, partyNotes: 'Running late', lodgingPick: 'house', datePicks: ['2027-06-01'] });
  });
  test('the plus-one’s needs are added to, not replaced', () => expect(out().plusOneNeeds).toBe('Vegan, Peanut'));
  test('the reply’s key goes with it', () => expect(out().replyKeys).toEqual(['k1']));
  test('and with a reply that went straight to a guest', () => {
    expect(mergeGuestReplies(marias(), [reply({ name: 'Maria Lopez' })]).guests[1].replyKeys).toEqual(['k1']);
  });
});

test('clearing an old "what" line in the day editor clears it (F5)', () => {
  const ev = { itinerary: [{ day: 1, what: 'Swim' }] };
  const row = retitledRow(hostDayRows(ev)[0], '');
  expect(row.title || row.what || '').toBe('');
  expect(retitledRow({ day: 1, what: 'Swim' }, 'Swim at noon')).toEqual({ day: 1, title: 'Swim at noon' });
});
