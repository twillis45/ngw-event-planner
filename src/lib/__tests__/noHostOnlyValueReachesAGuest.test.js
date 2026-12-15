// Safety (independent score 12/15/2026, item 1): a COUPLE's guest invite printed the host's booking code and nightly rate.
// No host-only value (code, nightly rate, deposit, host phone) on any guest-facing line, for any trip type except a real room block.
const { inviteStayLine, guestsBookTheBlock } = require('../lodgingIntel');
const { draftLodgingNote, draftInvite } = require('../doItForMe');

const HOTEL = { hotelName: 'Inn of the Turquoise Bear', rate: 212, code: 'CONF-12345', from: 'typed off the confirmation', totalCost: 1480, deadline: '2027-01-20',
  depositEach: 250, contact: { name: 'Front desk', phone: '5055550123' } };
const COUPLE = { id: 'c', name: 'Anniversary', type: 'Couples Trip', isDestination: true, date: '2027-06-10', endDate: '2027-06-14', guestCount: 2, venueCity: 'Charleston', venueState: 'SC', lodging: HOTEL };
const HOUSE = { id: 'h', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09', guestCount: 8, venueCity: 'Nashville', venueState: 'TN',
  foodChoices: { dest_lodging: 'We are renting a house' }, lodging: { ...HOTEL, rate: 727, totalCost: 3200 } };
const BLOCK = { id: 'b', name: 'Reunion', type: 'Reunion', isDestination: true, date: '2027-08-03', endDate: '2027-08-07', guestCount: 12, venueCity: 'Asheville', venueState: 'NC',
  foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodging: { ...HOTEL, rate: 149, code: 'GRAND27' } };
const LEAKS = /CONF-12345|\$212|\$727|212\/night|727|5055550123|\(505\)|\$250|deposit|call front desk/i;

describe.each([['a couple', COUPLE], ['a rented house', HOUSE]])('%s: no host-only value on a guest surface', (_n, ev) => {
  test('the invite stay line', () => { expect(inviteStayLine(ev)).not.toMatch(LEAKS); expect(inviteStayLine(ev)).toMatch(/Inn of the Turquoise Bear/); });
  test('the where-to-stay note', () => { expect(draftLodgingNote(ev).body).not.toMatch(/CONF-12345|\$212|\$727|5055550123|a night|book by/i); });
  test('the invite text', () => {
    const held = { ...ev, lodging: { ...ev.lodging, from: 'typed off the confirmation' } };
    const t = (draftInvite(held, 'warm') || {}); const body = typeof t === 'string' ? t : (t.body || t.text || JSON.stringify(t));
    expect(body).not.toMatch(/CONF-12345|code /i);
  });
});

test('a real room block still tells guests the rate, code and cutoff', () => {
  expect(guestsBookTheBlock(BLOCK)).toBe(true);
  expect(inviteStayLine(BLOCK)).toMatch(/code GRAND27/);
  expect(draftLodgingNote(BLOCK).body).toMatch(/GRAND27/);
});

