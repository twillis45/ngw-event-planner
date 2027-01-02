// NOTE OR REMOVE (owner, 1/2/2027; handoff/2026-12-28/W17-recheck.md, "Note or remove").
// A note is her own choice and nothing else holds it: never late, never open work, blocks nothing, listed on Calls to make under
// "Nice to note". A removed question was already in the app elsewhere, or asked twice.
import * as pb from '../playbooks/index';
import { decisionRaise, raiseAll } from '../surfaceRegistry';
import { settleChoicePatch } from '../choiceProvenance';

const NOW = new Date('2026-12-30T12:00:00');
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const NOTES = [
  ['Birthday', 'theme'], ['Baby Shower', 'style'], ['Bridal Shower', 'style'], ['Sweet 16', 'theme'], ['The Cookout', 'game_day'],
  ['Sunday Dinner', 'grace'], ['Low Country Boil', 'seasoning'], ['Wedding', 'vision'], ['Quinceañera', 'theme_colors'],
  ['Quinceañera', 'vals_song'], ['Surprise Proposal', 'who_knows'], ['Kwanzaa Gathering', 'program'], ['Team Retreat', 'activity'],
  ['Team Retreat', 'intensity'], ['Client Dinner', 'objective'], ['Couples Trip', 'travel_booking'],
];
const REMOVED = [
  ['Watch Party', 'ppv_cost'], ['Engagement Party', 'invite'], ['Retirement Party', 'invite'], ['Sweet 16', 'guest_count'],
  ['Bachelorette Party', 'costsplit'], ['Bachelorette Party', 'drinkers'], ['Bachelor Party', 'costsplit'], ['Vow Renewal', 'menu'],
  ['Crawfish Boil', 'potsize'], ['Crawfish Boil', 'sacks'], ['Low Country Boil', 'headcount'], ['Wedding', 'budget'],
  ['Wedding', 'guestcount'], ['Repast', 'headcount'], ['Client Dinner', 'guest_list'], ['Thanksgiving Hosting', 'serve_time'],
  ['Friendsgiving', 'serve_time'], ['Elopement', 'license_jurisdiction'], ['Group Trip', 'split_rule'],
];

const at = (type, daysOut, more = {}) => {
  // The LOCAL calendar day, never toISOString (UTC): east of UTC that is yesterday (Pacific/Kiritimati).
  const d = new Date(NOW); d.setDate(d.getDate() + daysOut);
  const date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  return {
    id: 'e', type, name: type, recordKind: 'host_event', guestCount: 20, guestCountSource: 'host', guestMode: 'count', date, startTime: '15:00',
    createdAt: '2025-01-01T12:00:00', venue: 'Home', venueKind: 'home', venueCity: 'Denver', venueState: 'CO', venueConfirmed: true,
    foodChoices: {}, guests: [], vendors: [], tasks: [], ...more,
  };
};
const board = (e) => pb.playbookDecisionBoard(e, NOW);
const ids = (rows) => (rows || []).map((r) => r.id);
const decisionOf = (type, id) => (pb.getPlaybook(type).decisions || []).find((d) => d.id === id);

test('the sixteen are notes, and no other question is', () => {
  const noted = pb.ALL_PLAYBOOKS.flatMap((p) => (pb.getPlaybook(p.type).decisions || []).filter((d) => d.noteOnly).map((d) => `${p.type} ${d.id}`));
  expect(noted.sort()).toEqual(NOTES.map(([t, id]) => `${t} ${id}`).sort());
});
test('the removed questions are gone', () => {
  expect(REMOVED.filter(([t, id]) => decisionOf(t, id)).map(([t, id]) => `${t} ${id}`)).toEqual([]);
});

describe.each(NOTES)('%s: %s', (type, id) => {
  test.each([3, 400])('unanswered, %i days out: a note, never open or late', (days) => {
    const e = at(type, days);
    const b = board(e);
    expect(ids(b.notes)).toContain(id);
    expect([...ids(b.open), ...ids(b.deferred), ...ids(b.locked)]).not.toContain(id);
    expect((b.notes.find((r) => r.id === id) || {}).status).toBe('note');
    expect((pb.openFoodChoices(e) || []).map((c) => c.id)).not.toContain(id);
    expect(raiseAll(e).filter((a) => JSON.stringify(a).includes(`"${id}"`) && decisionRaise(a, days) === 'overdue')).toEqual([]);
  });
  test('answered, it reads as settled', () => {
    const e = at(type, 30);
    const d = decisionOf(type, id);
    const o = d.options[0];
    const b = board({ ...e, ...settleChoicePatch(e, id, typeof o === 'string' ? o : o.value || o.label, 'host', d) });
    expect(ids(b.locked)).toContain(id);
    expect(ids(b.notes)).not.toContain(id);
  });
});

