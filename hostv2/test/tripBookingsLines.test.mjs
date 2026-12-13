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
