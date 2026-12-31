// Audit batch 2 (handoff/2026-12-28/GAP-RANK.md): what her sentence says is what the plan starts from.
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { clausesNotUsed } from '../heardClauses';
import { draftInvite, draftThankYou, draftGuestBrief, draftDayBeforeDetails, draftGuestUpdate, draftRsvpChase, draftRecap } from '../doItForMe';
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

test('W26: counted diets fill their fields', () => {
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

// ── Review round 1 (REVIEW-audit-b2.md) ──
test.each(['Party June 12th 2027 for 30', 'Party on the 5th of June', 'The function is June 14th 2027', 'Party at 5th Avenue Hall June 12 2027'])('F1: a date is not an age: "%s"', (t) => {
  expect(parse(t).type).toBeFalsy();
});
test('F1: "1st communion" is a faith day, not a first birthday', () => {
  const e = make("My daughter's 1st communion June 12 2027");
  expect(e.type || '').toBe('');
  expect(e.name).not.toMatch(/birthday/i);
});
test.each(['Surprise 50th party for Dad June 12 2027', "Dad's 50th bash June 12 2027", 'Mia turns 5, party June 12 2027'])('F1: an age still counts: "%s"', (t) => {
  expect(parse(t).type).toBe('Birthday');
});

const dj = (t) => make(`Birthday June 12 2027, ${t}`).vendors.find((x) => x.category === 'DJ' || x.category === 'Catering') || {};
test.each(['my sister will hire the DJ', 'my cousin is not the DJ', 'my sister is looking for a DJ'])('F2: "%s" names no helper', (t) => {
  expect(dj(t).isInformal).toBeFalsy();
});
test.each([['Uncle Ray is catering', 'Ray'], ['my cousin is the DJ', 'Cousin'], ['the DJ is my friend Marcus', 'Marcus'], ['my brother Sam will DJ', 'Sam'], ['my aunt is doing the food as caterer', 'Aunt']])('F2: "%s" is the helper', (t, who) => {
  expect(dj(t)).toMatchObject({ isInformal: true, name: who });
});

const TWO = 'Wedding June 12 2027, ceremony at St. Mark’s Church then reception at Ruby Hall';
test('F3/F4: the second place is in every message to guests, and leaves when removed', () => {
  const e = make(TWO);
  const all = (ev) => [...['as-written', 'tighter', 'warmer', 'playful', 'formal'].map((voice) => draftInvite(ev, null, { voice }).body),
    draftGuestBrief(ev, null).body, draftDayBeforeDetails(ev, null).body, draftGuestUpdate(ev, { type: 'location' }).body];
  for (const body of all(e)) expect(body).toContain('Reception: Ruby Hall');
  for (const body of all({ ...e, secondPlace: null })) expect(body).not.toContain('Reception:');
});
test('F4: a comma reads too, and a date is not part of the name', () => {
  expect(parse('Ceremony at St. Mark’s, reception at Ruby Hall').secondPlace).toEqual({ label: 'Reception', name: 'Ruby Hall' });
  expect(parse('Wedding ceremony at St. Mark’s then reception at Ruby Hall June 12').secondPlace.name).toBe('Ruby Hall');
});

test.each(['Birthday at the park near my house June 12 2027', 'Cookout by my house at the park June 12 2027'])('F5: "%s" is not stored as her confirmed home', (t) => {
  expect(make(t).venueConfirmed).toBeFalsy();
});
test('F5: "at my house" is her answer', () => {
  expect(make('Cookout at my house June 12 2027').venueConfirmed).toBe(true);
});

test.each([['Birthday June 12 2027, waiting on confirmation from the caterer', 'Birthday'], ['Birthday party June 13 2027, Sunday dinner after', 'Birthday'],
  ['Baby shower June 12 2027, Easter weekend is out', 'Baby Shower']])('F6: the kind she named wins over a later remark: "%s"', (t, k) => {
  expect(parse(t).type).toBe(k);
  expect(make(t).name).not.toMatch(/Confirmation|Sunday|Easter/);
});

test('F7: her own party never names her as someone else, in any message to guests', () => {
  const e = { type: 'Birthday', name: 'Sam’s Birthday', honoree: 'Sam', hostName: 'Sam', date: '2027-06-12' };
  const p = { name: 'Sam' };
  for (const d of [draftInvite(e, p), draftGuestBrief(e, p), draftRsvpChase(e, p), draftDayBeforeDetails(e, p), draftRecap(e, p), draftGuestUpdate(e, {}, p), draftGuestUpdate(e, { type: 'location' }, p), draftThankYou(e, p)]) {
    expect(`${d.subject} ${d.body}`).not.toMatch(/Sam[’']s/);
  }
});

test.each([['10th sobriety anniversary', /sobriety anniversary/i], ['Our church anniversary', /church anniversary/i]])('F8: "%s" is said back in her words', (t, re) => {
  expect(parse(`${t} June 12 2027`).noPlanFor).toMatch(re);
  expect(make(`${t} June 12 2027`).name).toMatch(re);
});
test.each([['5 years sober party June 12 2027', /sober party/i], ['Welcome home party for my son June 12 2027', /welcome home/i], ['The function is June 14th 2027', /^(?!.*\bis\b).*function/i]])('F8: "%s" keeps her words in the name', (t, re) => {
  expect(make(t).name).toMatch(re);
});

test.each(['open bar', 'cash bar', 'dry party'])('F9: "%s" fills the drinks choice and is not also listed as unused', (w) => {
  const t = `Wedding June 12 2027, ${w}`;
  const e = make(t);
  const filled = Object.values(e.foodChoices || {}).join(' ');
  if (/bar|alcohol|dry|mocktail|zero-proof/i.test(filled)) expect(clausesNotUsed(t).join(' ')).not.toMatch(new RegExp(w, 'i'));
  else expect(clausesNotUsed(t).join(' ')).toMatch(new RegExp(w, 'i'));
});
test('F9: the open bar reaches a drinks choice on a wedding', () => {
  expect(Object.values(make('Wedding June 12 2027, open bar').foodChoices || {}).join(' ')).toMatch(/open bar/i);
});

test.each(['Birthday for Ana and Family June 12 2027', 'Shower for Ana and Baby Leo June 12 2027'])('F10: "%s" keeps the person, not the group word', (t) => {
  expect(parse(t).honoree).toBe('Ana');
});

test('F11: a public place she confirmed stays public when guests stay over', () => {
  expect(isTripEvent({ type: 'Birthday', isDestination: true, guestsStayOvernight: true, venuePublic: true, venueConfirmed: true })).toBe(false);
});

describe('R2 near her home is not at her home', () => {
  test.each(['Birthday at the restaurant by my place June 12 2027', 'Birthday at a hall near my home June 12 2027', 'Birthday at Olive Garden near my house June 12 2027',
    'Birthday at the park across the street from my house June 12 2027', 'Birthday at a restaurant two doors down from our place June 12 2027',
    'Birthday at a hall not far from my home June 12 2027', 'Birthday at the park around the block from our house June 12 2027',
    'Birthday at a brewery opposite my apartment June 12 2027', 'Birthday at the park up the road from my mom’s house June 12 2027',
    'Birthday at a restaurant close by our home June 12 2027', 'Birthday at the park a few blocks from my place June 12 2027'])('%s is not confirmed as a home', (s) => {
    const e = make(s).event || make(s);
    expect(e.venueKind === 'home' && !!e.venueConfirmed).toBe(false);
  });
});

describe('R2 her home is still confirmed when it is the place', () => {
  test.each(['Birthday at my house June 12 2027', 'Birthday June 12 2027 around 5 at our house', 'Birthday June 12 2027 over at my house'])('%s', (t) => {
    const e = make(t).event || make(t);
    expect([e.venueKind, !!e.venueConfirmed]).toEqual(['home', true]);
  });
});
