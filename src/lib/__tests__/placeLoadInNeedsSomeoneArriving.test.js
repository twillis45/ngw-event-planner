import { derivePlaceIntelligence } from '../placeIntelligence';

// The hall is not told where to load in to itself. It asked "Vendor setup" of a plan whose only hire was the place,
// so the space step never finished and the Venue page never offered "Book the venue".
const plan = (vendors) => ({ type: 'Cookout', date: '2027-02-10', venue: 'Elm Court Hall', venueKind: 'venue', venueConfirmed: true,
  indoorOutdoor: 'indoor', parkingNotes: 'Street both sides', houseRules: 'Music down by 9', venueContact: 'Sam Example', vendors });
const hall = { id: 'v1', name: 'Elm Court Hall', category: 'Venue', status: 'Researching' };

it('the hall alone leaves nothing to set up', () => {
  expect(derivePlaceIntelligence(plan([hall])).missingItems).toEqual([]);
});
it('a caterer who comes to the hall still needs load-in notes', () => {
  expect(derivePlaceIntelligence(plan([hall, { id: 'v2', name: 'Maple Table', category: 'Catering' }])).missingItems).toEqual(['Vendor setup']);
});
