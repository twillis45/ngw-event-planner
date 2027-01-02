// THE PLACE AND WEEKEND-AWAY ANSWERS CHANGE THE PLAN (owner, 1/2/2027; wiring spec:
// handoff/2026-12-28/W17-recheck.md, B3 and B4). One table, the spec's rows. A row
// comes off on her answer (or on a place she named), never on the default.
import * as pb from '../playbooks/index';
import { buildVendorPlan } from '../vendorPlan';
import { placeSetting } from '../placeRule';
import { indoorOutdoorOfOption } from '../knownFacts';
import { bedroomsNeeded } from '../lodgingIntel';
import { settleChoicePatch } from '../choiceProvenance';

const NOW = new Date('2026-12-30T12:00:00');
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const base = (type, more = {}) => ({
  id: 'e', type, name: type, recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count',
  date: '2027-06-12', startTime: '15:00', foodChoices: {}, guests: [], vendors: [], tasks: [], ...more,
});
const answered = (type, id, pick, more) => { const e = base(type, more); return { ...e, ...settleChoicePatch(e, id, pick, 'host') }; };

// Every authored row a plan shows, named as the playbook names it.
const shown = (event) => {
  const book = pb.getPlaybook(event.type);
  const items = (x, k = 'items') => (Array.isArray(x) ? x : (x && x[k]) || []);
  const steps = pb.playbookChecklist(event, NOW).map((t) => t.id.replace(/^pbt-e-/, ''));
  const buys = items(pb.playbookFoodPlan(event), 'list').map((l) => l.id);
  const rents = items(pb.playbookCapacity(event)).map((r) => r.item);
  const hires = items(buildVendorPlan(event), 'categories').map((c) => c.category);
  const risks = items(pb.playbookRisks(event)).map((r) => r.id);
  const miles = pb.playbookMilestones(event, NOW).map((m) => m.id);
  const ros = pb.effectiveRos(event).map((r) => r.segment);
  const setup = ((book.schedules || {}).setup || []).filter((r) => ros.includes(r.what || r.do)).map((r) => `setup ${r.when}`);
  return new Set([...steps, ...buys, ...rents, ...hires, ...risks, ...miles, ...setup]);
};

// [type, question, { row: [picks that take it off] }]
const HIDES = [
  ['Get-Together', 'shade', {
    'Pop-up canopy (10x10)': ['Existing patio/shade', 'Rent tent + tables', 'Park shelter'],
    'Tent / canopy rental': ['Existing patio/shade', 'Pop-up canopy', 'Park shelter'],
  }],
  ['The Cookout', 'shade_seating', {
    'Pop-up canopies (10x10)': ['Existing patio/yard shade', 'Rent tent + tables + chairs', 'Reserve a park shelter'],
    'Tent / canopy + table / chair rental': ['Existing patio/yard shade', 'Pop-up canopies + chairs', 'Reserve a park shelter'],
  }],
  ['Juneteenth Cookout', 'shade', {
    'Pop-up canopies (10x10)': ['Existing patio/shade', 'Rent tent + tables + chairs', 'Park shelter / community space'],
    'Tent / canopy rental': ['Existing patio/shade', 'Pop-up canopies + fans', 'Park shelter / community space'],
  }],
  ['Ethiopian Coffee Ceremony', 'roast_location', {
    p_charcoal: ['Stovetop roast under a vent hood'],
    'Brazier / charcoal stove (or a sturdy stovetop pan)': ['Stovetop roast under a vent hood'],
    'setup T0 -0:30': ['Stovetop roast under a vent hood'],
  }],
  ['Sweet 16', 'venue_type', { 'Venue / hall rental': ['At home'] }],
  ['Team Retreat', 'location', {
    t_transport: ['Local (day-trip-able)'],
    tr_transport: ['Local (day-trip-able)'],
    r_travel: ['Local (day-trip-able)'],
    'Transport (flights / shuttle / transfers)': ['Local (day-trip-able)'],
  }],
  ['Elopement', 'location', {
    t_permit: ['Courthouse', 'Private property / Airbnb'],
    elope_permit: ['Courthouse', 'Private property / Airbnb'],
    r_permit: ['Courthouse', 'Private property / Airbnb'],
    'Permit (park/site special-use)': ['Courthouse', 'Private property / Airbnb'],
    r_weather: ['Courthouse'],
  }],
  ['Quinceañera', 'venue', {
    'Tables, chairs, and linens': ['Banquet hall / salón de fiestas'],
    'Dance floor': ['Banquet hall / salón de fiestas'],
  }],
  ['Fundraiser / Gala', 'venue', {
    'Power distribution and lighting for a tented site': ['Hotel ballroom', 'Museum or cultural venue', 'Own facility'],
    t_venue: ['Own facility'],
    g_venue: ['Own facility'],
    'Venue / ballroom': ['Own facility'],
  }],
];
const optionsOf = (type, id) => pb.getPlaybook(type).decisions.find((d) => d.id === id).options;

describe.each(HIDES)('%s: %s', (type, id, rows) => {
  test('unanswered, every row is there', () => {
    const have = shown(base(type));
    expect(Object.keys(rows).filter((r) => !have.has(r))).toEqual([]);
  });
  test.each(optionsOf(type, id))('%s', (pick) => {
    const have = shown(answered(type, id, pick));
    const off = Object.keys(rows).filter((r) => rows[r].includes(pick));
    const on = Object.keys(rows).filter((r) => !rows[r].includes(pick));
    expect({ stillThere: off.filter((r) => have.has(r)), gone: on.filter((r) => !have.has(r)) }).toEqual({ stillThere: [], gone: [] });
  });
});

