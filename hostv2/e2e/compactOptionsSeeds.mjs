// The two couples the compact-options specs open (the empty Cancun trip, and one with picks saved). Not a spec.
import { dateIn } from './fixtures.mjs';

const base = { type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
  venueCity: 'Cancún', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
export const SEEDS = {
  cancun: { ...base, id: 'c-cancun', name: 'Cancun Couples Trip' },
  filled: { ...base, id: 'c-filled', name: 'Anniversary in Lisbon', venueCity: 'Lisbon', venueCountry: 'PT',
    travelers: [{ name: 'Sam Lee', birthday: '1988-04-02', passportExpiry: '2030-01-15', allergies: ['Nut allergy', 'Shellfish'], diets: ['Vegan'], access: '', emergency: 'Alex Lee, 410-555-0100' },
      { name: 'Alex Lee', birthday: '1990-09-12', passportExpiry: '2031-06-01', allergies: [], diets: [], access: '', emergency: '' }] },
};
