// REVIEW-vendor (12/30/2026), fixes 1, 2, 4, 5, 6, 7: rides home is never an arrival, nothing untrue about insurance at
// home, and no draft says something she has not decided or done.
import { computeDayAlerts } from '../dayAlerts';
import { vendorsToday } from '../dayOfEdits';
import { dayReminders } from '../planCalendar';
import { getVendorCOIState, coiNextAction } from '../vendorIntelligence';
import { momentFor, vendorMessage, vendorDraft } from '../vendorMessages';
import { isReconfirmable } from '../workstreams';

const todayIso = new Date().toLocaleDateString('en-CA');
const ride = { id: 'r', category: 'Rideshare / car service staging', name: 'Rides home', status: 'Confirmed' };
const day = (v) => ({ id: 'e', date: todayIso, vendors: [v] });
beforeAll(() => { jest.useFakeTimers(); jest.setSystemTime(new Date(todayIso + 'T12:00:00')); });
afterAll(() => jest.useRealTimers());

// `rideFrom` is where the time lives; an older record kept it as an arrival time.
for (const [how, v] of [['new', { ...ride, rideFrom: '01:00' }], ['older', { ...ride, arrivalTime: '01:00' }]]) {
  test(`fix 1, 2 (${how} record): rides raise no arrival alert, reminder, arrival row or reconfirm`, () => {
    expect(computeDayAlerts(day(v))).toEqual([]);
    expect(vendorsToday(day(v), {})).toEqual([]);
    expect(JSON.stringify(dayReminders(day(v)))).not.toMatch(/ due\b/);
    expect(isReconfirmable(v)).toBe(false);
  });
}
test('the late alert says what is known', () => {
  const [a] = computeDayAlerts(day({ id: 'd', name: 'DJ Marlo', status: 'Contracted', arrivalTime: '09:00' }));
  expect([a.headline, a.move]).toEqual(['DJ Marlo isn’t here yet', 'Due at 9:00 AM.']);
});

const home = { id: 'h', date: '2027-12-31', venue: 'Home', venueKind: 'home' };
for (const category of ['Bartender', 'Tent rental', 'Bounce house']) {
  test(`fix 4: at home a ${category} is a question, never a step`, () => {
    const v = { id: 'v', name: 'Sam', category, status: 'Contracted' };
    const coi = getVendorCOIState(v, home);
    expect(coi).toMatchObject({ required: false, check: true, need: 'home_ask', label: 'Ask Sam if they carry insurance', hostCopy: 'It’s your home, so this is your call.' });
    expect(coiNextAction(v, home, 'Sam')).toBeNull();
    expect(JSON.stringify(coi)).not.toMatch(/certificate|load-in|COI|venue/);
  });
}
test('fix 4: the venue’s own words still win', () => {
  expect(getVendorCOIState({ id: 'v', name: 'Sam', category: 'Bartender' }, { ...home, venueNotes: 'Insurance is required' }).required).toBe(true);
});

const ev = { id: 'e', date: '2027-06-12' };
const dj = { id: 'd', name: 'DJ Marlo', category: 'DJ' };
test('fix 5: a price alone opens on a question, never on yes', () => {
  expect(momentFor(ev, { ...dj, cost: 900 })).toBe('askPrice');
});
test('fix 6: “I wrote to you” only after she marked it sent', () => {
  const tapped = { ...dj, lastContactedAt: '2026-12-01T00:00:00Z' };
  expect(momentFor(ev, tapped)).toBe('ask');
  expect(momentFor(ev, { ...tapped, markedSentAt: '2026-12-01T00:00:00Z' })).toBe('noAnswer');
  expect(vendorMessage({ moment: 'no', event: ev, vendor: tapped })).toBeNull();
});
test('fix 7: a balance note only once booked, and never for a shop, an order or a policy', () => {
  expect(vendorDraft(ev, { ...dj, cost: 900 }, null, 'balance')).toBeNull();
  expect(vendorDraft(ev, { ...dj, cost: 900, status: 'Contracted' }, null, 'balance').subject).toBe('The rest of what I owe');
  for (const category of ['Butcher shop', 'Event insurance']) {
    expect(vendorDraft(ev, { id: 'x', name: 'X', category, cost: 90, status: 'Contracted' }, null, 'balance')).toBeNull();
  }
});
