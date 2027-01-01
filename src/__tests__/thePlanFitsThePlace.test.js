// Wave 3 batch 5, "the plan does not fit the place" (owner 12/29 and 12/31/2026; checklist handoff/2026-12-28/CHECKS-batch5.md).
import { ALL_PLAYBOOKS, playbookChecklist, playbookCapacity, playbookDayOfChecklist, effectiveRos } from '../lib/playbooks/index';
import { buildVendorPlan } from '../lib/vendorPlan';
import { venueFor, confirmVenue } from '../lib/venueFor';
import { placeSetting } from '../lib/placeRule';
import { placeQuestionsFor } from '../lib/placeQuestions';
import { placeIsOutdoors } from '../lib/placeIntelligence';
import { guestRainMessage } from '../lib/weather';
import { cvbIntelFor } from '../lib/cvbIntel';
import { draftVenueInquiry, draftVendorOutreach } from '../lib/doItForMe';
import { heardAccessNeeds } from '../lib/accessNeeds';

const NOW = new Date('2026-12-30T12:00:00');
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const ev = (venue, more = {}) => ({
  id: 'e', type: 'Birthday', name: 'Birthday', recordKind: 'host_event', guestCount: 20, guestCountSource: 'host', guestMode: 'count',
  date: '2027-06-12', startTime: '19:00', foodChoices: {}, guests: [], vendors: [], tasks: [], venue,
  venueKind: venue === 'Home' ? 'home' : 'venue', venueCity: 'Denver', venueState: 'CO', venueConfirmed: true, ...more,
});
const steps = (e) => playbookChecklist(e, NOW).map((t) => t.task);
const text = (e) => [...steps(e), ...effectiveRos(e).map((r) => r.segment)].join('\n');
const hires = (e) => (buildVendorPlan(e).categories || []).map((c) => c.category);
const park = { venuePublic: true };

describe('W6: the place decides the rows', () => {
  test('a restaurant has no setup, cleanup, table rental or room hire', () => {
    const r = ev('Coyote Grill');
    expect(text(r)).not.toMatch(/trash|leftovers|Hang decor|Chill drinks|drinks station/i);
    expect((playbookCapacity(r) || { items: [] }).items || []).toEqual([]);
    expect(hires(r).filter((c) => /venue|cater/i.test(c))).toEqual([]);
  });
  test('safe rides stay at a restaurant', () => {
    expect((playbookDayOfChecklist(ev('Coyote Grill')).items).map((i) => i.id)).toContain('rides');
  });
  test('home keeps its rows and loses only the room she would rent', () => {
    const h = ev('Home');
    expect(text(h)).toMatch(/bag trash/);
    expect(text(h)).not.toMatch(/renting a room|Reserve the table/);
    expect(hires(h)).not.toContain('Venue / party room');
  });
  test('a place of no known kind is left as authored', () => {
    expect(placeSetting(ev('The Vault'))).toBe(null);
    expect(text(ev('The Vault'))).toMatch(/bag trash/);
  });
  test('her answer of a restaurant outranks the name', () => {
    const picked = { ...ev('Nobu', { venueConfirmed: false }) };
    expect(venueFor({ ...picked, ...confirmVenue(picked, { kind: 'restaurant' }) }).placeKind).toBe('restaurant');
  });
  test.each(['Olive Garden', 'Yard House'])('%s is a dining room, not a backyard', (n) => {
    expect(venueFor(ev(n)).placeKind).toBe('restaurant');
    expect(placeIsOutdoors(ev(n))).toBe(false);
  });
});

describe('W7, W18: the steps the place needs, once', () => {
  test.each([
    ['Coyote Grill', {}, [/Reserve the table/, /final count/, /when you can get in/, /the bill and the tip/]],
    ['Elks Banquet Hall', {}, [/what the hall includes/, /when you can get in/, /final count/, /balance and the tip/]],
    ['Cheesman Park', park, [/need a permit/, /Check the restrooms/, /rain plan/i]],
  ])('%s', (venue, more, want) => {
    const s = steps(ev(venue, more));
    want.forEach((re) => expect(s.filter((t) => re.test(t))).toHaveLength(1));
  });
  test('yes adds the permit step, no clears it', () => {
    expect(steps(ev('Cheesman Park', { ...park, permitChecked: true })).join()).toMatch(/Apply for the permit/);
    expect(steps(ev('Cheesman Park', { ...park, permitChecked: false })).join()).not.toMatch(/permit/i);
  });
  test('no step-free way in adds a step and a line for the venue; yes and unanswered add neither', () => {
    expect(steps(ev('Elks Banquet Hall', { venueStepFree: false })).join()).toMatch(/Plan another way in/);
    expect(draftVenueInquiry(ev('Elks Banquet Hall', { venueStepFree: false })).body).toMatch(/another step-free door/);
    [{}, { venueStepFree: true }].forEach((m) => expect(steps(ev('Elks Banquet Hall', m)).join()).not.toMatch(/another way in/));
  });
});

