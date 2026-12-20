// ─── A RESTAURANT'S ROOM RUNS NO HOUSE PARTY ─────────────────────────────────
// NYE-25 walkthrough triage (12/16/2026), WP-3 (root A2): a New Year's Eve party
// in a restaurant's private room was told to warn the neighbors, stage a midnight
// station, recruit pourers, prep two food waves in the host's oven, get the
// bottles to recycling, sweep confetti and wash borrowed flutes. The restaurant
// does those; the host's home does not exist that night.
//
// The kind of place is read ONCE (venueFor().placeKind, theVenueKindHasOneReader).
// NYE now asks the same `venue` call the anniversary, engagement, holiday and
// retirement plans ask, settled from that reader or answered by the host, and its
// rows follow the answer. Silence keeps the rows: no venue named is not a "no".
import { playbookChecklist, playbookDayOfChecklist, playbookRisks, playbookRunOfShow, playbookFoodPlan } from '../playbooks';
import { venueFor } from '../venueFor';
import { foodApproach } from '../playbooks';

const base = { recordKind: 'host_event', type: "New Year's Eve Party", guestCount: 25, guests: 25, date: '2027-12-31', startTime: '21:00' };
const ROOM = { ...base, venue: 'Harbor Grill, Birch Room, 110 King St, Alexandria, VA', venueKind: 'venue', venueCity: 'Alexandria', venueState: 'VA' };
const HOME = { ...base, venue: 'Home', venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA' };
const UNSAID = { ...base };
const HOTEL = { ...base, venue: 'The Graduate Hotel', venueKind: 'venue' };
const HALL = { ...base, venue: 'Elks Lodge Ballroom', venueKind: 'venue' };
const ANSWERED = { ...base, foodChoices: { venue: 'Restaurant private room' } };

const taskIds = (ev) => (playbookChecklist(ev) || []).map((r) => String(r.id).replace(/^pbt-[^-]*-/, ''));
const dayIds = (ev) => ((playbookDayOfChecklist(ev) || {}).items || []).map((r) => r.id);
const riskIds = (ev) => ((playbookRisks(ev) || {}).items || []).map((r) => r.id);
const planIds = (ev) => ((playbookFoodPlan(ev) || {}).list || []).map((r) => r.id);
const rosText = (ev) => (playbookRunOfShow(ev) || []).map((r) => r.segment).join(' | ');

// What a restaurant does and a host's own home needs.
const HOUSE_TASKS = ['t_neighbors', 't_wave_prep', 't_midnight_station', 't_pour_crew', 't_thanks_pourers', 't_bottles_out', 't_collection_check', 't_confetti', 't_return_toast'];
const HOUSE_DAY = ['station', 'waves', 'neighbors', 'overnight'];
const HOUSE_RISKS = ['r_neighbors', 'r_common_ice'];
const HOUSE_ROS = [/evening spread assembled/i, /Midnight station final check/i, /Pour crew recruited/i, /Pouring starts at the station/i, /midnight food wave fires/i, /flutes soaking/i];

describe('the reader is the one place-kind reader', () => {
  test('the room reads as a restaurant, the home as a home, nothing said as nothing', () => {
    expect(venueFor(ROOM).placeKind).toBe('restaurant');
    expect(venueFor(HOME).placeKind).toBe('home');
    expect(venueFor(UNSAID).placeKind).toBeNull();
    expect(venueFor(UNSAID).kindState).toBe('unanswered'); // 12/20/2026: never assumed home
  });
});

describe.each([['a restaurant room', ROOM], ['a hotel event room', HOTEL], ['the host answering "Restaurant private room"', ANSWERED]])('NYE at %s', (_n, ev) => {
  test('no house-party chores in the checklist', () => {
    const ids = taskIds(ev);
    HOUSE_TASKS.forEach((t) => expect(ids).not.toContain(t));
  });
  test('the moments that are still the host\'s stay', () => {
    const ids = taskIds(ev);
    ['t_model', 't_invite', 't_countdown_test', 't_headcount', 't_gather', 't_rides_check', 't_cars_home', 't_photos_out'].forEach((t) => expect(ids).toContain(t));
  });
  test('no house-party rows on the morning of', () => {
    const ids = dayIds(ev);
    HOUSE_DAY.forEach((t) => expect(ids).not.toContain(t));
    ['countdown', 'rides', 'gather', 'zero'].forEach((t) => expect(ids).toContain(t));
  });
  test('no house-party risks, and the toast risks stay', () => {
    const ids = riskIds(ev);
    HOUSE_RISKS.forEach((t) => expect(ids).not.toContain(t));
    ['r_impaired_driving', 'r_countdown_fail', 'r_scattered'].forEach((t) => expect(ids).toContain(t));
  });
  test('no cleanup kit on the shopping list: the room clears itself', () => {
    expect(planIds(ev)).not.toContain('p_cleanup');
    expect(planIds(ev)).toContain('p_bubbles');
  });
  test('no house-party beats in the run of the night', () => {
    const t = rosText(ev);
    HOUSE_ROS.forEach((re) => expect(t).not.toMatch(re));
    expect(t).toMatch(/Midnight: the count/);
  });
});

describe.each([['a home', HOME], ['a rented hall (the host still hosts the space)', HALL], ['no place said yet', UNSAID]])('NYE at %s', (_n, ev) => {
  test('every house-party row is still there', () => {
    const ids = taskIds(ev);
    HOUSE_TASKS.forEach((t) => expect(ids).toContain(t));
    HOUSE_DAY.forEach((t) => expect(dayIds(ev)).toContain(t));
    HOUSE_RISKS.forEach((t) => expect(riskIds(ev)).toContain(t));
    expect(planIds(ev)).toContain('p_cleanup');
    const t = rosText(ev);
    HOUSE_ROS.forEach((re) => expect(t).toMatch(re));
  });
});

describe('where it is is not who makes the food', () => {
  test('naming the room does not turn the grocery lines into a caterer band (the food source is WP-4)', () => {
    [ROOM, HOTEL, ANSWERED].forEach((ev) => expect(foodApproach(ev).usesCaterer).not.toBe(true));
    expect(planIds(ROOM)).toEqual(planIds(HOME).filter((id) => id !== 'p_cleanup'));
  });
});
