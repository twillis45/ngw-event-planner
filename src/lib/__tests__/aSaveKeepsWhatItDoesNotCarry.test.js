// A WRITE KEEPS WHAT IT DOES NOT CARRY (launch item 6, owner 12/26/2026: saved
// details get wiped). A re-imported list, a new pick, a schedule edit made on one
// day and a copy of the plan each rewrite a record; none may lose, or bring
// along, what it was never given.
import { importPreview, importApplyEdit } from '../guestImport';
import { applyVendorMerge } from '../csvParsers';
import { duplicateEvent } from '../duplicateEvent';
import { STATUS_FACTS } from '../statusBasis';
import { editWithinRun, todaysRos } from '../dayOfEdits';
import { effectiveRos } from '../playbooks';
import { stayAfterPick } from '../lodgingIntel';
import { hostDayRows } from '../itinerary';

const ROW = {
  id: 'g1', name: 'Ada Pine', email: 'ada@example.com', group: 'Family', rsvp: 'Yes', meal: 'Chicken',
  table: 3, plusOne: 'Bo Pine', plusOneMeal: 'Fish', kids: 2, needs: 'no shellfish', phone: '4105550100',
  partyNotes: 'by the window', giftReceived: true, thankYouSent: true,
};
const reimport = (csv, guest = ROW) => {
  const event = { id: 'e1', guests: [guest] };
  const preview = importPreview(event, [csv], 'ngw', 'list.csv');
  return importApplyEdit(event, preview, []).patch.guests;
};

describe('a re-imported guest keeps what the file does not carry', () => {
  it('a name and email only file changes nothing else', () => {
    const [g, ...more] = reimport({ name: 'Ada Pine', email: 'ada@example.com' });
    expect(more).toEqual([]);
    expect(g).toMatchObject(ROW);
  });
  it('matched by name alone, the same', () => {
    expect(reimport({ name: 'Ada Pine' })[0]).toMatchObject(ROW);
  });
  it('a value the file does carry still wins', () => {
    const [g] = reimport({ name: 'Ada Pine', email: 'ada@example.com', rsvp_status: 'No', table_number: '7' });
    expect(g).toMatchObject({ rsvp: 'No', table: '7', kids: 2, giftReceived: true, thankYouSent: true });
  });
  it('a new guest still gets every default', () => {
    const added = reimport({ name: 'Cy Reed' })[1];
    expect(added).toMatchObject({ name: 'Cy Reed', table: null, kids: 0, meal: '—', giftReceived: false, thankYouSent: false });
  });
  it('a vendor file reads by the same rule', () => {
    const [v] = applyVendorMerge(
      [{ id: 'v1', name: 'Smoke Co', phone: '4105550111', cost: 900 }],
      [{ id: 'x', name: 'Smoke Co', phone: '', cost: 0, _valid: true }], 'merge', 'b1');
    expect(v).toMatchObject({ id: 'v1', phone: '4105550111', cost: 900 });
  });
});

