// ─── A TRIP OUTSIDE THE US (owner 12/9/2026 10:22 PM: "Geolocating not working" on "Nizuc Resort snd spa"; 10:24 PM "Yes") ──
import { parseAbroadLocation, countryName } from '../abroadPlace';
import { readPlace } from '../readPlace';
import { townFieldsToPersist } from '../townFieldsToPersist';
import { eventGeoQuery } from '../eventGeoQuery';

describe('a town outside the US', () => {
  it('reads "City, Country" by name or ISO code, and never a US state', () => {
    expect(parseAbroadLocation('Cancún, Mexico')).toEqual({ city: 'Cancún', country: 'MX', countryName: 'Mexico' });
    expect(parseAbroadLocation('Cancun, MX')).toMatchObject({ country: 'MX' });
    expect(parseAbroadLocation('Denver, CO')).toBeNull();
    expect(parseAbroadLocation('Nizuc Resort snd spa')).toBeNull();
    expect(countryName('fr')).toBe('France');
  });
  it('a US town still wins; abroad is located with its country', () => {
    expect(readPlace('Springfield, IL')).toMatchObject({ located: true, venueState: 'IL' });
    expect(readPlace('Cancún, Mexico')).toMatchObject({ located: true, abroad: true, venueCity: 'Cancún', venueCountry: 'MX' });
    expect(readPlace('Nizuc Resort snd spa')).toMatchObject({ located: false });
  });
  it('creation saves the country, and the weather query carries it', () => {
    expect(townFieldsToPersist('Cancún, Mexico')).toEqual({ venueCity: 'Cancún', venueState: '', venueCountry: 'MX' });
    expect(eventGeoQuery({ venueCity: 'Cancún', venueCountry: 'MX' })).toBe('Cancún, MX');
  });
});
