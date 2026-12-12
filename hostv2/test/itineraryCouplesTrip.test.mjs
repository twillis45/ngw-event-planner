import { describe, it, expect } from 'vitest';
import { guestItinerary } from '../../src/lib/itinerary.js';

const trip = (type) => guestItinerary({ type, date: '2027-01-15', endDate: '2027-01-20', isDestination: true }, () => null);

describe('a couple\'s trip is not a party', () => {
  it('arrives and heads home: no "main event", no "everyone"', () => {
    const titles = trip('Couples Trip').rows.map((r) => r.title);
    expect(titles).toEqual(['You arrive', 'Heading home']);
  });
  it('a group trip keeps the structural arc', () => {
    expect(trip('Group Trip').rows.map((r) => r.title)).toEqual(['Everyone arrives', 'The main event', 'Goodbyes and departures']);
  });
});
