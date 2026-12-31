// Gate review of push2 4adcd151c (12/31/2026): the day's Late list dropped the child Water Watcher step and some food buying.
// Every playbook step that protects a child, water, fire, food or a safe ride is listed here, carries `protects` in its
// playbook, and is never dropped from that list, whatever its phase or date.
import { dayLate } from '../dayLate';
import { calendarItems } from '../planCalendar';
import { getPlaybook, playbookChecklist } from '../playbooks';
import { SAFE_RIDE } from '../dayOfEdits';

const TODAY = '2026-12-30';
beforeEach(() => jest.useFakeTimers().setSystemTime(new Date(TODAY + 'T13:21:00')));
afterEach(() => jest.useRealTimers());

const PROTECTS = {
  'Bachelor Party': { t_rides: 'ride', t_buddy: 'ride' },
  'Bachelorette Party': { t_safety: 'ride', t_book: 'ride' },
  Birthday: { t_water_watcher: 'water', t_choking: 'child', t_first_food: 'child', t_kid_allergy: 'child', t_kid_allergy_food: 'child', t_kid_adults: 'child',
    t_kid_clear: 'child', t_teen_rules: 'child', t_teen_adults: 'child', t_teen_supplies: 'child', t_host_rules: 'ride', t_older_food: 'food' },
  'Client Dinner': { t_dietary: 'food', t_confirm: 'food' },
  'Crab Feast': { t_reserve: 'food', t_pickup: 'food', t_rentpot: 'fire' },
  'Crawfish Boil': { t_rig: 'fire', t_pickup: 'food' },
  'Day Party': { t_rsvp: 'ride', t_last_call: 'cutoff' },
  Wedding: { t_runofshow: 'weather' },
  Elopement: { t_confirm: 'food' },
  'Fish Fry': { t_fryer: 'fire' },
  Friendsgiving: { t_allergy_route: 'food', t_thaw: 'food', t_buffet: 'food', t_diet_route: 'diet', t_safe_first: 'diet' },
  'Fundraiser / Gala': { t_headcount: 'food' },
  'Gender Reveal': { t_reveal_safety: 'fire', t_reveal_fire: 'fire' },
  'Halloween Party': { t_street: 'child', t_decor: 'child', t_teal: 'food', t_carve: 'fire', t_treat_table: 'diet' },
  'Holiday Party': { t_rides_plan: 'ride', t_bar_model: 'cutoff', t_replenish: 'cutoff', t_wind_down: 'cutoff' },
  Juneteenth: { t_weather: 'weather', t_elders: 'weather', t_foodsafe: 'food' },
  'Low Country Boil': { t_gear: 'fire' },
  // Weather and diet safety (owner 12/31/2026).
  'Get-Together': { t_weather: 'weather' },
  'The Cookout': { t_weather: 'weather' },
  'Surprise Proposal': { t_backup: 'weather' },
  Anniversary: { t_rsvp_chase: 'diet' },
  'Vow Renewal': { t_rsvp_chase: 'diet' },
  'Retirement Party': { t_rsvp_chase: 'diet' },
  'Team Retreat': { t_survey: 'diet', t_reconfirm: 'diet' },
  Brunch: { t_labels: 'diet' },
  'PTA / Booster Fundraiser': { t_allergy: 'food', t_roles: 'child', t_pickup_plan: 'child', t_brief: 'diet' },
  Reunion: { 't-weather-check': 'weather' },
  'Sunday Dinner': { 't-headcount': 'food', 't-shop': 'food' },
  'Sweet 16': { t_chaperones: 'child', t_menu_order: 'food' },
  'Watch Party': { t_prep: 'food' },
  'Thanksgiving Hosting': { t_diet_route: 'diet', t_dietary: 'food', t_thaw: 'food', t_fryer_safety: 'fire', t_serveware: 'food' },
};

test.each(Object.entries(PROTECTS))('%s: every protective step is marked and never dropped', (type, steps) => {
  const tasks = getPlaybook(type).tasks;
  const event = { id: 'd', type, date: TODAY, timeline: [] };
  for (const [id, kind] of Object.entries(steps)) {
    const t = tasks.find((x) => x.id === id);
    expect([id, t && t.protects]).toEqual([id, kind]);
    const item = { kind: 'task', id: 'x', stepId: 'pbt-d-' + id, label: t.label, date: '2026-10-01', lead: -90 };
    expect([id, dayLate(event, [item], TODAY).rows.length]).toEqual([id, 1]);
  }
});

// A new step about these things cannot slip past unmarked.
test('no playbook step about a child, water, fire or allergies goes unmarked', () => {
  const fs = require('fs'); const path = require('path'); const dir = path.join(__dirname, '../playbooks/data');
  const ABOUT = /water watcher|choking|extinguisher|burner|fryer|thaw|allergen|allergic|food allergies|child under|trusted adults|safe[- ]rides|chaperone|gusts|lightning|90°/i;
  const loose = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => Object.values(require(path.join(dir, f))))
    .flatMap((pb) => ((pb && pb.tasks) || []).map((t) => [pb.type, t]))
    // An invitation that asks about allergies is not something to do on the day.
    .filter(([, t]) => /^T-\d+\s*d/.test(t.when) && ABOUT.test(t.label) && !/^Send the invitation/.test(t.label) && !t.protects && !SAFE_RIDE.test(t.label))
    .map(([type, t]) => type + ':' + t.id);
  expect(loose).toEqual([]);
});

