// "Courtyard" in a hotel's NAME is not a space outside (1/2/2027); a courtyard she will be in still is.
import { matchesOutdoorWord } from '../venueFor';

test.each(['Courtyard Marriott', 'Courtyard by Marriott Downtown', 'The Courtyard Hotel', 'Courtyard Inn & Suites'])('%s is a hotel', (v) => {
  expect(matchesOutdoorWord(v)).toBe(false);
});
test.each(['Drinks in the courtyard', 'The Courtyard', 'The courtyard at the Marriott', 'Courtyard Hotel rooftop patio'])('%s is outside', (v) => {
  expect(matchesOutdoorWord(v)).toBe(true);
});
