// Audit batch 2 (handoff/2026-12-28/GAP-RANK.md): what her sentence says is what the plan starts from.
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { clausesNotUsed } from '../heardClauses';
import { draftInvite, draftThankYou } from '../doItForMe';
import { isTripEvent, placeKindOfName } from '../venueFor';
import { heardMustHaves } from '../lodgingIntel';
import { celebrationFieldsToPersist } from '../tripMeals';
import { guestFacingDays } from '../itinerary';

const NOW = new Date('2026-12-30T12:00:00Z');
const parse = (t) => parseSmartEventText(t, { now: NOW });
const make = (text, profile = null) => eventFromSentence({ text, parsed: parse(text), profile, id: 'e1', rsvpCode: 'r1', now: NOW });

test.each(['Board meeting', 'Team retreat', 'Conference', 'Sunday dinner'])('SC1: %s is read as its own kind', (k) => {
  expect(parse(`${k} June 12 2027`).type.toLowerCase()).toBe(k.toLowerCase());
});
test('SC1: a side dinner does not take over the kind', () => {
  expect(parse('Wedding June 12 2027, rehearsal dinner June 11').type).toBe('Wedding');
});

test.each([['First communion', 'First Communion'], ['Baptism', 'Baptism'], ['Bat mitzvah', 'Bat Mitzvah'], ['Eid', 'Eid'],
  ['Iftar', 'Iftar'], ['Passover seder', 'Passover Seder'], ['Easter egg hunt', 'Easter Egg Hunt']])('2.2/2.14: %s is not planned as another party, and keeps its name', (said, word) => {
  const e = make(`${said} June 12 2027, 30 people`);
  expect(e.type || '').toBe('');
  expect(e.name).toContain(word);
  expect(draftInvite(e, null).body).not.toMatch(/\bEvent\b/);
});
test('2.14: an unnamed plan is never "Event" to a guest', () => {
  const out = draftInvite({ name: 'Event', type: '', date: '2027-06-12' }, null);
  expect(`${out.subject} ${out.body}`).not.toMatch(/\bEvent\b/);
});

test.each(['Party June 12 2027', 'Welcome home party for my son June 12 2027', '5 years sober party June 12 2027'])('2.3: "%s" is asked, not made a birthday', (t) => {
  expect(parse(t).type).toBeFalsy();
  expect(make(t).name).not.toMatch(/\bEvent\b/);
});
test('2.3: an age still says birthday', () => {
  expect(parse('Mia turns 5, party June 12 2027').type).toBe('Birthday');
});

test.each(['10th sobriety anniversary', 'Our church anniversary', 'Company anniversary'])('2.13: "%s" gets no couple’s plan', (t) => {
  expect(parse(`${t} June 12 2027`).type).not.toBe('Anniversary');
});
test('2.13: a couple’s anniversary still does', () => {
  expect(parse('Our 10th anniversary June 12 2027').type).toBe('Anniversary');
});

test.each([['grad party for Jake', 'Graduation']])('2.3: "%s" still names its kind', (t, k) => {
  expect(parse(`${t} June 12 2027`).type).toBe(k);
});

test('SC8: the dinner the night before does not move her start', () => {
  expect(parse('Dinner the night before at 6pm, wedding June 12 2027 at 3pm').startTime).toBe('3:00 PM');
});

test.each([['at a state park', /state park/i], ['at a park', /park/i], ['at a brewery', /brewery/i]])('W10: "%s" is kept', (said, re) => {
  expect(make(`Cookout ${said} June 12 2027`).venue).toMatch(re);
});
test('W10: a restaurant with "garden" in its name is a restaurant', () => {
  expect(placeKindOfName('Olive Garden')).toBe('restaurant');
});
test('W11: the reception’s hall is kept beside the church, and reaches the invite', () => {
  const e = make('Wedding June 12 2027, ceremony at St. Mark’s Church then reception at Ruby Hall');
  expect(e.venue).toMatch(/Mark/);
  expect(e.secondPlace).toEqual({ label: 'Reception', name: 'Ruby Hall' });
  expect(draftInvite(e, null).body).toContain('Reception: Ruby Hall');
});

test('W26: dry and counted diets fill their fields', () => {
  const e = make('Cookout June 12 2027, no alcohol, 2 vegans, 3 halal');
  expect(e.dietCounts).toEqual({ Vegan: 2, Halal: 3 });
});

test('4.7: a cousin who is the DJ is a helper, not a hire', () => {
  const v = make('Birthday June 12 2027, my cousin is the DJ').vendors.find((x) => x.category === 'DJ');
  expect(v).toMatchObject({ isInformal: true, name: 'Cousin' });
});

test('SC2: the name keeps her number', () => {
  expect(make('Sweet 16, June 12 2027').name).toBe('Sweet 16');
});
test('3.12: both names', () => {
  expect(make('Wedding for Ana and Luis June 12 2027').name).toContain('Ana and Luis');
});
test('4.16: her own party is not written about her as a guest of it', () => {
  const e = { name: 'Sam’s 40th Birthday', type: 'Birthday', honoree: 'Sam', hostName: 'Sam', date: '2027-06-12' };
  [draftInvite(e, null), draftThankYou(e, null)].forEach((d) => expect(`${d.subject} ${d.body.replace(/\n[^\n]*$/, '')}`).not.toMatch(/Sam/));
});

test('H4: a resort spa is not a hot tub', () => {
  expect(heardMustHaves('a hotel resort spa')).not.toContain('hottub');
  expect(heardMustHaves('a house with a hot tub')).toContain('hottub');
});
test('M2: a birthday away, staying over, is a trip; a wedding away is not', () => {
  const away = { isDestination: true, guestsStayOvernight: true };
  expect(isTripEvent({ ...away, type: 'Birthday' })).toBe(true);
  expect(isTripEvent({ ...away, type: 'Wedding' })).toBe(false);
});
test('M5: the trip dinner’s own hour is kept', () => {
  expect(celebrationFieldsToPersist('dinner Saturday at 7pm', { isDestination: true }).celebration.time).toBe('19:00');
});
test('3.s1: "at my house" answers the kind of place', () => {
  expect(make('Birthday at my house June 12 2027').venueConfirmed).toBe(true);
});
test('what is used is not listed as unused', () => {
  expect(clausesNotUsed('Cookout June 12 2027, no alcohol, 2 vegans')).not.toContain('2 vegans');
});

test('M5: the hour she gave reaches the guests’ plan', () => {
  const ev = { type: 'Birthday', date: '2027-06-14', endDate: '2027-06-17', isDestination: true, celebration: { night: '2027-06-15', time: '19:00' } };
  expect(guestFacingDays(ev).rows.find((r) => r.celebration).time).toBe('7:00 PM');
});
