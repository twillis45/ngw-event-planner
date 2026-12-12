import { describe, it, expect } from 'vitest';
import { withTripRow, tripPrepaid, TRIP_ROWS } from '../../src/lib/tripBudget.js';

describe('tripBudget — host-entered trip lines', () => {
  it('no number, no row', () => {
    expect(withTripRow({ budget: [] }, 'flights', '')).toBeNull();
    expect(withTripRow({ budget: [] }, 'flights', 'abc')).toBeNull();
    expect(withTripRow({ budget: [] }, 'flights', 0)).toBeNull();
  });
  it('adds one row in the shape every budget line has', () => {
    const p = withTripRow({}, 'flights', '$1,240.50');
    expect(p.budget).toEqual([{ id: TRIP_ROWS.flights.id, category: 'Flights', budgeted: 1240.5, actual: 0 }]);
  });
  it('updates its own row and leaves the others and their actuals alone', () => {
    const ev = { budget: [{ id: 'trip-flights', category: 'Flights', budgeted: 900, actual: 300 }, { id: 'x', category: 'Food', budgeted: 50, actual: 0 }] };
    const p = withTripRow(ev, 'flights', 1100);
    expect(p.budget[0]).toEqual({ id: 'trip-flights', category: 'Flights', budgeted: 1100, actual: 300 });
    expect(p.budget[1]).toBe(ev.budget[1]);
  });
  it('prepaid is the stay plus the flights, with the typed figure overlaid', () => {
    const ev = { budget: [{ id: 'trip-stay', budgeted: 4000 }, { id: 'trip-flights', budgeted: 800 }] };
    expect(tripPrepaid(ev)).toBe(4800);
    expect(tripPrepaid(ev, 'flights', '1000')).toBe(5000);
    expect(tripPrepaid({}, 'stay', '2500')).toBe(2500);
    expect(tripPrepaid({})).toBe(0);
  });
});
