// The start-time sentences: what she said, and plain English. All data is invented.
import { proposeStartTime } from './startTime';
import { occasionNoun } from './occasionWords';

describe('"You said night" only when night was her time', () => {
  const why = (createdFromText, type, timeOfDay) => proposeStartTime({ type, timeOfDay, createdFromText }, null).why;
  it.each(['game night Friday', 'movie night at our place', 'trivia night June 5'])('%s', (text) => {
    expect(why(text, 'Game Night', 'night')).not.toMatch(/you said/i);
  });
  it.each(['games Friday night', 'games at night', 'games late in the night'])('%s', (text) => {
    expect(why(text, 'Game Night', 'night')).toMatch(/You said night/);
  });
});

describe('the sentences name the occasion as English', () => {
  const types = ['The Cookout', 'Thanksgiving Hosting', 'PTA / Booster Fundraiser', 'Juneteenth Cookout'];
  const skies = [null, { sunset: '20:00' }, { sunset: '17:00' }];
  it.each(types)('%s', (type) => {
    for (const sky of skies) {
      for (const timeOfDay of ['', 'evening']) {
        const p = proposeStartTime({ type, timeOfDay, venue: 'backyard', venueKind: 'home', setting: 'outdoor' }, sky);
        const said = `${p.why} ${p.drivers.join(' ')}`;
        expect(said).not.toMatch(/\ban? the\b|hostings|fundraisers/i);
        expect(said).not.toMatch(/thanksgiving|juneteenth/);
      }
    }
  });
});

describe('night with a short day is her time', () => {
  it.each(['game night Fri night', 'party Sat. night', 'game night tonight', 'dinner on the night of June 5'])('%s', (createdFromText) => {
    expect(proposeStartTime({ type: 'Game Night', timeOfDay: 'night', createdFromText }, null).why).toMatch(/You said night/);
  });
});

describe('the sentences read as English', () => {
  const skies = ['19:00', '18:30', '16:50', '17:00', '20:30'];
  it.each(skies)('no "a 8", "a 11" at sunset %s', (sunset) => {
    for (const type of ['The Cookout', 'Friendsgiving']) {
      expect(proposeStartTime({ type, venueKind: 'home' }, { sunset }).why).not.toMatch(/\ba (?:8|11):/);
    }
  });
  it.each([['New Year\'s Eve Party', 'New Year\'s Eve party'], ['Sunday Dinner', 'Sunday dinner'], ['Ethiopian Coffee Ceremony', 'Ethiopian coffee ceremony']])('%s', (type, noun) => {
    expect(occasionNoun(type)).toBe(noun);
  });
});
it('"night of" alone is not her time', () => {
  expect(proposeStartTime({ type: 'Game Night', timeOfDay: 'night', createdFromText: 'girls night of fun' }, null).why).not.toMatch(/you said/i);
});