// Safety rows the spec says no answer takes off.
const SAFE = [
  ['Ethiopian Coffee Ceremony', 'roast_location', ['r_openflame', 'r_smoke']],
  ['Gender Reveal', 'venue', ['t_reveal_fire', 'p_fire_safety']],
  ['Fish Fry', 'cooklocation', ['r_hotoil']],
];
test.each(SAFE)('%s %s: no answer takes the safety rows off', (type, id, rows) => {
  const plain = shown(base(type));
  const owed = rows.filter((r) => plain.has(r));
  expect(owed.length).toBeGreaterThan(0);
  optionsOf(type, id).forEach((pick) => {
    const have = shown(answered(type, id, pick));
    expect([pick, owed.filter((r) => !have.has(r))]).toEqual([pick, []]);
  });
});

test('her pick says what kind of place it is, only while no place is set', () => {
  const at = (type, id, pick, more) => placeSetting(answered(type, id, pick, more));
  expect(at('Repast', 'place', 'Church fellowship hall')).toBe('hall');
  expect(at('Repast', 'place', 'A family home')).toBe('home');
  expect(at('Repast', 'place', 'A restaurant or banquet room')).toBe('restaurant');
  expect(at('Repast', 'place', 'The funeral home')).toBeNull();
  expect(at('Get-Together', 'shade', 'Park shelter')).toBe('park');
  expect(at('The Cookout', 'shade_seating', 'Reserve a park shelter')).toBe('park');
  expect(at('Gender Reveal', 'venue', 'Park / open space')).toBe('park');
  expect(at('Juneteenth Cookout', 'shade', 'Park shelter / community space')).toBeNull();
  expect(at('Repast', 'place', 'A restaurant or banquet room', { venue: 'Home', venueKind: 'home', venueConfirmed: true })).toBe('home');
  expect(at('Repast', 'place', 'A family home', { venue: 'The Vault', venueKind: 'venue', venueConfirmed: true })).toBeNull();
});

const steps = (event) => pb.playbookChecklist(event, NOW).map((t) => t.id.replace(/^pbt-e-/, ''));
test('a restaurant repast keeps the to-go plates and reserves the table', () => {
  const have = steps(answered('Repast', 'place', 'A restaurant or banquet room'));
  expect(have).toEqual(expect.arrayContaining(['t_plates', 'pl_reserve', 'pl_menu', 'pl_allergy', 'pl_count', 'pl_access', 'pl_bill']));
  expect(have).not.toContain('t_setup');
});

test.each([
  ['Fish Fry', 'cooklocation', 'Church lot / pavilion'],
  ['Day Party', 'venue', 'Rented outdoor space'],
])('%s, %s "%s": ask when you can get in', (type, id, pick) => {
  expect(steps(base(type))).not.toContain('pl_access');
  expect(steps(answered(type, id, pick))).toContain('pl_access');
  expect(steps(answered(type, id, pick, { venue: 'Home', venueKind: 'home', venueConfirmed: true }))).not.toContain('pl_access');
});

test('mountain, patio and a rooftop alone are outdoors; a rooftop or brewery is not said', () => {
  ['Mountain / wilderness', 'Patio / deck', 'Rooftop'].forEach((o) => expect([o, indoorOutdoorOfOption(o)]).toEqual([o, 'outdoor']));
  expect(indoorOutdoorOfOption('Rooftop / brewery')).toBeNull();
});

test('private rooms for all counts a bedroom a person; sharing and no answer keep two to a room', () => {
  const rooms = (e) => bedroomsNeeded(e).rooms;
  expect(rooms(answered('Team Retreat', 'lodging', 'Private rooms for all'))).toBe(40);
  expect(bedroomsNeeded(answered('Team Retreat', 'lodging', 'Private rooms for all')).basis).toBe('own-room');
  expect(rooms(base('Team Retreat'))).toBe(20);
  expect(rooms(answered('Team Retreat', 'lodging', 'Shared rooms (cuts cost)'))).toBe(20);
});

test('one traveler is one bedroom, not "1 bedrooms"', () => {
  const need = bedroomsNeeded({ ...answered('Team Retreat', 'lodging', 'Private rooms for all'), guestCount: 1 });
  expect(need.why).toBe('Private rooms for all — 1 bedroom.');
});

// THE CLASS: a standsDownWhen naming a question or an answer that does not exist does nothing, silently.
test('every standsDownWhen names an answer its playbook offers', () => {
  const bad = [];
  pb.ALL_PLAYBOOKS.forEach((p) => {
    const book = pb.getPlaybook(p.type);
    const lists = [book.tasks, book.purchases, book.rentalsGap, book.vendors, book.risks, book.milestones, ...Object.values(book.schedules || {})];
    lists.flatMap((l) => l || []).filter((r) => r && r.standsDownWhen).forEach((r) => {
      const { id, in: picks = [] } = r.standsDownWhen;
      const d = (book.decisions || []).find((x) => x && x.id === id);
      if (!d) return;
      const values = (d.options || []).map((o) => (typeof o === 'string' ? o : o.value || o.label));
      picks.filter((x) => !values.includes(x)).forEach((x) => bad.push(`${p.type} ${id}: ${x}`));
    });
  });
  expect(bad).toEqual([]);
});
