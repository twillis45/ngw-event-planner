// Batch 4 review, January 1, 2027 (NO-GO, nine fixes). Synthetic data only.
import { TextEncoder } from 'util';
import { landingStage } from '../landingStage';
import { vendorDraft, vendorMessage } from '../vendorMessages';
import { VENDOR_KINDS, vendorKind } from '../vendorKinds';
import { eventDatesPatch } from '../eventDates';
import { rainDateError, hasFood } from '../rainDate';
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';

if (typeof global.TextEncoder === 'undefined') global.TextEncoder = TextEncoder;

const OFF = { at: '2027-01-01T00:00:00Z', words: '' };
const day = (n) => { const d = new Date(2027, 5, 12 + n, 12); return d; };

describe('1: a called-off plan lands on the plan, on any day', () => {
  const ev = { date: '2027-06-12', calledOff: OFF };
  test.each([-1, 0, 3])('%i days from the date', (n) => {
    expect(landingStage({ event: ev, ownPlan: true, now: day(n) })).toBe('plan');
  });
});

describe('4: "Cancel them" is a cancel for every vendor kind', () => {
  const event = { name: 'Ana’s 40th', type: 'Birthday', date: '2027-06-12', calledOff: OFF };
  const booked = { id: 'v', name: 'Sam Co', status: 'Confirmed', cost: 300 };
  test.each(Object.keys(VENDOR_KINDS))('%s', (kind) => {
    expect(vendorMessage({ kind, moment: 'cancel', event, vendor: booked }).body).toContain('I need to cancel our booking');
  });
  test.each(['Groceries', 'Transportation', 'Invitations', 'Rentals from a store', 'Costco'])('the shell’s door, %s', (category) => {
    const v = { ...booked, name: category, category };
    expect([vendorKind(v).key, vendorDraft(event, v, {}, 'cancel').body]).toEqual([vendorKind(v).key, expect.stringContaining('I need to cancel our booking')]);
  });
});

describe('5: a rain date is after the last day, or it is gone', () => {
  const ev = { date: '2027-06-12', rainDate: '2027-06-13' };
  test('the party moves past it', () => { expect(eventDatesPatch(ev, { date: '2027-06-20' }).rainDate).toBe(''); });
  test('the party grows over it', () => { expect(eventDatesPatch(ev, { endDate: '2027-06-13' }).rainDate).toBe(''); });
  test('a rain date still after it stays', () => { expect(eventDatesPatch(ev, { date: '2027-06-01' })).not.toHaveProperty('rainDate'); });
  test('a day inside a long plan is refused', () => {
    const long = { date: '2027-06-12', endDate: '2027-06-14', type: 'Reunion' };
    expect(rainDateError(long, '2027-06-13')).toContain('Pick a day after Monday, June 14');
    expect(rainDateError(long, '2027-06-15')).toBe('');
  });
});

describe('6: food she cooked counts on a move', () => {
  const step = (task, done) => ({ id: task, task, done });
  test.each(['Cook the brisket', 'Marinate proteins; prep cold sides', 'Brine the chicken overnight', 'Bake the cobbler the night before', 'Make coleslaw & potato salad'])('%s, done', (t) => {
    expect(hasFood({ timeline: [step(t, true)] })).toBe(true);
  });
  test('not yet done, or not cooking', () => {
    expect(hasFood({ timeline: [step('Cook the brisket', false), step('Send the invite', true), step('Prep name tags and a sign-in sheet', true)] })).toBe(false);
  });
});

const say = (words) => {
  const text = `Birthday June 12 2027, 40 people, ${words}`;
  const m = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: new Date('2026-12-31T12:00:00') });
  const e = m.event || m;
  return [e.startTimeSource === 'derived' ? undefined : e.startTime, e.endTime];
};