// The review's measured cases, through the real checklist and calendar.
const listedFor = (type, more = {}) => {
  const base = { id: 'd', type, name: 'Day', date: TODAY, startTime: '13:00', createdAt: '2026-11-01T12:00:00Z', guestMode: 'count', guestCount: 8, guests: [], vendors: [], ...more };
  const e = { ...base, timeline: playbookChecklist(base, new Date('2026-11-01T12:00:00Z')) };
  return dayLate(e, calendarItems(e).items, TODAY).rows.map((r) => r.stepId);
};
test.each([
  ['Birthday', ['t_water_watcher'], { foodChoices: { age_band: 'A child, 2 to 12' } }],
  ['Fish Fry', ['t_fryer'], {}],
  ['Reunion', ['t-shop-dry', 't-shop-fresh'], {}],
  ['Sunday Dinner', ['t-shop'], {}],
])('%s on the day still lists it', (type, ids, more) => {
  expect(listedFor(type, more)).toEqual(expect.arrayContaining(ids.map((id) => 'pbt-d-' + id)));
});

// Owner 12/31/2026: an alcohol cutoff or ID check always stays on the list.
test('no playbook step about an alcohol cutoff or an ID check goes unmarked', () => {
  const fs = require('fs'); const path = require('path'); const dir = path.join(__dirname, '../playbooks/data');
  const ABOUT = /last call|stop (serving|pouring)|cut[- ]?off|over-?serv|ID\/cut|check(s|ing)? IDs?\b|\bimpaired\b/i;
  const loose = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => Object.values(require(path.join(dir, f))))
    .flatMap((pb) => ((pb && pb.tasks) || []).filter((t) => ABOUT.test(t.label) && !t.protects).map((t) => pb.type + ':' + t.id));
  expect(loose).toEqual([]);
});

// Review of b4b1444f0 (12/31/2026): a listed row must not hide the protective words behind a short title.
test('every protective step is listed in its own words, never cut', () => {
  const fs = require('fs'); const path = require('path'); const dir = path.join(__dirname, '../playbooks/data');
  const cut = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => Object.values(require(path.join(dir, f))))
    .flatMap((pb) => ((pb && pb.tasks) || []).filter((t) => t.protects).map((t) => [pb.type, t]))
    .filter(([type, t]) => {
      const item = { kind: 'task', id: 'x', stepId: 'pbt-d-' + t.id, label: t.label, date: '2026-10-01', lead: -90 };
      const [row] = dayLate({ id: 'd', type, date: TODAY, timeline: [] }, [item], TODAY).rows;
      return !row || row.name !== t.label.replace(/\.$/, '') || !row.safety;
    })
    .map(([type, t]) => type + ':' + t.id);
  expect(cut).toEqual([]);
});

// Owner 12/31/2026: weather and diet safety steps stay where they apply to the plan.
test('no playbook step about the forecast, a rain plan or a diet goes unmarked', () => {
  const fs = require('fs'); const path = require('path'); const dir = path.join(__dirname, '../playbooks/data');
  const ABOUT = /forecast;|the forecast|rain (plan|backup)|dietar|\bdiets?\b|allerg/i;
  // Left off on purpose: invitations (nothing to do on the day) and these.
  const LEFT_OUT = {
    'Couples Trip:t_older_doctor': 'a doctor visit weeks before travel',
    'Birthday:t_lists': 'keeping the guest list',
    'Friendsgiving:t_assign': 'handing out every dish; t_diet_route is the diet step',
    'Fundraiser / Gala:t_access_ask': 'a question added to the invite and form',
  };
  const loose = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => Object.values(require(path.join(dir, f))))
    .flatMap((pb) => ((pb && pb.tasks) || []).filter((t) => ABOUT.test(t.label) && !t.protects && !/^t_invite$/.test(t.id) && !SAFE_RIDE.test(t.label)).map((t) => pb.type + ':' + t.id))
    .filter((k) => !LEFT_OUT[k]);
  expect(loose).toEqual([]);
});

// The other direction: a weather step is not forced on a plan that is indoors.
const weatherRows = (more) => {
  const t = getPlaybook('Get-Together').tasks.find((x) => x.id === 't_weather');
  const item = { kind: 'task', id: 'x', stepId: 'pbt-d-t_weather', label: t.label, date: '2026-10-01', lead: -90 };
  return dayLate({ id: 'd', type: 'Get-Together', date: TODAY, timeline: [{ id: 'pbt-d-t_weather', phase: 'guest' }], ...more }, [item], TODAY).rows.length;
};
test.each([
  ['she said indoors', { indoorOutdoor: 'indoor' }],
  ['the place is a restaurant', { venue: 'Corner Restaurant', venueKind: 'venue' }],
])('no weather step when %s', (_, more) => expect(weatherRows(more)).toBe(0));
test.each([
  ['nothing says where', {}],
  ['she said outdoors', { indoorOutdoor: 'outdoor' }],
  ['the place is a park', { venue: 'Riverside Park', venueKind: 'public' }],
  ['the party is at home', { venueKind: 'home', venueCity: 'Abbeville' }],
])('the weather step stays when %s', (_, more) => expect(weatherRows(more)).toBe(1));
test('an invitation that asks about diets is not forced on the day', () => {
  const t = getPlaybook('Anniversary').tasks.find((x) => x.id === 't_invite');
  const item = { kind: 'task', id: 'x', stepId: 'pbt-d-t_invite', label: t.label, date: '2026-10-01', lead: -90 };
  expect(dayLate({ id: 'd', type: 'Anniversary', date: TODAY, timeline: [] }, [item], TODAY).rows).toEqual([]);
});
