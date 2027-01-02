// Wave 3 batch 5, "the plan does not fit the place" (owner 12/29 and 12/31/2026; checklist handoff/2026-12-28/CHECKS-batch5.md).
import { ALL_PLAYBOOKS, playbookChecklist, playbookCapacity, playbookDayOfChecklist, effectiveRos } from '../lib/playbooks/index';
import { buildVendorPlan } from '../lib/vendorPlan';
import { venueFor, confirmVenue } from '../lib/venueFor';
import { placeSetting, placeStepsFor, PLACE_STEP_TARGETS, homeSpaceSaid, homeSpaceWhy } from '../lib/placeRule';
import { timelineStepResolved } from '../lib/taskEngine';
import { placeQuestionsFor } from '../lib/placeQuestions';
import { placeIsOutdoors } from '../lib/placeIntelligence';
import { guestRainMessage, suggestRainPlan } from '../lib/weather';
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
  test('home keeps its rows; only the room hire is off', () => {
    const h = ev('Home');
    expect(text(h)).toMatch(/bag trash/);
    expect(text(h)).not.toMatch(/Reserve the table/);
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

// ── Review round 1 (handoff/2026-12-28/REVIEW-w3-b5.md), the must-fix faults in its numbering ──
const byType = (type) => ALL_PLAYBOOKS.find((p) => p.type === type);
const HOSTED_TYPES = ALL_PLAYBOOKS.filter((p) => /^(host_driven|home_hosted)$/.test(p.family)).map((p) => p.type);
const pl = (e) => playbookChecklist(e, NOW).filter((r) => /-pl_/.test(r.id));
const plIds = (e) => pl(e).map((r) => r.id.replace(/^pbt-e-/, ''));

describe('review 1: guests hear of a place only for a backup she picked (3.9)', () => {
  const places = ['Home', 'Cheesman Park', 'Elks Banquet Hall'];
  const told = (venue, rainPlan) => guestRainMessage(ev(venue, { rainPlan }));
  test.each(places)('the app\u2019s own suggestion is not a confirmation: %s', (venue) => {
    const m = told(venue, suggestRainPlan(ev(venue)));
    expect(m).not.toMatch(/Head (inside|indoors|to the)/);
    expect(m).toMatch(/send the plan before you leave/);
  });
  test.each(['No tent, we move to Sunday', 'Not indoors; rain date June 19', 'Maybe inside, maybe a tent'])('a typed sentence names no place: %s', (plan) => {
    expect(told('Cheesman Park', plan)).not.toMatch(/Head (inside|indoors|to the)/);
  });
  test('each option she can pick says what she picked', () => {
    expect(told('Elks Banquet Hall', 'Move it indoors')).toMatch(/Head indoors at Elks Banquet Hall/);
    expect(told('Home', 'Move it indoors')).toMatch(/Head inside when you arrive/);
    expect(told('Home', 'Tent on standby')).toMatch(/Head to the covered area/);
    expect(told('Home', 'Carport / garage')).toMatch(/Head to the covered area/);
    // No backup place: the approved no-backup line.
    expect(told('Home', 'Rain or shine')).not.toMatch(/Head /);
    // Changed 1/2/2027 (words approved): there is no plan to send a rain-or-shine guest.
    expect(told('Home', 'Rain or shine')).toContain('We’re on, rain or shine. Please dress for the weather.');
    expect(told('Home', 'Rain or shine')).not.toMatch(/send the plan/);
  });
});

describe('review 2: a meal of mourning gets no party rows', () => {
  test('a Repast at a restaurant', () => {
    const r = ev('Coyote Grill', { type: 'Repast', name: 'Repast' });
    expect(plIds(r)).not.toEqual(expect.arrayContaining(['pl_decor']));
    expect(plIds(r)).not.toEqual(expect.arrayContaining(['pl_cake']));
    expect(text(r)).not.toMatch(/Bring your decorations|gather the gifts|bring a cake/i);
    // It still asks when she can get in, and a birthday does not ask it twice.
    expect(plIds(r)).toContain('pl_access');
    expect(plIds(ev('Coyote Grill'))).not.toContain('pl_access');
  });
});

describe('review 3: the table is reserved before the invitations go out', () => {
  test('every hosted plan at a restaurant', () => {
    const late = [];
    HOSTED_TYPES.forEach((type) => {
      const rows = playbookChecklist(ev('Coyote Grill', { type, date: '2028-06-10' }), NOW);
      const tasks = byType(type).tasks;
      const invites = rows.filter((r) => { const t = tasks.find((x) => r.id === `pbt-e-${x.id}`); return t && t.target === 'invite' && /^(send|mail|text)\b.*\b(invit|RSVP[- ]by)|^invit/i.test(t.label); });
      if (!invites.length) return;
      const first = Math.min(...invites.map((r) => r.dueInDays));
      ['pl_reserve', 'pl_menu'].forEach((id) => {
        const row = rows.find((r) => r.id === `pbt-e-${id}`);
        if (row && !(row.dueInDays < first)) late.push(`${type}: ${id} ${row.dueInDays}, invitations ${first}`);
      });
    });
    expect(late).toEqual([]);
  });
});

describe('review 4: a step her saved facts already answer reads done', () => {
  const row = (e, id) => playbookChecklist(e, NOW).find((r) => r.id === `pbt-e-${id}`);
  test('a rain plan settles the rain step', () => {
    const open = ev('Cheesman Park', park);
    expect(timelineStepResolved(open, row(open, 'pl_rain'))).toBe(false);
    const said = ev('Cheesman Park', { ...park, rainPlan: 'Move it indoors' });
    expect(timelineStepResolved(said, row(said, 'pl_rain'))).toBe(true);
  });
  test('a booked restaurant settles the reservation', () => {
    const open = ev('Coyote Grill');
    expect(timelineStepResolved(open, row(open, 'pl_reserve'))).toBe(false);
    const booked = ev('Coyote Grill', { vendors: [{ id: 'v', name: 'Coyote Grill', category: 'Venue', status: 'Booked' }] });
    expect(timelineStepResolved(booked, row(booked, 'pl_reserve'))).toBe(true);
  });
});

describe('review 5: the permit step and the permit question agree', () => {
  test.each(['Riverside Commons', 'Ocean Beach', 'Cheesman Park'])('%s, 12 guests', (venue) => {
    const e = ev(venue, { ...park, guestCount: 12 });
    const q = placeQuestionsFor(e).find((x) => x.id === 'outdoor-permit');
    expect(plIds(e).includes('pl_permit_ask')).toBe(!!q);
    expect(q).toBeTruthy();
    if (!/park/i.test(venue)) expect(q.because).not.toMatch(/is a public park/);
  });
});

describe('review 6: the restaurant message says the time as people do', () => {
  test('19:00 reads 7:00 PM', () => {
    const body = draftVenueInquiry(ev('Coyote Grill', { startTime: '19:00' }), {}).body;
    expect(body).toMatch(/at 7:00 PM for about/);
    expect(body).not.toMatch(/19:00/);
  });
});

describe('review 7: every park raises restrooms', () => {
  test('every plan type that is not a trip', () => {
    const missing = ALL_PLAYBOOKS.map((p) => p.type).filter((type) => {
      const e = ev('Cheesman Park', { ...park, type });
      // The park's step, or the plan's own (a reunion's), never neither.
      return placeSetting(e) === 'park' && !plIds(e).includes('pl_restrooms') && !steps(e).some((t) => /^confirm restrooms\b/i.test(t));
    });
    expect(missing).toEqual([]);
  });
});

describe('review 8: a home names elders only when she did', () => {
  test('the card and the row read one thing', () => {
    expect(homeSpaceWhy(ev('Home'))).toBe('Parking, the path to the yard, the step-free way in.');
    expect(homeSpaceWhy(ev('Home', { accessNeeds: [{ kind: 'step-free', phrase: 'elder guests', source: 'host-said' }] }))).toBe('Parking, the path to the yard, the step-free way in for the elders.');
    expect(homeSpaceSaid(ev('Home', { parkingNotes: 'Driveway' }))).toBe('Parking, Step-free way in: not checked.');
  });
});

describe('review 9: one answer for where a place step is done', () => {
  test('each row carries the table\u2019s target', () => {
    const wrong = [];
    [ev('Coyote Grill'), ev('Elks Banquet Hall'), ev('Cheesman Park', park), ev('Tap Room Bar')].forEach((e) => {
      placeStepsFor(e, byType('Birthday')).forEach((t) => { if (t.target !== PLACE_STEP_TARGETS[t.id]) wrong.push(`${t.id}: ${t.target} / ${PLACE_STEP_TARGETS[t.id]}`); });
    });
    expect(wrong).toEqual([]);
  });
});

describe('review 10: a hotel or a bar is not called the restaurant', () => {
  test.each(['Hilton Denver Hotel', 'Corner Pub'])('%s', (venue) => {
    const allergy = steps(ev(venue)).find((t) => /Tell them about allergies/.test(t));
    expect(allergy).toContain(`Send the list to ${venue}, not only to the server.`);
  });
  test('a restaurant keeps the approved words', () => {
    expect(steps(ev('Coyote Grill')).join('\n')).toContain('Send the list to the restaurant, not only to the server.');
  });
});

// ── Review round 2 ──
describe('round 2 A: the message for a meal of mourning asks about no cake', () => {
  test('a Repast at a restaurant, and a birthday still asks', () => {
    const body = draftVenueInquiry(ev('Coyote Grill', { type: 'Repast', name: 'Repast' }), {}).body;
    expect(body).not.toMatch(/cake/i);
    expect(body).toContain('Could you tell me about a set menu and any minimum?');
    expect(draftVenueInquiry(ev('Coyote Grill'), {}).body).toContain('any minimum, and whether we can bring a cake?');
  });
});

describe('round 2 B: each park step is asked once, on every plan', () => {
  const TOPICS = {
    'ask about a permit': (t) => /\bpermit\b/i.test(t) && /need a permit|reservation permit|permit for the park/i.test(t),
    restrooms: (t) => /^(confirm|check)( the)? restrooms\b/i.test(t),
    // Choosing one; a later "confirm the rain plan" checks what she chose.
    'rain plan': (t) => /choose a rain plan/i.test(t),
  };
  test.each([['permit not checked', {}], ['she needs one', { permitChecked: true }]])('%s', (_w, more) => {
    const twice = [];
    ALL_PLAYBOOKS.forEach(({ type }) => {
      const e = ev('Cheesman Park', { ...park, type, ...more });
      if (placeSetting(e) !== 'park') return;
      const list = steps(e);
      Object.entries(TOPICS).forEach(([topic, is]) => {
        const hit = list.filter(is);
        if (hit.length > 1) twice.push(`${type}, ${topic}: ${hit.map((t) => t.slice(0, 40)).join(' / ')}`);
      });
    });
    expect(twice).toEqual([]);
  });
  test('a plan that submits its own permit is not told to apply or ask again', () => {
    const e = ev('Cheesman Park', { ...park, type: 'Elopement', permitChecked: true });
    expect(plIds(e)).not.toContain('pl_permit');
    expect(plIds(ev('Cheesman Park', { ...park, type: 'Elopement' }))).not.toContain('pl_permit_ask');
  });
  test('her no takes the permit filing off, and the park keeps the rain date', () => {
    const list = (more, type) => steps(ev('Cheesman Park', { ...park, type, ...more })).join('\n');
    expect(list({}, 'Elopement')).toMatch(/Submit special-use permit/);
    expect(list({ permitChecked: false }, 'Elopement')).not.toMatch(/Submit special-use permit/);
    expect(list({}, 'Reunion')).toMatch(/Pick a rain date/);
  });
  test('a plan that only asks still gets the apply step once she needs one', () => {
    expect(plIds(ev('Cheesman Park', { ...park, type: 'Surprise Proposal', permitChecked: true }))).toContain('pl_permit');
  });
});

// Review round 3: a step that protects someone (owner 12/31/2026: weather safety steps stay where they apply) is never lost at a park.
describe('round 3: a park takes no protective step off', () => {
  test.each([['permit not checked', {}], ['no permit needed', { permitChecked: false }]])('%s', (_w, more) => {
    const lost = [];
    ALL_PLAYBOOKS.forEach((pb) => {
      const guarded = (pb.tasks || []).filter((t) => t.protects).map((t) => `pbt-e-${t.id}`);
      const listed = (e) => playbookChecklist(e, NOW).map((r) => r.id).filter((id) => guarded.includes(id));
      const at = ev('Cheesman Park', { ...park, ...more, type: pb.type });
      if (placeSetting(at) !== 'park') return;
      const there = listed(at);
      listed(ev('', { ...more, type: pb.type, venueConfirmed: false })).forEach((id) => { if (!there.includes(id)) lost.push(`${pb.type}: ${id}`); });
    });
    expect(lost).toEqual([]);
  });
});
