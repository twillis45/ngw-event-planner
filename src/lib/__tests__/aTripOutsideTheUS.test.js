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
    expect(eventGeoQuery({ venueCity: 'Cancún', venueCountry: 'MX' })).toBe('Cancún,,MX');
    expect(eventGeoQuery({ venue: 'Nizuc Resort and Spa, Cancún, Mexico' })).toBe('Cancún,,MX');
    expect(eventGeoQuery({ venueCity: 'Toronto', venueCountry: 'CA' })).toBe('Toronto,,CA');   // never California
  });
});

describe('one place reader, everywhere a place is read (owner 12/9/2026 10:36 PM: "make sure the geo reader is systematic")', () => {
  const { parseAnyLocation, splitTrailingPlace } = require('../cityText');
  const { townChipFields, bareTownFields } = require('../townFieldsToPersist');
  const { venueFor, venueGeoQuery, setVenue } = require('../venueFor');
  it('the reader: US first, then abroad, never a guess', () => {
    expect(parseAnyLocation('Annapolis, MD')).toEqual({ city: 'Annapolis', state: 'MD' });
    expect(parseAnyLocation('Cancún, Mexico')).toMatchObject({ city: 'Cancún', country: 'MX' });
    expect(parseAnyLocation('Nizuc Resort')).toBeNull();
  });
  it('the town chip, a bare town and the venue box all save the country, and a US town clears it', () => {
    expect(townChipFields('Cancún, Mexico')).toEqual({ venueCity: 'Cancún', venueState: '', venueZip: '', venueCountry: 'MX' });
    // A US town on the record wins over a country left from before.
    expect(venueFor({ venueCity: 'Annapolis', venueState: 'MD', venueCountry: 'MX' }).country).toBe('');
    expect(bareTownFields('Cancún, Mexico')).toEqual({ venueCity: 'Cancún', venueState: '', venueCountry: 'MX' });
    expect(setVenue({}, { name: 'Nizuc', locationText: 'Cancún, Mexico' })).toMatchObject({ venueCity: 'Cancún', venueCountry: 'MX' });
  });
  it('a venue line ending in a country gives the venue its town and country, and the geocoder its query', () => {
    expect(splitTrailingPlace('Nizuc Resort — Cancún, Mexico')).toMatchObject({ name: 'Nizuc Resort', city: 'Cancún', country: 'MX' });
    const vf = venueFor({ venue: 'Nizuc Resort and Spa, Cancún, Mexico' });
    expect(vf).toMatchObject({ city: 'Cancún', country: 'MX', countryName: 'Mexico' });
    expect(venueGeoQuery({ venue: 'Nizuc Resort and Spa, Cancún, Mexico' })).toBe('Cancún,,MX');
  });
});
