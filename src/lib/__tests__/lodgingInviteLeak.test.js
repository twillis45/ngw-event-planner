// L12a (round 2, N2): the GUEST INVITE for a trip said "WHERE At home / Nashville" and, under STAY, the host's own
// booking code and the whole-house nightly rate. Guests of a house the host rented book nothing.
const { venueFor } = require('../venueFor');
const { inviteStayLine } = require('../lodgingIntel');

const TRIP = (lodging = {}, over = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, cityHeard: 'Nashville, TN', venueKind: 'home', venueCity: 'Nashville', venueState: 'TN', foodChoices: { dest_lodging: 'We are renting a house' },
  lodging: { hotelName: 'Lakeside House', rate: 727, code: 'CONF-12345', from: 'typed off the confirmation', totalCost: 3200, deadline: '2027-01-20', ...lodging }, ...over });

describe('the invite never says "At home" for a trip', () => {
  test('a trip to Nashville reads the town', () => {
    const l = venueFor(TRIP()).displayLine;
    expect(l).not.toMatch(/at home/i);
    expect(l).toMatch(/Nashville/);
  });
  test('a plain home party still reads "At home in"', () => {
    expect(venueFor({ id: 'p', type: 'Birthday', venueKind: 'home', venueCity: 'Greenbelt', venueState: 'MD' }).displayLine).toMatch(/At home in Greenbelt/);
  });
});

describe('the invite stay line for a rented house', () => {
  test('names the place and the address; no code, no rate, no book-by', () => {
    const t = inviteStayLine(TRIP({ address: '412 Lakeshore Dr' }));
    expect(t).toMatch(/Lakeside House/);
    expect(t).toMatch(/412 Lakeshore Dr/);
    expect(t).not.toMatch(/CONF-12345|727|code|book by/i);
  });
  test('a hotel the host said is a group block still gives the rate, code and cutoff', () => {
    const t = inviteStayLine({ id: 'h', type: 'Reunion', isDestination: true, foodChoices: { dest_lodging: 'A room block I guarantee fills' },
      lodging: { hotelName: 'The Grand', rate: 149, code: 'GRAND27', from: 'typed off the confirmation', deadline: '2027-01-20', groupBlock: true } });
    expect(t).toMatch(/\$149\/night group rate/); expect(t).toMatch(/code GRAND27/); expect(t).toMatch(/book by January 20/);
  });
  test('nothing typed -> empty', () => { expect(inviteStayLine({ id: 'x', type: 'Reunion' })).toBe(''); });
});
