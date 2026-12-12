import { describe, it, expect } from 'vitest';
import { flightSearchLink } from '../../src/lib/flightSearch.js';

describe('flightSearchLink', () => {
  it('carries the route and both dates, and says only that', () => {
    const r = flightSearchLink({ type: 'Couples Trip', date: '2027-01-15', endDate: '2027-01-20', venueCity: 'Cancún', flights: { from: 'IAD', airports: [{ code: 'cun' }] } });
    expect(r.href).toContain('Flights%20from%20IAD%20to%20CUN%20on%202027-01-15%20returning%202027-01-20');
    expect(r.roundTrip).toBe(true);
  });
  it('has no door without a place', () => {
    expect(flightSearchLink({ type: 'Couples Trip' })).toBeNull();
  });
});
