// ─── BOOKINGS, ON A TRIP (?neu=1; owner 12/13/2026: "the bookings page says People you're hiring on a trip") ───
// A trip books flights, a place to stay, and tables and tours, not vendors for a party. So this page is those three, in that
// order, and the count is what is booked of what a trip needs: the flight (a fare chosen), the stay (a place named), and any
// reservation the host has added. The flights card is the one the Where-you're-going sheet draws, inline; it holds no fare
// until the host types or pastes one. Tables and tours are the existing vendor cards, one tap down, worded as bookings.
import PartPage, { PartRows } from '@app/guestsKit/PartPage.jsx';
import TripFlights from './TripFlights.jsx';
import { chosenFare } from '@app/lib/flightFares';
import { formatCurrency } from '@app/lib/currency';
import CompanyContacts from './CompanyContacts.jsx';
import TripArrangements from './TripArrangements.jsx';
import { lodgingIsHeld } from '@app/lib/lodgingIntel';
import { venueFor } from '@app/lib/venueFor';
import './neu-travelers.css';

const BOOKED = ['Confirmed', 'Booked', 'Paid', 'Deposit Paid'];

/** What a trip has booked, of what it needs (PURE, so it can be pinned). */
export function tripBookingLines(event) {
  const f = (event.flights && typeof event.flights === 'object') ? event.flights : {};
  const fare = chosenFare(f.options);
  const flight = fare ? { done: true, val: fare.airline + (fare.total != null ? ' · ' + formatCurrency(fare.total) : '') }
    : f.confirmation ? { done: true, val: 'Confirmed · ' + f.confirmation }
    : (Array.isArray(f.options) && f.options.length) ? { done: false, val: f.options.length + (f.options.length === 1 ? ' fare to compare' : ' fares to compare') }
    : { done: false, val: 'Not chosen yet' };
  const lodging = Array.isArray(event.lodging) ? event.lodging.filter(Boolean) : [];
  // The stay the stay screen saves is an OBJECT (event.lodging: hotelName, code...), not a list; it is booked once it is held.
  const saved = (event.lodging && !Array.isArray(event.lodging) && typeof event.lodging === 'object') ? String(event.lodging.hotelName || '').trim() : '';
  const stayName = String(saved || (lodging[0] && (lodging[0].name || lodging[0].title)) || venueFor(event).name || '').trim();
  const stay = { done: !!stayName && (!saved || lodgingIsHeld(event)), val: stayName || 'Where you’re staying' };
  const rest = (Array.isArray(event.vendors) ? event.vendors : []).filter((v) => v && !v.isInformal)
    .map((v) => ({ id: v.id, label: String(v.name || v.category || 'Booking').trim(), done: BOOKED.includes(v.status), val: v.status || 'Not booked yet' }));
  const lines = [{ k: 'flights', ...flight }, { k: 'stay', ...stay }, ...rest.map((r) => ({ k: 'v-' + r.id, ...r }))];
  return { flight, stay, rest, done: lines.filter((l) => l.done).length, of: lines.length };
}

export default function TripBookings({ event, a, common, save }) {
  const b = tripBookingLines(event);
  const patch = (p, msg) => save({ patch: p, msg });
  return (
    <PartPage {...common} part="vendors" sub={null} question={null} guide={null}
      hero={{ label: 'Booked so far', figure: b.done + ' of ' + b.of }}
      heading="Flights, the stay, tables and tours" path={{ steps: [], current: null, action: null }} hideEmptyPath actionOff
      after={<>
        <TripFlights event={event} patch={patch} />
        <h2 className="psh">The stay</h2>
        <PartRows data="stay" rows={[{ key: 'stay', label: b.stay.val, sub: b.stay.done ? 'Where you’re staying' : 'Add it under Where you’re going', tone: b.stay.done ? 'ok' : '', go: a.lodging || a.vendors }]} />
        <h2 className="psh">Tables and tours</h2>
        <PartRows data="bookings" rows={[
          ...b.rest.map((r) => ({ key: 'v-' + r.id, label: r.label, val: r.val, tone: r.done ? 'ok' : '', go: () => a.openVendor(r.id, null) })),
          { key: 'add', label: b.rest.length ? 'Add a table or a tour' : 'Add a dinner table or a tour', go: a.vendors },
        ]} />
        <TripArrangements event={event} patch={patch} />
        <CompanyContacts event={event} patch={patch} />
      </>}
      more={[[{ key: 'csv', label: 'Download the bookings as a spreadsheet', go: a.exportCsv }]]} />
  );
}
