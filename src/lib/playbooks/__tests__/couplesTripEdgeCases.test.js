// ─── COUPLES TRIP: THE EDGES (owner request 12/10/2026) ──────────────────────
// couplesTrip.test.js pins the sources and the shape. This file pins what the
// host's answers do to the plan: every combination of the five yes/no calls,
// answered and unanswered; a typed budget; a destination or not; one to twelve
// travelers; a date already gone or days away; and a second event on the same day.
//
// The oracle (`gatePasses`) is written here from the gate's published shape
// ({id, in}, {id, not}, [and], {any}) and reads the host's answer or, with none,
// the playbook's authored default. It does not call choiceShown, so a bug there
// cannot hide itself.
import couplesTrip from '../data/couplesTrip';
import birthday from '../data/birthday';
import { playbookChecklist, playbookDecisionBoard, playbookFoodPlan, playbookRisks, DESTINATION_TASKS } from '../index';
import { estimateTotalRange } from '../../budgetEstimator/totalEstimate';
import { budgetChoices } from '../../budgetChoices';
import { eventFromSentence } from '../../eventFromSentence';
import { parseSmartEventText } from '../../smartParseEvent';

const NOW = new Date('2026-12-10T12:00:00');
const dflt = Object.fromEntries(couplesTrip.decisions.map((d) => [d.id, d.default]));
const opt = (id, i) => couplesTrip.decisions.find((d) => d.id === id).options[i];
const named = (id, re) => couplesTrip.decisions.find((d) => d.id === id).options.find((o) => re.test(o));
const FLY = named('flying', /^Yes/);
const NO_FLY = named('flying', /^No/);
const SURPRISE = named('surprise', /^Yes/);
const NO_SURPRISE = named('surprise', /^No/);

const gatePasses = (g, answers) => {
  if (!g) return true;
  if (Array.isArray(g)) return g.every((x) => gatePasses(x, answers));
  if (g.any) return g.any.some((x) => gatePasses(x, answers));
  if (!g.id) return true;
  const v = answers[g.id] != null ? answers[g.id] : dflt[g.id];
  if (v == null) return true;
  if (g.in) return g.in.includes(v);
  if (g.not) return !g.not.includes(v);
  return true;
};

const ev = (foodChoices = {}, extra = {}) => ({ id: 'e1', type: 'Couples Trip', name: 'Our trip', date: '2027-06-10', endDate: '2027-06-14', guestMode: 'count', guestCount: 2, guestEstimate: 2, foodChoices, ...extra });
const taskIdsOf = (e, asOf = NOW) => (playbookChecklist(e, asOf) || []).map((r) => String(r.id).replace(/^pbt-e1-/, ''));
const ownTaskIds = new Set(couplesTrip.tasks.map((t) => t.id));
const shownOwn = (e) => taskIdsOf(e).filter((id) => ownTaskIds.has(id)).sort();
const expectedOwn = (answers) => couplesTrip.tasks.filter((t) => gatePasses(t.whenChoice, answers)).map((t) => t.id).sort();
const riskIdsOf = (e) => ((playbookRisks(e) || {}).items || []).map((r) => r.id).sort();
const expectedRisks = (answers) => couplesTrip.risks.filter((r) => gatePasses(r.whenChoice, answers)).map((r) => r.id).sort();

const CALLS = ['flying', 'abroad', 'insurance', 'surprise', 'access'];
// each call: unanswered, answered with its first option, answered with its second
const states = CALLS.map(() => [null, 0, 1]);
const everyState = states.reduce((acc, s) => acc.flatMap((a) => s.map((v) => [...a, v])), [[]]);