describe('a copy of the plan carries no invite mark and no table', () => {
  const src = {
    id: 'e1', invitesSentAt: 't', invitesSentVia: 'link', invitesSentMessage: 'm', guestTold: { g1: { at: 't' } },
    sendLedger: { a: 1 }, tables: 4, tableNames: { 1: 'Head' },
    guests: [{ id: 'g1', name: 'Ada Pine', table: 3, invitedAt: 't', invitedVia: 'email', nudgedAt: 't', nudgedVia: 'text', contactAddedAt: 't' }],
  };
  const copy = duplicateEvent(src, { id: 'e2', now: 'n' });
  it('clears every invite-sent mark', () => {
    for (const k of ['invitesSentAt', 'invitesSentVia', 'invitesSentMessage', 'guestTold', 'sendLedger']) expect(copy).not.toHaveProperty(k);
    expect(copy.guests[0]).toEqual({ id: 'g1', name: 'Ada Pine' });
  });
  it('keeps the table layout, which is plan', () => {
    expect(copy).toMatchObject({ tables: 4, tableNames: { 1: 'Head' } });
  });

  // EVERY status the app can record is either reset by a copy or carried for a stated
  // reason. A new family fails here until it is put in one list or the other.
  const RESET = ['checklist', 'guestTold', 'vendorDeposit', 'vendorBalance', 'vendorCoi', 'invite', 'sendLedger', 'rosDone', 'allergiesNoted'];
  // Carried today. 'decision' is carried on purpose (duplicateEvent.js, settled picks);
  // the rest are reported to the owner as this-event-only marks still to be ruled on.
  const CARRIED = ['risk', 'shopGot', 'shopSkip', 'shopLocked', 'decision', 'helperConfirmed', 'vendorStatus', 'vendorDiy', 'lodging', 'ride', 'dietaryNoted'];
  it('accounts for every status family', () => {
    expect([...RESET, ...CARRIED].sort()).toEqual(Object.keys(STATUS_FACTS).sort());
  });
  it.each(RESET)('%s is reset', (family) => {
    const fields = STATUS_FACTS[family].fields;
    const top = STATUS_FACTS[family].top;
    const full = { id: 'e1' };
    if (top) full[top[0]] = [Object.fromEntries([['id', 'r1'], ...fields.map((f) => [f, true])])];
    else fields.forEach((f) => { full[f] = { r1: true }; });
    const out = duplicateEvent(full, { id: 'e2', now: 'n' });
    for (const f of fields) {
      if (top) expect(out[top[0]][0][f] || false).toBe(false);
      else expect(out).not.toHaveProperty(f);
    }
  });
});

describe('a new pick keeps what was typed about the same place', () => {
  const cur = { hotelName: 'La Fonda', rate: 289, url: 'https://example.com/a', contact: { name: 'Rae' } };
  const stay = { hotelName: 'La Fonda', rate: null, url: '', from: 'the option you picked' };
  it('same place: a price and link the pick does not have stay', () => {
    expect(stayAfterPick(cur, stay)).toMatchObject({ rate: 289, url: cur.url, contact: { name: 'Rae' }, from: stay.from });
  });
  it('another place: the old price is not passed off as the new one', () => {
    expect(stayAfterPick(cur, { ...stay, hotelName: 'St. Francis' })).toMatchObject({ rate: null, url: '' });
  });
});

describe('an edit on one day of a trip keeps the other days', () => {
  const trip = {
    id: 'e1', type: 'Reunion', date: '2027-06-10', endDate: '2027-06-12', rosEdited: true,
    ros: [
      { id: 'a', day: 1, time: '18:00', segment: 'Meet' },
      { id: 'b', day: 2, time: '12:00', segment: 'Cookout' },
      { id: 'c', day: 3, time: '10:00', segment: 'Brunch' },
    ],
  };
  const day2 = new Date('2027-06-11T09:00:00');
  it('writes the whole run with only the viewed rows changed', () => {
    const view = todaysRos(trip, day2);
    expect(view.map((r) => r.id)).toEqual(['b']);
    const next = editWithinRun(trip, view, (r) => ({ ...r, time: '13:00' }));
    expect(next.map((r) => [r.id, r.time])).toEqual([['a', '18:00'], ['b', '13:00'], ['c', '10:00']]);
    expect(next).toHaveLength(effectiveRos(trip).length);
  });
});

describe('the day-by-day editor shows every saved line', () => {
  it('a line with no words yet, its spaces and its keys all stay', () => {
    const event = { itinerary: [{ day: 2, slot: 'evening', title: 'Beach ', main: true }, { day: 1, slot: null, title: '' }] };
    expect(hostDayRows(event)).toEqual([event.itinerary[1], event.itinerary[0]]);
    expect(hostDayRows({})).toBeNull();
  });
});
