// REVIEW-vendor-kinds-2 (12/30/2026), fixes 1 to 7: rooms are not food orders, only a kind whose time is an arrival
// can be late, a hall is not asked for insurance, a mourning day keeps its words, a home bar owes no liability line
// and a saved time home is read.
import { vendorKind, arrivalTimeOf, savedTimeOf, timeWordOf, cardShows } from '../vendorKinds';
import { isOrderVendor } from '../orderVendor';
import { getVendorCOIState, coiNextAction, getVendorChallengeSummary } from '../vendorIntelligence';
import { deriveVendorExpectedPromises } from '../vendorAccountability/derive';
import { computeDayAlerts } from '../dayAlerts';
import { vendorsToday } from '../dayOfEdits';
import { dayReminders } from '../planCalendar';
import { eventWord, draftVendorReconfirm } from '../doItForMe';
import { vendorMessage, MOMENTS } from '../vendorMessages';

const hall = { id: 'e', date: '2027-06-12', venueKind: 'venue', venueName: 'Elks Hall', venue: 'Elks Hall', type: 'Party' };
const home = { id: 'h', date: '2027-06-12', venueKind: 'home', venue: 'Home', type: 'Party' };
const at = (category, more = {}) => ({ id: 'v1', name: 'Sam Co', category, status: 'Contracted', ...more });

describe('fix 1: one reader of the word an event is called', () => {
  test('a mourning day is a memorial gathering', () => {
    expect(eventWord({ type: 'Repast' }, 'event')).toBe('memorial gathering');
    expect(eventWord({}, 'event')).toBe('event');
  });
});

describe('fix 2: a room or a table is not a food order', () => {
  test.each([
    'Restaurant / steakhouse (private table or large reservation)', 'Restaurant (large-group dinner reservation)',
    'Venue / restaurant private room', 'Restaurant / private dining room', 'Restaurant reservation or private room',
    'Restaurant repast / luncheon room', 'Restaurant (private table / room)',
  ])('%s', (role) => {
    expect(isOrderVendor({ category: role })).toBe(false);
    expect(['restaurant', 'venue']).toContain(vendorKind(role).key);
  });
  test.each(['Caterer or prepared dinner (market or restaurant)', 'Pizza / takeout delivery'])('%s stays an order', (role) => {
    expect(vendorKind(role).key).toBe('order');
  });
  test('what she records wins', () => expect(isOrderVendor({ category: 'Restaurant (private table / room)', serviceMode: 'pickup' })).toBe(true));
});

const today = new Date().toLocaleDateString('en-CA');
describe('fix 3: only an arrival at the party can be late', () => {
  beforeAll(() => { jest.useFakeTimers(); jest.setSystemTime(new Date(today + 'T18:00:00')); });
  afterAll(() => jest.useRealTimers());
  test.each([
    ['Venue', {}, 'you can get in'], ['Cleaner', {}, 'cleaning starts'], ['Transportation (shuttle)', {}, 'pickup time'],
    ['Restaurant (private table / room)', {}, 'table time'], ['Pizza', { serviceMode: 'pickup' }, 'pickup or delivery'],
    ['Bakery', { serviceMode: 'pickup' }, 'pickup or delivery'],
  ])('%s is not late, and the card keeps its time', (category, more, word) => {
    const v = at(category, { arrivalTime: '14:00', ...more });
    expect(arrivalTimeOf(v)).toBe('');
    expect(computeDayAlerts({ ...hall, date: today, vendors: [v] })).toEqual([]);
    expect(vendorsToday({ ...hall, date: today, vendors: [v] }, {})).toEqual([]);
    expect(JSON.stringify(dayReminders({ ...hall, date: today, vendors: [v] }))).not.toMatch(/ due\b/);
    expect(savedTimeOf(v)).toBe('14:00');
    expect(timeWordOf(v)).toBe(word);
    expect(cardShows(v, 'time')).toBe(true);
  });
  test.each([['DJ', {}], ['Caterer', {}], ['Pizza / takeout delivery', {}], ['Tent rental', {}]])('%s is still due', (category, more) => {
    expect(arrivalTimeOf(at(category, { arrivalTime: '14:00', ...more }))).toBe('14:00');
  });
  test('a saved time on a kind with no time of its own still shows', () => expect(cardShows(at('Hotel', { arrivalTime: '14:00' }), 'time')).toBe(true));
});

describe('fix 4: a hall is not asked for insurance', () => {
  const v = at('Venue', { name: 'Elks Hall' });
  test('no step, no ask', () => {
    expect(getVendorCOIState(v, hall).required).toBe(false);
    expect(coiNextAction(v, hall, 'Elks Hall')).toBeNull();
    expect(cardShows(v, 'insurance')).toBe(false);
  });
});

describe('fix 5: a mourning day keeps its words in every message', () => {
  const day = { ...hall, type: 'Repast', name: 'Repast', startTime: '13:00' };
  test.each(MOMENTS)('%s', (moment) => {
    for (const profile of [{ name: 'Dana' }, null]) {
      for (const category of ['Caterer', 'Venue']) {
        const m = vendorMessage({ moment, event: day, vendor: at(category, { cost: 900, depositAmt: 100, depositPaid: true, markedSentAt: 'x' }), profile, was: { guests: 0, start: '12:00' } });
        if (!m) continue;
        expect(m.body).not.toMatch(/repast|party|!|I’m planning|Looking forward/i);
      }
    }
  });
  test('the first note says arranging, and thanks plainly', () => {
    const m = vendorMessage({ moment: 'ask', event: day, vendor: at('Caterer'), profile: null });
    expect(m.body).toContain('I’m arranging a memorial gathering on ');
    expect(m.body.trim().endsWith('Thank you.')).toBe(true);
  });
  test('the reconfirm note is as quiet', () => {
    for (const v of [at('Caterer'), at('Caterer', { arrivalTime: '12:00' })]) {
      const body = draftVendorReconfirm(day, v, null).body;
      expect(body).not.toMatch(/Looking forward|!|kick off/);
      expect(body).toContain('Thank you.');
    }
  });
});

describe('fix 6: a home bar owes no liability line', () => {
  const keys = (event) => deriveVendorExpectedPromises(at('Bartender'), event).map((p) => p.promiseKey);
  test('at home it is off the list; away, and where the venue asks, it stays', () => {
    expect(keys(home)).not.toContain('liquor_liability');
    expect(keys(home)).toContain('liquor_license');
    expect(keys(hall)).toContain('liquor_liability');
    expect(keys({ ...home, venueNotes: 'Insurance is required' })).toContain('liquor_liability');
  });
});

describe('fix 7: the time home is read where it is kept', () => {
  test.each([{ rideFrom: '01:00' }, { arrivalTime: '01:00' }])('%o', (more) => {
    expect(getVendorChallengeSummary(at('Rides home', more), hall).logistics.note).toBe('Time home set.');
  });
});
