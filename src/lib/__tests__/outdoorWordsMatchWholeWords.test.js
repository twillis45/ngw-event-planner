// OUTDOOR_WORDS used to be matched as a plain substring, so "Blake House" read
// as a lake, "Barnes Hotel" as a barn, "Springfield Inn" as a field and the
// notes "tentative guest list" as a tent. The words now match at a word START
// and may end only in a plural or a listed compound ending (see
// matchesOutdoorWord in venueFor.js). This table pins both sides, for the venue
// argument and for the notes argument.
import { isLikelyOutdoor } from '../weather';
import { OUTDOOR_WORDS, matchesOutdoorWord } from '../venueFor';

const MUST_READ_OUTDOOR = [
  'The Lake House', 'Lakeside Pavilion', 'Lakefront Inn', 'Lakes Region Hall', 'Smith Farm',
  'Smith Farms', 'Farmhouse Kitchen', 'Old Barn', 'The Barns at Hill', 'Barnyard Events',
  'Rooftop Bar', 'Rooftops Collective', 'Vineyard Estate', 'Vineyards of Napa',
  'Estate grounds', 'The Estate Grounds', 'Tent on the lawn', 'Tents and Linens',
  'Sunset Terrace', 'The Terraces', 'Oak Winery', 'Napa Wineries', 'Open Field',
  'Fields of Gold', 'Cedar Park', 'Rose Gardens', 'Beachfront Resort', 'Back Lawn',
  'The Patio', 'Riverside Hall', 'Outdoors', 'Parkland Hall',
  // every word of the table, in its plain form
  ...OUTDOOR_WORDS,
];

const MUST_NOT_READ_OUTDOOR = [
  'Blake House', 'Barnes Hotel', 'Springfield Inn', 'Fieldstone Hotel', 'Marriott Fieldstone',
  'Tentative Hall', 'Content Studio', 'Attention Hall', 'Parking Garage', 'Farmington Inn',
  'Lakewood Hotel', 'Wineryx Lounge', 'Parkinson Hall', 'Beachcomber Bar', 'Grand Ballroom',
];

describe('outdoor words match whole words (and listed endings), not any substring', () => {
  test.each(MUST_READ_OUTDOOR)('"%s" reads outdoor, as the venue and as the notes', (text) => {
    expect(isLikelyOutdoor(text, '')).toBe(true);
    expect(isLikelyOutdoor('', text)).toBe(true);
    expect(matchesOutdoorWord(text)).toBe(true);
  });

  test.each(MUST_NOT_READ_OUTDOOR)('"%s" does not read outdoor, as the venue or as the notes', (text) => {
    expect(isLikelyOutdoor(text, '')).toBe(false);
    expect(isLikelyOutdoor('', text)).toBe(false);
    expect(matchesOutdoorWord(text)).toBe(false);
  });

  test.each(['tentative guest list', 'content approved', 'attention to the aisle', 'Blake Hall', 'we are in Springfield'])(
    'notes "%s" do not read outdoor', (notes) => {
      expect(isLikelyOutdoor('Grand Ballroom', notes)).toBe(false);
    });

  test('case does not matter, and the venue and notes are read as separate texts', () => {
    expect(isLikelyOutdoor('LAKESIDE PAVILION', '')).toBe(true);
    expect(isLikelyOutdoor('Blake', 'house party')).toBe(false);
  });
});
