import { venueFor } from '../venueFor';

describe('a venue field that repeats the town is the town, not a venue name', () => {
  test('the town alone names no venue', () => {
    const v = venueFor({ type: 'Group Trip', venue: 'Lisbon', venueCity: 'Lisbon', venueCountry: 'PT' });
    expect([v.name, v.city]).toEqual(['', 'Lisbon']);
  });
  test('a venue whose name only contains the town keeps it', () => {
    expect(venueFor({ venue: 'Lisbon Story Hotel', venueCity: 'Lisbon', venueCountry: 'PT' }).name).toBe('Lisbon Story Hotel');
  });
});
