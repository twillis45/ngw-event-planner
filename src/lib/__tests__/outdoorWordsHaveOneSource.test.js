// "Does this venue name or notes mean outdoor, for rain planning?" has ONE list:
// OUTDOOR_WORDS in venueFor.js. weather.js used to hold its own copy
// (OUTDOOR_KEYWORDS) beside the venueFor kind words, and the two disagreed.
// Behavior change: none. This pins what every word does today and fails if a
// second copy of the words comes back into weather.js.
import fs from 'fs';
import path from 'path';
import { isLikelyOutdoor } from '../weather';
import { OUTDOOR_WORDS } from '../venueFor';

const EXPECTED_TODAY = [
  'garden', 'park', 'outdoor', 'outside', 'patio', 'terrace', 'rooftop',
  'beach', 'lawn', 'field', 'vineyard', 'winery', 'barn', 'farm', 'tent',
  'pavilion', 'amphitheater', 'backyard', 'estate grounds', 'lake', 'riverside',
  // review w3-b6 round 4: the spaces the thunder reader already knew, now one list
  'gazebo', 'courtyard', 'yard', 'poolside', 'pool deck', 'roof deck',
];

describe('outdoor words have one source', () => {
  test('the table holds exactly the words shipped rain ranking reads today', () => {
    expect([...OUTDOOR_WORDS]).toEqual(EXPECTED_TODAY);
    expect(Object.isFrozen(OUTDOOR_WORDS)).toBe(true);
  });

  test.each(EXPECTED_TODAY)('a venue named with "%s" reads outdoor, in the name or the notes', (word) => {
    expect(isLikelyOutdoor(`The ${word} something`, '')).toBe(true);
    expect(isLikelyOutdoor('', `held at the ${word.toUpperCase()}`)).toBe(true);
  });

  test('a plain indoor name still reads not outdoor', () => {
    expect(isLikelyOutdoor('Grand Ballroom', 'seated dinner')).toBe(false);
  });

  test('weather.js holds no second list of these words', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'weather.js'), 'utf8');
    expect(src).not.toMatch(/OUTDOOR_KEYWORDS/);
    // no array literal that carries two or more of the table's words
    const arrays = src.match(/\[[^\]]*\]/g) || [];
    const hits = arrays.filter((a) => EXPECTED_TODAY.filter((w) => a.includes(`'${w}'`)).length >= 2);
    expect(hits).toEqual([]);
    expect(src).toMatch(/OUTDOOR_WORDS/);
  });
});