// THE CLASS: nothing may point at a question that is not there.
test('no dependsOn, answeredBy or step link names a missing question', () => {
  const bad = [];
  pb.ALL_PLAYBOOKS.forEach((p) => {
    const book = pb.getPlaybook(p.type);
    const have = new Set((book.decisions || []).map((d) => d.id));
    const gone = new Set(REMOVED.filter(([t]) => t === p.type).map(([, id]) => id));
    (book.decisions || []).forEach((d) => (d.dependsOn || []).filter((x) => gone.has(x)).forEach((x) => bad.push(`${p.type} ${d.id} waits on ${x}`)));
    (book.tasks || []).forEach((t) => {
      (t.answeredBy || []).filter((x) => gone.has(x)).forEach((x) => bad.push(`${p.type} ${t.id} answeredBy ${x}`));
      const m = /^call:(.+)$/.exec(t.target || '');
      if (m && gone.has(m[1]) && !have.has(m[1])) bad.push(`${p.type} ${t.id} opens ${m[1]}`);
    });
  });
  expect(bad).toEqual([]);
});

const steps = (e) => pb.playbookChecklist(e, NOW);
test.each([
  ['Quinceañera', 't_vals_song', 'vals_song'], ['Kwanzaa Gathering', 't_program_plan', 'program'],
  ['Team Retreat', 't_agenda', 'intensity'], ['Client Dinner', 't_objective', 'objective'],
])('%s keeps its step %s, and the answer still ticks it', (type, step, id) => {
  const e = at(type, 30);
  expect(steps(e).map((t) => t.id)).toContain(`pbt-e-${step}`);
  const o = decisionOf(type, id).options[0];
  expect(pb.stepCallsAnswered({ ...e, ...settleChoicePatch(e, id, typeof o === 'string' ? o : o.value || o.label, 'host') }, { id: `pbt-e-${step}` })).toBe(true);
});
test('the repast keeps its to-go plates step', () => {
  expect(steps(at('Repast', 5)).map((t) => t.id)).toContain('pbt-e-t_plates');
});

test.each([400, 90, 3])('Birthday, %i days out: the allergy question stays ahead of the cake', (days) => {
  const b = board(at('Birthday', days));
  const order = ids([...b.open, ...b.deferred]);
  expect(order.indexOf('allergies')).toBeGreaterThanOrEqual(0);
  expect(order.indexOf('allergies')).toBeLessThan(order.indexOf('cake'));
});

// A saved event keeps an answer to a question that is gone, and still loads.
test.each(REMOVED)('%s with a saved %s answer loads', (type, id) => {
  const e = at(type, 30, { foodChoices: { [id]: 'an old answer' }, choiceSources: { [id]: 'host' } });
  const b = board(e);
  expect([...ids(b.open), ...ids(b.deferred), ...ids(b.locked), ...ids(b.notes)]).not.toContain(id);
  expect(() => { steps(e); pb.playbookFoodPlan(e); pb.playbookCapacity(e); pb.effectiveRos(e); raiseAll(e); }).not.toThrow();
});

// A note leaves with the calls once the day has passed: there is nothing left to choose.
test.each(NOTES)('%s: %s is gone from the list after the day', (type, id) => {
  expect(ids(board(at(type, 0)).notes)).toContain(id);
  expect(board(at(type, -1)).notes).toEqual([]);
  expect(board(at(type, -5)).notes).toEqual([]);
});

// Wedding's step reads as it did once the budget and count are hers; she still ticks it.
test('the wedding step asks only who pays when the budget and count are set', () => {
  const step = (more) => pb.playbookChecklist(at('Wedding', 300, more)).find((r) => r.id === 'pbt-e-t_budget');
  const set = { totalBudget: 40000, guestCount: 150 };
  expect(step(set).task).toBe('Agree who pays');
  expect(pb.stepCallsAnswered(at('Wedding', 300, set), step(set))).toBe(false);
  const full = 'Agree total budget, who pays, and the guest-count target';
  expect(step({ guestCount: 150 }).task).toBe(full);
  expect(step({ totalBudget: 40000, guestCount: undefined, guestCountSource: undefined }).task).toBe(full);
});
