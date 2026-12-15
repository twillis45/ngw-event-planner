// The two plans every plate spec seeds (everyPlateIsFilled.spec.mjs and plateSideBySide.spec.mjs read these, so the before and after shots show the same state).
import { dateIn } from './fixtures.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEPS = [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }];
export const BRUNCH = { id: 'e2e-fill-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: STEPS,
  budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }],
  indoorOutdoor: 'outdoor', rainPlan: 'Move into the hall', familyCode: 'FAM123',
  costSplit: { people: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cam' }], expenses: [{ id: 'x1', who: 'a', what: 'Groceries', amount: 60 }] },
  sendLedger: { 'You’re invited': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T14:00:00.000Z', about: { kind: 'guests' } } } };
export const TRIP = { id: 'e2e-fill-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: STEPS,
  lodgingOptions: [{ id: 'o1', label: 'Beach house', url: 'https://www.airbnb.com/rooms/1', sleeps: 2, totalPrice: 1400, fees: 0, status: 'chosen' }] };

