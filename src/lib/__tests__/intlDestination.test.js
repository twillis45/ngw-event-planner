// A trip abroad names its place (owner 12/11/2026: "Cancun, Mexico" asked for the host's own address).
import { readIntlDestination } from '../intlDestination';
import { parseSmartEventText } from '../smartParseEvent';
import { townFieldsToPersist } from '../townFieldsToPersist';

describe('readIntlDestination', () => {
  it('reads "<place>, <country>" in any case', () => {
    expect(readIntlDestination('couples trip to Cancun, Mexico for 2')).toEqual({ city: 'Cancun', country: 'Mexico' });
    expect(readIntlDestination('trip to cancun, mexico')).toEqual({ city: 'Cancun', country: 'Mexico' });
    expect(readIntlDestination('wedding in Tulum, Mexico for 40')).toEqual({ city: 'Tulum', country: 'Mexico' });
  });
  it('hears nothing without a country on the list, and never New Mexico', () => {
    expect(readIntlDestination('trip to Cancun for 2')).toBeNull();
    expect(readIntlDestination('dinner in Santa Fe, New Mexico')).toBeNull();
    expect(readIntlDestination('cookout at the park, Mexico')).toBeNull();
  });
});

describe('a trip abroad in the parser and at creation', () => {
  it('is a destination with a place and no state to ask for', () => {
    const p = parseSmartEventText('couples trip to Cancun, Mexico for 2, Jan 15 to Jan 20');
    expect(p.isDestination).toBe(true);
    expect(p.venueCity).toBe('Cancun');
    expect(p.venueCountry).toBe('Mexico');
    expect(p.venueState).toBeNull();
    expect(townFieldsToPersist('', p)).toEqual({ venueCity: 'Cancun', venueCountry: 'Mexico' });
  });
  it('leaves a US town as it was', () => {
    const p = parseSmartEventText('couples getaway to Napa for 2');
    expect(p.venueCity).toBe('Napa');
    expect(p.venueState).toBe('CA');
    expect(p.venueCountry).toBeNull();
  });
});
