// Shared by the trip workflow crawl and the copy-leak walk (owner 12/15/2026). Not a spec. Made-up plans only.
// Every overnight/travel type in the registry (eventTaxonomy: travel: true) gets one believable seed, so the crawl walks the real screens.
import { dateIn } from './fixtures.mjs';

const base = (o) => ({ createdAt: new Date(Date.now() - 45 * 864e5).toISOString(), vendors: [], guests: [], timeline: [], budget: [], guestCountSource: 'host', ...o });
const person = (n, extra = {}) => ({ id: 'g' + n, name: ['Ana Ruiz', 'Ben Ode', 'Cam Lee', 'Dee Fox', 'Eli Park', 'Fay Kim', 'Gus Hale', 'Hana Wu'][n % 8], rsvp: n % 3 === 0 ? 'Pending' : 'Yes', ...extra });

export const TRIP_SEEDS = {
  'Couples Trip': base({ id: 'e2e-tw-couples', name: 'Anniversary in Charleston', type: 'Couples Trip', isDestination: true, venueCity: 'Charleston', venueState: 'SC',
    date: dateIn(70), endDate: dateIn(74), guestMode: 'count', guestEstimate: 2, totalBudget: 3000, hostName: 'Pat Example',
    lodging: { hotelName: 'The Harbor Inn', from: 'typed off the confirmation', code: 'HI-77', totalCost: 1480 },
    flights: { options: [{ id: 'f1', airline: 'Delta', total: 640, status: 'chosen' }] },
    vendors: [{ id: 'v1', name: 'Husk dinner', category: 'Restaurant', status: 'Booked' }, { id: 'v2', name: 'Harbor sunset sail', category: 'Activity', status: 'Inquired' }],
    budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 1480, actual: 0 }] }),
  'Group Trip': base({ id: 'e2e-tw-group', name: 'Nashville Weekend', type: 'Group Trip', isDestination: true, venue: 'Nashville, TN', venueCity: 'Nashville', venueState: 'TN',
    date: dateIn(60), endDate: dateIn(63), guestMode: 'list', guestEstimate: 8, totalBudget: 4800, hostName: 'Pat Example',
    guests: Array.from({ length: 8 }, (_, i) => person(i, { group: 'c' + Math.floor(i / 2), email: 'g' + i + '@example.com' })),
    lodging: { hotelName: 'The Gulch House', from: 'typed off the confirmation', code: 'GH-12', totalCost: 3200 },
    lodgingOptions: [{ id: 'o1', label: 'The Gulch House', url: 'https://www.airbnb.com/rooms/1', sleeps: 10, totalPrice: 3200, fees: 0, status: 'chosen' }],
    vendors: [{ id: 'v1', name: 'Pinewood Social bowling', category: 'Activity', status: 'Booked' }, { id: 'v2', name: 'Biscuit Love brunch', category: 'Restaurant', status: 'Inquired' }],
    costSplit: { people: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cam' }, { id: 'd', name: 'Dee' }], expenses: [{ id: 'x1', who: 'a', what: 'the house', amount: 1200 }] },
    budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 3200, actual: 0 }] }),
  'Wellness Retreat': base({ id: 'e2e-tw-wellness', name: 'Spring Reset Retreat', type: 'Wellness Retreat', isDestination: true, venueCity: 'Sedona', venueState: 'AZ',
    date: dateIn(80), endDate: dateIn(83), guestMode: 'list', guestEstimate: 6, guests: Array.from({ length: 6 }, (_, i) => person(i)) }),
  'Team Retreat': base({ id: 'e2e-tw-team', name: 'Leadership Offsite', type: 'Team Retreat', isDestination: true, venueCity: 'Asheville', venueState: 'NC',
    date: dateIn(80), endDate: dateIn(82), guestMode: 'list', guestEstimate: 10, guests: Array.from({ length: 10 }, (_, i) => person(i)) }),
  'Bachelorette Party': base({ id: 'e2e-tw-bach', name: 'Bach Weekend', type: 'Bachelorette Party', isDestination: true, venueCity: 'Scottsdale', venueState: 'AZ',
    date: dateIn(80), endDate: dateIn(82), guestMode: 'list', guestEstimate: 8, guests: Array.from({ length: 8 }, (_, i) => person(i)) }),
  'Elopement': base({ id: 'e2e-tw-elope', name: 'Our Elopement', type: 'Elopement', isDestination: true, venueCity: 'Sedona', venueState: 'AZ',
    date: dateIn(80), endDate: dateIn(81), guestMode: 'count', guestEstimate: 2 }),
};
export const TRIP_TYPES = Object.keys(TRIP_SEEDS);
