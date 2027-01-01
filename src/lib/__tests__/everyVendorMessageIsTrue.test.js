// The words for talking to the people she hires (GAPS6 part 5, owner approved). Every kind and moment, on a full plan,
// an empty one and one at home: no bracket, nothing claimed that is not on the plan, no street address before a yes.
import { vendorMessage, vendorQuestionsFor, momentFor, MOMENTS } from '../vendorMessages';
import { VENDOR_KINDS } from '../vendorKinds';

const profile = { name: 'Robin' };
const full = { id: 'e', name: 'Dana’s 50th birthday', type: 'Birthday Party', date: '2027-06-12', startTime: '18:00', startTimeSource: 'host',
  guestMode: 'count', guestCount: 60, guestCountLocked: true, venue: 'Oak Hall', venueKind: 'venue', venueConfirmed: true, venueAddress: '1 Oak St', venueCity: 'Denver', venueState: 'CO' };
const home = { ...full, venue: 'Home', venueKind: 'home', venueAddress: '9 Elm St' };
const empty = { id: 'e' };
const who = { id: 'v', name: 'Fired Up BBQ', category: 'Caterer', cost: 1800, depositAmt: 500, depositPaid: true, arrivalTime: '15:00', lastContactedAt: '2026-12-01T00:00:00Z' };
const bare = { id: 'v', name: 'Fired Up BBQ', category: 'Caterer' };
const say = (moment, event = full, vendor = who, more = {}) => vendorMessage({ moment, event, vendor, profile, ...more });

// The tip question joined it (owner approved WORDING-batch1b, 1/1/2027).
test('the approved first message to a caterer, word for word', () => {
  expect(say('ask', full, bare)).toMatchObject({ subject: 'Saturday, June 12: are you free?', body: [
    'Hi Fired Up BBQ,', '',
    'I’m planning Dana’s 50th birthday on Saturday, June 12 for about 60 people at Oak Hall in Denver. I’m looking for a caterer.',
    'Are you free that day?', '', 'Could you tell me:',
    '• What would you serve, and what would it cost for our number?', '• What is included: servers, plates, setup, cleanup?',
    '• How do you handle food allergies?', '• What deposit do you ask for, and what if I have to cancel?', '• Is the tip included in your price, or extra?', '', 'Thank you,', 'Robin'].join('\n') });
});
test('a plan that knows nothing leaves the lines out', () => {
  expect(vendorMessage({ moment: 'ask', event: empty, vendor: bare }).body).toBe(['Hi Fired Up BBQ,', '',
    'I’m planning an event. I’m looking for a caterer.', 'Which days are you free?', '', 'Could you tell me:',
    '• What would you serve, and what would it cost?', '• What is included: servers, plates, setup, cleanup?',
    '• How do you handle food allergies?', '• What deposit do you ask for, and what if I have to cancel?', '• Is the tip included in your price, or extra?', '', 'Thank you!'].join('\n'));
});
test('every kind and moment: no bracket, blank value or claim', () => {
  const silent = ['rides', 'order', 'shop', 'paper'];
  for (const [key] of Object.entries(VENDOR_KINDS)) for (const moment of MOMENTS) for (const event of [full, home, empty]) for (const vendor of [who, bare]) {
    const m = vendorMessage({ kind: key, moment, event, vendor: { ...vendor, category: '' }, profile });
    if (silent.includes(key) && moment !== 'cancel') { expect([key, m]).toEqual([key, null]); continue; }   // a cancel is said to every kind (1/1/2027)
    if (!m) continue;
    const text = m.subject + '\n' + m.body;
    expect([key, moment, text.match(/\[|\]|undefined|NaN|null|\$0\b|about 0\b/)]).toEqual([key, moment, null]);
    expect([key, moment, text.match(/\bsent\b|confirmed|all set|\bbooked\b|\bCOI\b|load-in|run of show/i)]).toEqual([key, moment, null]);
    if (!vendor.depositPaid) expect([key, moment, /I paid/.test(text)]).toEqual([key, moment, false]);
  }
});
test('at a home the first message gives the town only', () => {
  const b = say('ask', home, bare).body;
  expect(b).toContain('at my home in Denver.');
  expect(b).not.toContain('Elm');
});
test('a moment with nothing true to say is not written', () => {
  expect(say('paid', full, bare)).toBeNull();
  expect(say('time', full, who)).toBeNull();
  expect(say('changed', full, who)).toBeNull();
  expect(say('balance', full, { ...who, balancePaid: true })).toBeNull();
});
test('money, changes and the late text', () => {
  // A balance note only once booked (REVIEW-vendor fix 7, 12/30/2026).
  expect(say('balance')).toBeNull();
  expect(say('balance', full, { ...who, status: 'Contracted' }).body).toContain('I have $1,300 left to pay you for Dana’s 50th birthday on Saturday, June 12. Is that right?');
  expect(say('changed', { ...full, guestCount: 75, startTime: '17:00' }, who, { was: { guests: 60, start: '18:00' } }).body)
    .toContain('• People: it was about 60, now about 75\n• Start: it was 6:00 PM, now 5:00 PM');
  expect(say('where').body).toBe('Hi Fired Up BBQ, it’s Robin. You were due at 3:00 PM. Are you on your way? What time will you get here? Please call me if anything is wrong.');
  expect(say('thanks').body).toContain('Thank you for the food at Dana’s 50th birthday.');
});
test('the time question is the kind row’s own', () => {
  expect(say('time', full, { ...bare, category: 'Florist' }).body).toContain(': what time will you deliver, and what do you need from us to get in?');
  expect(vendorQuestionsFor('florist', 'weekBefore').ask[0]).toBe(VENDOR_KINDS.florist.time.question);
});
test('the week before drops the time question once a time is saved', () => {
  expect(say('weekBefore').body).toContain('• You arrive: 3:00 PM\n• Starts: 6:00 PM\n• People: about 60\n• Where: Oak Hall, Denver');
  expect(say('weekBefore').body).not.toContain('What time will you arrive');
});
test('the moment opens from facts', () => {
  expect(momentFor(full, bare)).toBe('ask');
  // Only “Mark it sent” counts as sent, and a price never opens on yes (REVIEW-vendor fixes 5 and 6, 12/30/2026).
  expect(momentFor(full, { ...bare, lastContactedAt: '2026-12-01T00:00:00Z' })).toBe('ask');
  expect(momentFor(full, { ...bare, markedSentAt: '2026-12-01T00:00:00Z' })).toBe('noAnswer');
  expect(momentFor(full, { ...bare, cost: 900 })).toBe('askPrice');
  expect(momentFor(full, { ...bare, status: 'Contracted' })).toBe('time');
  expect(momentFor(full, { ...who, status: 'Contracted' })).toBe('weekBefore');
  expect(momentFor({ ...full, date: '2020-01-01' }, { ...who, status: 'Contracted' })).toBe('thanks');
});

// Review N3 (12/31/2026): a date has passed once the LAST day has, the same rule every message draft uses.
describe('day 2 of a trip has not passed', () => {
  const iso = (d) => { const x = new Date(Date.now() + d * 86400000); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const trip = { type: 'Group Trip', name: 'Trip', date: iso(-1), endDate: iso(2), startTime: '15:00' };
  const v = { name: 'Jo', category: 'Catering', status: 'Contracted' };
  test('it does not open on Thank you', () => {
    expect(momentFor(trip, v)).not.toBe('thanks');
    expect(momentFor({ ...trip, endDate: iso(-1) }, v)).toBe('thanks');
  });
});
