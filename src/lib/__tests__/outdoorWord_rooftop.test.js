// Ruling 12/17/2026 (proposed): "rooftop" reads outdoor for rain planning.
// A rooftop is open to the sky; the venue plan may still call it a bar.
import { isLikelyOutdoor } from '../weather';
import { placeKindOfName } from '../venueFor';
import { placeIsOutdoors, outdoorsGuess, mayBeOutdoors, derivePlaceIntelligence, PLACE_STATES } from '../placeIntelligence';

const NAME = 'The Old rooftop';
const event = (over = {}) => ({
  recordKind: 'host_event', venueKind: 'venue', venue: NAME, venueAddress: '1 Main St, Alexandria, VA',
  guestCount: 80, vendors: [], ...over,
});

describe('outdoor word "rooftop": outdoor for rain planning. If the owner REJECTS it: the word "rooftop" leaves the table, a venue named with it no longer reads outdoor, the day-before rain-backup ask does not fire for it, and the place checks stop marking its rain row', () => {
  test('a venue named with it reads outdoor', () => {
    expect(isLikelyOutdoor(NAME, '')).toBe(true);
    expect(isLikelyOutdoor('', `held at the rooftop`)).toBe(true);
  });

  test('the rain plan treats the place as outdoors and offers the guess with its reason', () => {
    expect(placeIsOutdoors(event())).toBe(true);
    expect(mayBeOutdoors(event())).toBe(true);
    expect(outdoorsGuess(event())).toEqual({ guess: 'outdoor', because: `from the name \u201c${NAME}\u201d` });
  });

  test('with no rain plan yet, the place intelligence rain row is a risk', () => {
    const rain = derivePlaceIntelligence(event()).sections.find((s) => s.key === 'rain');
    expect(rain.state).toBe(PLACE_STATES.RISK);
  });

  test("the host's own indoor answer still wins", () => {
    expect(placeIsOutdoors(event({ indoorOutdoor: 'indoor' }))).toBe(false);
  });

  test('what the venue-kind reader says about this word alone', () => {
    expect(placeKindOfName(NAME)).toBe(null);
  });
  test('a "Rooftop Bar" is a bar for the venue plan and still outdoor for rain', () => {
    expect(placeKindOfName('The Old Rooftop Bar')).toBe('bar');
    expect(isLikelyOutdoor('The Old Rooftop Bar', '')).toBe(true);
  });
});