describe('every combination of flying, abroad, insurance, surprise and accessibility', () => {
  test('there are 3^5 = 243 states and each is checked', () => {
    expect(everyState.length).toBe(243);
  });

  test('in every state, exactly the steps whose gate the answers pass are shown (none without its gate, none lost with it)', () => {
    const wrong = [];
    for (const st of everyState) {
      const answers = {};
      st.forEach((v, i) => { if (v != null) answers[CALLS[i]] = opt(CALLS[i], v); });
      const got = shownOwn(ev(answers));
      const want = expectedOwn(answers);
      if (JSON.stringify(got) !== JSON.stringify(want)) {
        wrong.push({ answers, extra: got.filter((x) => !want.includes(x)), missing: want.filter((x) => !got.includes(x)) });
      }
    }
    expect(wrong).toEqual([]);
  });

  test('in every state, exactly the risks whose gate the answers pass are shown', () => {
    const wrong = [];
    for (const st of everyState) {
      const answers = {};
      st.forEach((v, i) => { if (v != null) answers[CALLS[i]] = opt(CALLS[i], v); });
      const got = riskIdsOf(ev(answers));
      const want = expectedRisks(answers);
      if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push({ answers, extra: got.filter((x) => !want.includes(x)), missing: want.filter((x) => !got.includes(x)) });
    }
    expect(wrong).toEqual([]);
  });

  test('a step that needs two answers needs both: flying alone does not bring the surprise-points step', () => {
    const only = (a) => shownOwn(ev(a));
    expect(only({ flying: FLY, surprise: NO_SURPRISE })).not.toContain('t_surprise_points');
    expect(only({ flying: NO_FLY, surprise: SURPRISE })).not.toContain('t_surprise_points');
    expect(only({ flying: FLY, surprise: SURPRISE })).toContain('t_surprise_points');
  });

  test('the defaults alone: flying steps and the home-flight step are there, passport, surprise and accessibility steps are not', () => {
    const own = shownOwn(ev({}));
    expect(own).toEqual(expect.arrayContaining(['t_flights_home', 't_flights_refund', 't_insure_cfar']));
    ['t_flights_abroad', 't_passport_time', 't_surprise_confirm', 't_flights_help', 't_tsa_cares', 't_older_doctor'].forEach((id) => expect(own).not.toContain(id));
  });

  test.each(['A city trip or a road trip', 'A cruise', 'An all-inclusive resort', 'An anniversary trip', 'A babymoon'])(
    'kind "%s", flying and abroad both ways: the same oracle holds',
    (kind) => {
      for (const f of [0, 1]) for (const a of [0, 1]) {
        const answers = { trip_kind: kind, flying: opt('flying', f), abroad: opt('abroad', a) };
        expect(shownOwn(ev(answers))).toEqual(expectedOwn(answers));
        expect(riskIdsOf(ev(answers))).toEqual(expectedRisks(answers));
      }
    },
  );

  test('changing an answer back and forth leaves no trace: the plan is a function of the answers alone', () => {
    const a = { flying: NO_FLY, abroad: opt('abroad', 0), insurance: opt('insurance', 1) };
    const first = shownOwn(ev(a));
    shownOwn(ev({ ...a, flying: FLY, surprise: SURPRISE }));
    expect(shownOwn(ev(a))).toEqual(first);
  });
});

describe('a typed budget amount', () => {
  const text = 'Anniversary trip to Charleston Oct 10-13 with a $5,000 budget';
  const built = () => eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'cust-ct-b', rsvpCode: 'R'.repeat(22), now: new Date('2026-12-10T15:00:00Z') });

  test('is kept on the event (no estimate replaces it, none is hidden by it)', () => {
    const e = built();
    expect(e.type).toBe('Couples Trip');
    expect(e.totalBudget).toBe(5000);
  });
  test('and the plan still asks the couple to decide it together: a number typed is not their agreement', () => {
    const e = built();
    expect(taskIdsOf({ ...e, id: 'e1' })).toContain('t_budget');
  });
  test('the budget screen offers no estimated band beside it, typed or not', () => {
    expect(estimateTotalRange({ type: 'Couples Trip', guestCount: 2, date: '2027-06-10', isDestination: true, nights: 4 })).toBeNull();
    expect(budgetChoices(ev({}, { totalBudget: 5000, isDestination: true }), {})).toBeNull();
  });
  test('the amount is read by the facts every call reads (decisionFactsFor), so a rule keyed to budget still sees it', () => {
    const { decisionFactsFor } = require('../index');
    expect(decisionFactsFor(ev({}, { totalBudget: 5000 }), couplesTrip, NOW).budget).toEqual({ known: true, value: 5000 });
  });
});

