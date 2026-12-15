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
  foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodging: { ...HOTEL, rate: 149, code: 'GRAND27', groupBlock: true } };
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


describe('a hotel typed off the host\'s own confirmation: the block terms need the host\'s yes', () => {
  const HOTEL_GROUP = (groupBlock) => { const { groupBlock: _drop, ...rest } = BLOCK.lodging; return { ...BLOCK, lodging: { ...rest, from: 'typed off the confirmation', code: 'CONF-12345', rate: 727, ...(groupBlock === undefined ? {} : { groupBlock }) } }; };
  test.each([['unanswered', undefined], ['No', false]])('%s: no code, rate or book-by to a guest', (_n, v) => {
    const ev = HOTEL_GROUP(v);
    expect(guestsBookTheBlock(ev)).toBe(false);
    expect(inviteStayLine(ev)).not.toMatch(/CONF-12345|727|code|book by/i);
    expect(draftLodgingNote(ev).body).not.toMatch(/CONF-12345|\$727|book by|5055550123/i);
    expect(inviteStayLine(ev)).toMatch(/Inn of the Turquoise Bear/);
  });
  test('Yes: the guests are told the rate, code and cutoff', () => {
    const ev = HOTEL_GROUP(true);
    expect(guestsBookTheBlock(ev)).toBe(true);
    expect(inviteStayLine(ev)).toMatch(/\$727\/night group rate · code CONF-12345 · book by January 20/);
  });
  test('Yes does not turn a rented house or a couple into a block', () => {
    expect(guestsBookTheBlock({ ...HOUSE, lodging: { ...HOUSE.lodging, groupBlock: true } })).toBe(false);
    expect(guestsBookTheBlock({ ...COUPLE, lodging: { ...COUPLE.lodging, groupBlock: true } })).toBe(false);
  });
});