describe('SP4: no venue hunting once one is saved', () => {
  const hunting = /\btour, compare|\btour and compare venues|\btour\/shortlist/i;
  // The gala's tour step is its only ask of the hard-out time, so it stays until its new words are approved (WORDING-batch5b).
  test.each(ALL_PLAYBOOKS.filter((p) => p.tasks.some((t) => hunting.test(t.label)) && p.type !== 'Fundraiser / Gala').map((p) => [p.type]))('%s', (type) => {
    const saved = ev('Elks Banquet Hall', { type });
    expect(steps(saved).filter((t) => hunting.test(t))).toEqual([]);
    const none = { ...saved, venue: '', venueKind: null, venueConfirmed: false };
    expect(steps(none).filter((t) => hunting.test(t)).length).toBeGreaterThan(0);
    const row = playbookChecklist(none, NOW).find((t) => hunting.test(t.task));
    expect(playbookChecklist({ ...saved, timeline: [{ id: row.id, done: true }] }, NOW).map((t) => t.task)).toContain(row.task);
  });
});

test('W20: a public park asks about a permit at any size, and states no rule', () => {
  const q = placeQuestionsFor(ev('Cheesman Park', { ...park, guestCount: 12 })).find((x) => x.id === 'outdoor-permit');
  expect(q.question).toBe('Does your group need a permit here?');
  expect(q.because).toBe('Cheesman Park is a public park. The parks office can tell you.');
});

test('W21: under 8 there is no bureau, welcome bag or welcome letter; at 8 there is', () => {
  const trip = (n) => ev('Rental house', { type: 'Reunion', guestCount: n, isDestination: true, guestsStayOvernight: true, endDate: '2027-06-14' });
  expect(cvbIntelFor(trip(7)).asks).toEqual([]);
  expect(steps(trip(7)).join()).not.toMatch(/visitors bureau|welcome bag|welcome letter|room block/i);
  expect(cvbIntelFor(trip(8)).asks.length).toBeGreaterThan(0);
  expect(steps(trip(8)).join()).toMatch(/visitors bureau/);
});

test('3.9: no room or cover is named to guests until her rain plan names one', () => {
  ['Home', 'Elks Banquet Hall', 'Cheesman Park'].forEach((v) => {
    const msg = guestRainMessage(ev(v, v === 'Cheesman Park' ? park : {}));
    expect(msg).not.toMatch(/indoors|inside|covered|tent/i);
    expect(msg).toMatch(/send the plan before you leave/);
  });
  expect(guestRainMessage(ev('Elks Banquet Hall', { rainPlan: 'Move it indoors' }))).toMatch(/Head indoors at Elks Banquet Hall/);
});

describe('4.12: a need reaches one step, the venue note and the vendor note, without a name', () => {
  test.each([
    ['uses a walker', /step-free way in/i], ['uses a wheelchair', /step-free way in/i], ['uses a scooter', /step-free way in/i],
    ['is deaf', /deaf|captions/i], ['is blind', /blind|menu aloud/i], ['is autistic', /quiet/i],
  ])('%s', (need, re) => {
    const said = ev('Elks Banquet Hall', { accessNeeds: heardAccessNeeds(`Grandma ${need}`) });
    const guest = ev('Elks Banquet Hall', { guests: [{ id: 'g', name: 'Tonya Brooks', needs: need }] });
    [said, guest].forEach((e) => {
      expect(steps(e).filter((t) => /Plan for what guests need/.test(t) && re.test(t))).toHaveLength(1);
      [draftVenueInquiry(e).body, draftVendorOutreach(e, { category: 'DJ', name: 'Beat Co' }).body].forEach((b) => {
        expect(b).toMatch(/step-free way in|deaf|blind|quiet spot/i);
        expect(b).not.toMatch(/Tonya|Grandma|autis/i);
      });
    });
  });
});
