// L4 (lodging audit 2026-12-14, G2/D3): "8 of 8 haven't booked a room" and "the room block" for a house the HOST
// rented. Guests book nothing; the open question is who has a bed, which Draw lots / the room plan answers.
const { buildTravelPlan } = require('../travelPlan');
const { drawLots } = require('../roomPlan');
const { playbookChecklist } = require('../playbooks');
const { SURFACES } = require('../surfaceRegistry');

const NAMES = ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'];
const RENTAL = (o = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, guestCountSource: 'host', venueCity: 'Nashville', venueState: 'TN',
  guests: NAMES.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'yes' })),
  lodgingOptions: [{ id: 'o', label: 'Lakeside House', url: 'https://www.airbnb.com/rooms/1', sleeps: 10, totalPrice: 2180, status: 'chosen' }],
  lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation', code: 'C1', deadline: '2027-01-20' }, ...o });

describe('a rented house counts beds, not rooms guests book', () => {
  test('before any room plan: nothing is claimed (null, never "8 of 8")', () => {
    const l = buildTravelPlan(RENTAL()).lodging;
    expect(l.hostBooked).toBe(true);
    expect(l.notBookedCount).toBeNull();
  });
  test('a started room plan: 8 have no bed; after Draw lots: 0', () => {
    const e = RENTAL({ roomPlan: { rooms: [{ id: 'r1', name: 'Room 1', guestIds: [] }, { id: 'r2', name: 'Room 2', guestIds: [] }], habits: {} } });
    expect(buildTravelPlan(e).lodging.notBookedCount).toBe(8);
    const drawn = { ...e, roomPlan: drawLots(e, () => 0.5) };
    expect(buildTravelPlan(drawn).lodging.notBookedCount).toBe(0);
  });
  test('a room block keeps its roster count', () => {
    const e = RENTAL({ lodgingOptions: [], foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodging: { hotelName: 'Grand Hotel', code: 'G', from: 'typed off the confirmation', deadline: '2027-01-20' } });
    const l = buildTravelPlan(e).lodging;
    expect(l.hostBooked).toBe(false);
    expect(l.notBookedCount).toBe(8);
  });
});

describe('the hero and Next step stop speaking hotel-block to a rental', () => {
  const row = (e) => playbookChecklist(e, '2026-12-14').find((r) => r.id.includes('dest_t_lodging'));
  test('the room-block step becomes telling everyone where you stay', () => {
    expect(row(RENTAL()).task).not.toMatch(/room block|group hotel/i);
    expect(row(RENTAL()).task).toMatch(/where you’re staying/);
  });
  test('a block keeps the room-block step', () => {
    expect(row(RENTAL({ lodgingOptions: [], lodging: undefined, foodChoices: { dest_lodging: 'A room block I guarantee fills' } })).task).toMatch(/room block/);
  });
  test('the "haven’t booked a room" row is not raised for a rental; it still is for a block', () => {
    const s = SURFACES.find((x) => x.id === 'lodging' || /lodg/.test(x.id));
    expect(s).toBeTruthy();
    const e = RENTAL({ roomPlan: { rooms: [{ id: 'r1', name: 'Room 1', guestIds: [] }], habits: {} } });
    expect(s.raise(e).filter((r) => /haven’t booked/.test(r.title))).toEqual([]);
    const blk = RENTAL({ lodgingOptions: [], foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodging: { hotelName: 'Grand', from: 'typed off the confirmation', code: 'G', deadline: '2099-01-20' } });
    expect(s.raise(blk).some((r) => /8 of 8 haven’t booked a room/.test(r.title))).toBe(true);
  });
});

// L5: couples words for two people
const { isPairTrip, lodgingStage } = require('../lodgingIntel');
describe('a plan for two does not speak group-sales words', () => {
  const COUPLE = { id: 'c', type: 'Couples Trip', isDestination: true, guestCount: 2, date: '2027-06-10', endDate: '2027-06-14',
    lodging: { hotelName: 'The Harbor Inn', from: 'typed off the confirmation', code: 'HI-77' } };
  test('isPairTrip: couples type or a headcount of two; not a group', () => {
    expect(isPairTrip(COUPLE)).toBe(true);
    expect(isPairTrip({ type: 'Reunion', guestCount: 2 })).toBe(true);
    expect(isPairTrip({ type: 'Group Trip', guestCount: 8 })).toBe(false);
  });
  test('the booked stage says what is watched without "who still needs a room"; a group still says it', () => {
    expect(lodgingStage(COUPLE).why).toBe('What is watched from here: the refund window and the next payment.');
    expect(lodgingStage({ ...COUPLE, type: 'Group Trip', guestCount: 8 }).why).toMatch(/who still needs a room/);
  });
});
