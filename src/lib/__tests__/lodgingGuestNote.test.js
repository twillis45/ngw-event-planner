// L3 (lodging audit 2026-12-14, G4): the guest note for a house the HOST rented said, to all 8 guests, "The rate
// is $727 a night - give them the code CONF-12345 when you book. Book by ... after that that rate goes away".
// $727 is the whole house per night, the code is the host's own, and the text doubled a word.
const { draftLodgingNote } = require('../doItForMe');
const { isHostBookedRental } = require('../lodgingIntel');

const RENTAL = (o = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, guestCountSource: 'host', venueCity: 'Nashville', venueState: 'TN',
  lodgingOptions: [{ id: 'o', label: 'Lakeside House', url: 'https://www.airbnb.com/rooms/1', sleeps: 10, totalPrice: 2180, fees: 0, status: 'chosen' }],
  lodging: { hotelName: 'Lakeside House', rate: 727, code: 'CONF-12345', from: 'typed off the confirmation', totalCost: 3200, deadline: '2027-01-20' }, ...o });
const BLOCK = () => ({ id: 'h', name: 'Reunion', type: 'Reunion', isDestination: true, date: '2027-03-06', guestCount: 20,
  foodChoices: { dest_lodging: 'A room block I guarantee fills' },
  lodging: { hotelName: 'The Grand Hotel', groupBlock: true, rate: 149, code: 'GRAND2027', from: 'typed off the confirmation', deadline: '2027-01-20' } });

describe('the note for a house the host rented', () => {
  const body = draftLodgingNote(RENTAL()).body;
  test('a rental pick is recognized', () => { expect(isHostBookedRental(RENTAL())).toBe(true); expect(isHostBookedRental(BLOCK())).toBe(false); });
  test('says where we are staying and what each person owes ($3,200 / 8)', () => {
    expect(body).toMatch(/We’re staying at Lakeside House/);
    expect(body).toMatch(/\$400/);
  });
  test('never tells guests to book, never exposes the host’s code, never the whole-house nightly rate', () => {
    expect(body).not.toMatch(/give them/i);
    expect(body).not.toMatch(/CONF-12345/);
    expect(body).not.toMatch(/\$727/);
    expect(body).not.toMatch(/that that/i);
  });
  test('no share typed -> no share sentence; no address -> none invented', () => {
    const b = draftLodgingNote(RENTAL({ lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation' } })).body;
    expect(b).not.toMatch(/\$|owe|share/i);
    expect(b).not.toMatch(/address/i);
  });
});

describe('a room block keeps its hotel-block note, minus the doubled word', () => {
  const body = draftLodgingNote(BLOCK()).body;
  test('still gives the rate and the code', () => { expect(body).toMatch(/\$149 a night/); expect(body).toMatch(/GRAND2027/); });
  test('"that that" is gone, for a negotiated rate and for a read one', () => {
    expect(body).not.toMatch(/\bthat that\b/i);
    const read = draftLodgingNote({ ...BLOCK(), lodging: { hotelName: 'Inn', groupBlock: true, rate: 100, code: 'X', from: 'the option you picked', deadline: '2027-01-20' } }).body;
    expect(read).not.toMatch(/\bthat that\b/i);
  });
});
