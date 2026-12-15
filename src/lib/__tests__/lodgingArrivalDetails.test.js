// L11 (owner Q3A follow-on, 12/14/2026): booking details TYPED ONLY: check-in, check-out, address, arrival notes. The
// address feeds the hero's "Where it happens" (venueFor) and the guest note. Blank in, blank out.
const { arrivalLines, stayAddressPatch } = require('../lodgingArrival');
const { draftLodgingNote } = require('../doItForMe');
const { venueFor } = require('../venueFor');

const EV = (lodging = {}, over = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, guestCountSource: 'host', venueCity: 'Nashville', venueState: 'TN', foodChoices: { dest_lodging: 'We are renting a house' },
  lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation', totalCost: 3200, ...lodging }, ...over });
const FULL = { checkInTime: '16:00', checkOutTime: '11:00', address: '412 Lakeshore Dr', arrivalNotes: 'Gate code 4411 at the side door' };

describe('arrival lines for the guest note', () => {
  test('every typed field appears, in plain words', () => {
    const t = arrivalLines(EV(FULL)).join(' ');
    expect(t).toMatch(/412 Lakeshore Dr/);
    expect(t).toMatch(/Check-in is at 4:00 PM/);
    expect(t).toMatch(/check-out by 11:00 AM/i);
    expect(t).toMatch(/Gate code 4411 at the side door/);
  });
  test('nothing typed -> no lines (red-proof twin)', () => { expect(arrivalLines(EV())).toEqual([]); });
  test('a time that cannot be read is dropped, never guessed', () => { expect(arrivalLines(EV({ checkInTime: 'afternoon' }))).toEqual([]); });
});

describe('the guest note carries them', () => {
  test('filled', () => {
    const b = draftLodgingNote(EV(FULL)).body;
    expect(b).toMatch(/412 Lakeshore Dr/); expect(b).toMatch(/4:00 PM/); expect(b).toMatch(/Gate code 4411/);
  });
  test('blank', () => { expect(draftLodgingNote(EV()).body).not.toMatch(/Check-in|Lakeshore|Gate code/); });
});

describe('the address feeds "Where it happens"', () => {
  const apply = (ev, p) => ({ ...ev, ...p, lodging: { ...(ev.lodging || {}), ...(p.lodging || {}) } });
  test('a street address typed on the stay becomes the place the hero shows', () => {
    const ev = EV();
    expect(venueFor(ev).address).toBeFalsy();
    const after = apply(ev, stayAddressPatch(ev, '412 Lakeshore Dr'));
    expect(venueFor(after).address).toMatch(/412 Lakeshore Dr/);
    expect(after.lodging.address).toBe('412 Lakeshore Dr');
  });
  test('an address the host already put on the event is never overwritten', () => {
    const ev = EV({}, { venueAddress: '9 Main St' });
    const p = stayAddressPatch(ev, '412 Lakeshore Dr');
    expect(p.venueAddress).toBeUndefined();
    expect(p.lodging.address).toBe('412 Lakeshore Dr');
  });
  test('clearing the address clears only what we wrote', () => {
    const ev = EV();
    const wrote = apply(ev, stayAddressPatch(ev, '412 Lakeshore Dr'));
    const cleared = apply(wrote, stayAddressPatch(wrote, ''));
    expect(cleared.lodging.address).toBe('');
    expect(venueFor(cleared).address).toBeFalsy();
  });
});
