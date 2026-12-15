// ─── BOOKINGS ON A TRIP COUNTS FLIGHT, STAY AND RESERVATIONS (owner 12/13/2026) ───
import { test, expect } from 'vitest';
import { tripBookingLines } from '../src/TripBookings.jsx';

test('nothing chosen: 0 of 2 (flight and stay)', () => {
  const b = tripBookingLines({ type: 'Couples Trip' });
  expect([b.done, b.of]).toEqual([0, 2]);
  expect(b.flight.val).toBe('Not chosen yet');
});
test('a chosen fare is the flight, with its airline and total', () => {
  const b = tripBookingLines({ flights: { options: [{ airline: 'Delta', total: 640, status: 'chosen' }, { airline: 'United', total: 590 }] } });
  expect(b.flight).toMatchObject({ done: true });
  expect(b.flight.val).toMatch(/^Delta · \$640/);
});
test('fares to compare are not booked', () => {
  const b = tripBookingLines({ flights: { options: [{ airline: 'Delta', total: 640 }, { airline: 'United', total: 590 }] } });
  expect(b.flight).toEqual({ done: false, val: '2 fares to compare' });
});
test('a named place is the stay; reservations count when booked; helpers are not bookings', () => {
  const b = tripBookingLines({ venue: 'Nizuc Resort', vendors: [{ id: 'a', name: 'Dinner at Le Blanc', status: 'Confirmed' }, { id: 'b', name: 'Snorkel tour', status: 'Contracted' }, { id: 'c', name: 'Sam', isInformal: true }] });
  expect(b.stay).toEqual({ done: true, val: 'Nizuc Resort' });
  expect([b.done, b.of]).toEqual([2, 4]);
});

// L12b (round 2, N4): the stay saved on the stay screen is an OBJECT (event.lodging), and Bookings read it as a list,
// so it kept saying "Add it under Where you're going" after the stay was booked and saved.
test('a stay saved on the stay screen counts as booked, with its name and code', () => {
  const b = tripBookingLines({ type: 'Group Trip', lodging: { hotelName: 'Lakeside House', code: 'CONF-12345', from: 'typed off the confirmation' } });
  expect(b.stay).toEqual({ done: true, val: 'Lakeside House' });
  expect([b.done, b.of]).toEqual([1, 2]);
});
test('a picked-not-booked place is named but not counted as booked', () => {
  const b = tripBookingLines({ type: 'Group Trip', lodging: { hotelName: 'Lakeside House', from: 'the option you picked' } });
  expect(b.stay.done).toBe(false);
  expect(b.stay.val).toBe('Lakeside House');
});