describe('7: only the party’s own end is the party’s end', () => {
  test.each([
    'at 3pm, photo booth until 6', 'at 3pm, kids out by 6', 'at 3pm, caterer can stay until 6pm', 'at 3pm. DJ from 5 to 7pm',
    'at 3pm, DJ from 5 to 7pm', 'at 3pm with a magician until 5', 'at 3pm, open bar until 9', 'at 3pm and the band plays until 9',
    'at 3pm, the bounce house is ours from 3 to 5pm',
  ])('%s', (words) => { expect(say(words)).toEqual(['3:00 PM', undefined]); });
  test('someone else’s range alone is no start either', () => { expect(say('DJ from 5 to 7pm')).toEqual([undefined, undefined]); });
  test.each([
    ['party from 3 to 7pm', '3:00 PM', '19:00'],
    ['cookout Saturday 3-7pm', '3:00 PM', '19:00'],
    ['backyard bbq from 3 to 7pm', '3:00 PM', '19:00'],
    ['come over 3 to 7pm', '3:00 PM', '19:00'],
    ['at my house from 3 to 7pm', '3:00 PM', '19:00'],
    ['at 3pm, the party goes until 7', '3:00 PM', '19:00'],
    ['at 3pm, we’ll wrap up by 7', '3:00 PM', '19:00'],
    ['dinner party 6pm until 10pm', '6:00 PM', '22:00'],
    ['party at Rock Creek Park from 3 to 7pm', '3:00 PM', '19:00'],
    ['Juneteenth cookout at my mom’s house, 2pm to 8pm', '2:00 PM', '20:00'],
    ['we’re thinking 3 to 7pm', '3:00 PM', '19:00'],
    ['graduation open house 1-4pm', '1:00 PM', '16:00'],
    ['brunch in Bowie MD from 11am until 2pm', '11:00 AM', '14:00'],
  ])('%s', (words, start, end) => { expect(say(words)).toEqual([start, end]); });
});

// Round 2 (1/1/2027): a time she typed is never dropped or replaced.
describe('7b: a place, a guest phrase or a “with” phrase does not own her times', () => {
  const said = (text) => {
    const m = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: new Date('2026-12-31T12:00:00') });
    const e = m.event || m;
    return [e.startTimeSource === 'derived' ? 'made up' : e.startTime, e.endTime];
  };
  test.each([
    ['Birthday June 12 2027 for 20 kids 2 to 5pm', '2:00 PM', '17:00'],
    ['Birthday party June 12 2027 at the pool 1-4pm, 20 kids', '1:00 PM', '16:00'],
    ['Kids birthday June 12 2027 at the school gym 1-4pm', '1:00 PM', '16:00'],
    ['Retirement party at the office June 12 2027 12 to 2pm', '12:00 PM', '14:00'],
    ['Birthday at the bar 7 to 10pm June 12 2027', '7:00 PM', '22:00'],
    ['Cookout with music 3 to 7pm June 12 2027', '3:00 PM', '19:00'],
    ['Birthday June 12 2027 with a bounce house 2 to 5pm', '2:00 PM', '17:00'],
    ['Birthday June 12 2027 for 12 children 2 to 5pm', '2:00 PM', '17:00'],
    ['Pool party for kids 1-4pm June 12 2027', '1:00 PM', '16:00'],
    ['Bowling party for the kids 1-3pm June 12 2027', '1:00 PM', '15:00'],
    ['Graduation party for the school 1-3pm June 12 2027', '1:00 PM', '15:00'],
    ['Birthday June 12 2027 at the beach 2 to 5pm', '2:00 PM', '17:00'],
    ['Birthday June 12 2027 in our garage 2 to 5pm', '2:00 PM', '17:00'],
    ['Birthday June 12 2027 at a brewery 2 to 6pm', '2:00 PM', '18:00'],
    ['Birthday June 12 2027 with neighbors 3 to 7pm', '3:00 PM', '19:00'],
    ['Wedding June 12 2027, ceremony 4pm to 5pm, reception 6pm to 11pm', '4:00 PM', '23:00'],
    ['Birthday June 12 2027 7pm to midnight', '7:00 PM', '00:00'],
    ['Bar mitzvah June 12 2027, 6 to 11pm', '6:00 PM', '23:00'],
    ['Birthday June 12 2027 11am to noon', '11:00 AM', '12:00'],
  ])('%s', (text, start, end) => { expect(said(text)).toEqual([start, end]); });
  test.each([
    ['Birthday June 12 2027 at 3pm, face painting 4 to 5pm', '3:00 PM'],
    ['Birthday June 12 2027 at 3pm and we booked a DJ from 5 to 7pm', '3:00 PM'],
    ['Birthday June 12 2027 at 3pm, the venue is open 1 to 8pm', '3:00 PM'],
  ])('%s', (text, start) => { expect(said(text)).toEqual([start, undefined]); });
});