describe('a destination trip and one that is not', () => {
  const dest = (picks = {}, extra = {}) => ev(picks, { isDestination: true, venueCity: 'Napa, CA', ...extra });
  const destIds = (e) => taskIdsOf(e).filter((id) => /^dest_t_/.test(id));

  // 12/12/2026: an untagged second copy of two group steps came back with the abroad
  // steps; the pair plan kept the untagged copy. One id, one step.
  test('every shared destination step id appears once', () => {
    const ids = DESTINATION_TASKS.map((t) => t.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
  test('not a destination: none of the shared destination steps', () => {
    expect(destIds(ev({}))).toEqual([]);
  });
  test('a destination: the pair plan leaves the group steps out and keeps the ground-transport step', () => {
    const ids = destIds(dest());
    const group = DESTINATION_TASKS.filter((t) => t.forGroup).map((t) => t.id);
    group.forEach((g) => expect(ids).not.toContain(g));
    expect(ids).toContain('dest_t_transport');
  });
  test('the ground-transport step follows the arrival mode: a drive trip drops it', () => {
    expect(destIds(dest({}, { travelMode: 'drive' }))).not.toContain('dest_t_transport');
    expect(destIds(dest({}, { travelMode: 'fly' }))).toContain('dest_t_transport');
  });
  // 12/10/2026: the group-transport CALL is not asked of two people, so the step
  // is no longer gated on an answer to it (couplesTripDestinationDecisions.test.js).
  test('a stale answer to the group-transport call does not hide the step', () => {
    ['No, guests self-manage', 'Yes, a shuttle or van', 'Not sure yet'].forEach((v) => expect(destIds(dest({ dest_transport: v }))).toContain('dest_t_transport'));
  });
  test("the plan's own steps are the same with or without the destination flag", () => {
    expect(shownOwn(dest())).toEqual(shownOwn(ev({})));
  });
});

describe('one, two, three and twelve travelers', () => {
  test.each([1, 2, 3, 12])('%i: the plan builds, nothing is NaN, no group step or estimate appears', (n) => {
    const e = ev({}, { guestCount: n, guestEstimate: n, isDestination: true, venueCity: 'Napa, CA' });
    const rows = playbookChecklist(e, NOW) || [];
    expect(rows.length).toBeGreaterThan(10);
    expect(JSON.stringify(rows)).not.toMatch(/NaN|undefined|Invalid Date/);
    const ids = rows.map((r) => r.id);
    DESTINATION_TASKS.filter((t) => t.forGroup).forEach((t) => expect(ids.some((i) => i.endsWith(`-${t.id}`))).toBe(false));
    expect(estimateTotalRange({ type: 'Couples Trip', guestCount: n, date: '2027-06-10', isDestination: true, nights: 4 })).toBeNull();
    const fp = playbookFoodPlan(e);
    expect(JSON.stringify(fp || {})).not.toMatch(/NaN/);
    expect(() => playbookDecisionBoard(e, NOW)).not.toThrow();
  });
  test('the count never changes which of the plan\'s own steps appear', () => {
    const own = (n) => shownOwn(ev({}, { guestCount: n, guestEstimate: n }));
    expect(own(1)).toEqual(own(2));
    expect(own(3)).toEqual(own(2));
    expect(own(12)).toEqual(own(2));
  });
});

describe('a date already gone, today, or days away (both new playbooks)', () => {
  const finite = (v) => typeof v === 'number' && Number.isFinite(v);
  const DATES = ['2025-01-01', '2026-11-01', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-13', '2026-12-16'];
  const bd = (date) => ({ id: 'e1', type: 'Birthday', name: 'x', date, startTime: '15:00', venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', state: 'TX', guestMode: 'count', guestCount: 20, guestEstimate: 20, totalBudget: 600, foodChoices: {} });
  const BUILDERS = { 'Couples Trip': (d) => ev({}, { date: d, endDate: null }), Birthday: bd };

  describe.each(Object.keys(BUILDERS))('%s', (type) => {
    test.each(DATES)('%s: every row is dated, finite, and nothing throws', (date) => {
      const e = BUILDERS[type](date);
      let rows;
      expect(() => { rows = playbookChecklist(e, NOW) || []; }).not.toThrow();
      expect(rows.length).toBeGreaterThan(5);
      expect(JSON.stringify(rows)).not.toMatch(/NaN|undefined|Invalid Date/);
      rows.forEach((r) => {
        expect([r.id, finite(r.dueInDays)]).toEqual([r.id, true]);
        expect([r.id, finite(r.leadDays)]).toEqual([r.id, true]);
        expect(typeof r.week).toBe('string');
      });
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
      expect(() => playbookDecisionBoard(e, NOW)).not.toThrow();
      expect(() => playbookRisks(e)).not.toThrow();
    });
    test('a date that has passed is overdue (negative days), never a date in the future', () => {
      const rows = playbookChecklist(BUILDERS[type]('2026-12-13'), NOW) || [];
      const early = rows.filter((r) => r.leadDays < -7);
      expect(early.length).toBeGreaterThan(0);
      early.forEach((r) => expect(r.dueInDays).toBeLessThan(0));
    });
    test('a date already gone gives the same rows as a date days out, only later (the offsets are the playbook\'s)', () => {
      const a = (playbookChecklist(BUILDERS[type]('2025-01-01'), NOW) || []).map((r) => [r.id, r.leadDays]);
      const b = (playbookChecklist(BUILDERS[type]('2027-06-10'), NOW) || []).map((r) => [r.id, r.leadDays]);
      expect(a).toEqual(b);
    });
  });
});

describe('a Birthday and a Couples Trip on the same day', () => {
  const trip = ev({}, { id: 'trip1', date: '2027-06-12', endDate: '2027-06-15' });
  const party = { id: 'party1', type: 'Birthday', name: 'x', date: '2027-06-12', startTime: '15:00', venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', state: 'TX', guestMode: 'count', guestCount: 20, guestEstimate: 20, totalBudget: 600, foodChoices: { age_band: 'A teen' } };
  test('each plan is the same as it is alone, and no row of one carries the other\'s id', () => {
    const solo = (e) => (playbookChecklist(e, NOW) || []).map((r) => [r.id, r.task, r.leadDays]);
    const a = solo(trip);
    const b = solo(party);
    expect(a.every(([id]) => id.startsWith('pbt-trip1-'))).toBe(true);
    expect(b.every(([id]) => id.startsWith('pbt-party1-'))).toBe(true);
    expect(solo(trip)).toEqual(a);
    expect(new Set([...a, ...b].map(([id]) => id)).size).toBe(a.length + b.length);
  });
  test('the answers of one never reach the other (a surprise on the trip, a teen band on the party)', () => {
    const surprised = { ...trip, foodChoices: { surprise: SURPRISE } };
    const partyAfter = (playbookChecklist(party, NOW) || []).map((r) => r.id);
    expect(partyAfter.some((i) => /t_surprise_points|t_surprise_confirm/.test(i))).toBe(false);
    expect(shownOwn({ ...surprised, id: 'e1' })).toContain('t_surprise_confirm');
    expect(birthday.type).toBe('Birthday');
  });
});
