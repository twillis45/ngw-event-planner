// Two readers guessed from a name (navigation re-check, 12/25/2026, both blockers):
// "Delta Tent Rentals" got Delta Air Lines' number because the first word matched,
// and a trip whose venue field held the town alone read "Lisbon" as its stay.
import { companyContact, OFFICIAL } from '../companyContacts';
import { venueFor } from '../venueFor';

describe('the official table answers to the company’s own name, not its first word', () => {
  test.each(['Delta Tent Rentals', 'United Bakery', 'American Legion Post 12', 'Alaska Salmon Co', 'Spirit of the Lake Barn', 'Frontier Hall'])(
    '%s gets nobody else’s phone or site', (name) => {
      const c = companyContact(name);
      expect([c.phone, c.website]).toEqual(['', '']);
    });
  test('every key still answers, and so does an airline written with its flight words', () => {
    for (const r of OFFICIAL) for (const k of r.keys) expect(companyContact(k).website).toBe(r.website);
    for (const [typed, key] of [['Delta Airlines', 'delta'], ['Delta flight 204', 'delta'], ['JetBlue Airways', 'jetblue'], ['United Air Lines', 'united'], ['American Airlines AA 100', 'american']]) {
      expect(companyContact(typed).website).toBe(companyContact(key).website);
    }
  });
});

describe('a venue field that repeats the town is the town, not a venue name', () => {
  test('the town alone names no venue', () => {
    const v = venueFor({ type: 'Group Trip', venue: 'Lisbon', venueCity: 'Lisbon', venueCountry: 'PT' });
    expect([v.name, v.city]).toEqual(['', 'Lisbon']);
  });
  test('a venue whose name only contains the town keeps it', () => {
    expect(venueFor({ venue: 'Lisbon Story Hotel', venueCity: 'Lisbon', venueCountry: 'PT' }).name).toBe('Lisbon Story Hotel');
  });
});
