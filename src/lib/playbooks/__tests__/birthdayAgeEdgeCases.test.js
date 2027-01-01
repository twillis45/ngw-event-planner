// ─── BIRTHDAY AGE BANDS: THE EDGES (owner request 12/10/2026) ────────────────
//
// birthdayAgeBands.test.js pins what each band adds. This file pins what happens
// at the seams: a band changed after band-gated calls were answered, a band
// nobody answered, an age typed a way the parser's ordinal does not read, and
// the plan an untouched Birthday had before the bands existed (recorded from
// origin/main, fixtures/birthdayPlanBeforeAgeBands.json).
import { playbookChecklist, playbookDecisionBoard, playbookFoodPlan, playbookRisks, playbookDayOfChecklist, servesAlcohol } from '../index';
import { ageBandPickFor } from '../../heardFacts';
import birthday from '../data/birthday';
import before from './fixtures/birthdayPlanBeforeAgeBands.json';

const FIRST = 'A first birthday';
const CHILD = 'A child, 2 to 12';
const TEEN = 'A teen';
const TWENTY_FIRST = 'A 21st birthday';
const DRY = 'Turning 18 to 20'; // owner 12/10/2026: 18 to 20 is an adult who does not drink
const MILESTONE = 'An adult milestone (30, 40, 50, 60)';
const OLDER = 'Someone 70 or older';
const MINORS = [FIRST, CHILD, TEEN];
const NOW = new Date('2027-04-01T08:00:00');

const ev = (foodChoices, extra) => ({
  id: 'e1', type: 'Birthday', name: 'x', date: '2027-06-12', startTime: '15:00', venue: 'Our backyard', venueKind: 'home',
  venueCity: 'Austin, TX', state: 'TX', guestMode: 'count', guestCount: 20, guestEstimate: 20, totalBudget: 600,
  foodChoices, ...extra,
});
// Everything a host can see of a plan, as plain data, for equality.
const plan = (e) => {
  const board = playbookDecisionBoard(e, NOW) || {};
  return {
    checklist: (playbookChecklist(e, NOW) || []).map((r) => [r.id, r.task, r.leadDays, r.phase]),
    board: ['open', 'deferred', 'locked'].map((s) => (board[s] || []).map((r) => r.id)),
    food: ((playbookFoodPlan(e) || {}).list || []).map((l) => [l.id, l.item, l.qty, l.cost == null ? null : l.cost]),
    risks: ((playbookRisks(e) || {}).items || []).map((r) => r.id),
    dayOf: JSON.stringify(playbookDayOfChecklist(e)),
    serves: servesAlcohol(e),
  };
};

describe('a band changed AFTER the band-gated calls were answered', () => {
  // The host answered the drinks call and the surprise call as an adult party,
  // then changed the band to a minor. The answers stay on file (the host may
  // change back), but nothing may read them while their calls are not asked.
  const ANSWERED = [
    ['a full bar', { alcohol: 'Full bar / signature drink', surprise: 'A surprise party' }],
    ['beer and wine', { alcohol: 'Beer + wine', surprise: 'A surprise party' }],
    ['no alcohol', { alcohol: 'No alcohol', surprise: 'Not a surprise' }],
    ['BYOB', { alcohol: 'BYOB', surprise: 'A surprise party' }],
  ];
  describe.each(MINORS)('%s', (minor) => {
    test.each(ANSWERED)('after %s the plan is the same as if the host had never answered', (_n, stale) => {
      expect(plan(ev({ ...stale, age_band: minor }))).toEqual(plan(ev({ age_band: minor })));
    });
  });

  test('a minor with a stale BYOB answer is not a party that serves alcohol', () => {
    MINORS.forEach((minor) => expect([minor, servesAlcohol(ev({ alcohol: 'BYOB', age_band: minor }))]).toEqual([minor, false]));
  });

  test('a minor with a stale BYOB answer still buys the soft drinks (BYOB must not empty the drinks)', () => {
    const drinks = (e) => ((playbookFoodPlan(e) || {}).list || []).filter((l) => l.cat === 'beverage' && !l.skipped).map((l) => l.id);
    expect(drinks(ev({ alcohol: 'BYOB', age_band: TEEN }))).toEqual(drinks(ev({ age_band: TEEN })));
    expect(drinks(ev({ age_band: TEEN })).length).toBeGreaterThan(0);
  });

  test('changing back to a grown-up band honors the earlier answer (nothing was erased)', () => {
    [TWENTY_FIRST, MILESTONE, OLDER].forEach((grown) => {
      expect(plan(ev({ alcohol: 'No alcohol', age_band: grown })).serves).toBe(false);
      expect(plan(ev({ alcohol: 'BYOB', age_band: grown })).serves).toBe(true);
    });
  });

  test('a surprise answered for a grown-up and then a minor band: no surprise step, risk or invitation copy', () => {
    const surprised = ev({ surprise: 'A surprise party', age_band: CHILD });
    expect((playbookChecklist(surprised, NOW) || []).filter((r) => /t_surprise/.test(r.id))).toEqual([]);
    expect(((playbookRisks(surprised) || {}).items || []).map((r) => r.id)).not.toContain('r_surprise_noticed');
    const invite = (playbookChecklist(surprised, NOW) || []).find((r) => /t_invite$/.test(r.id));
    expect(invite.task).not.toMatch(/secret/i);
  });
});

describe('a band nobody answered is the adult milestone, and nothing else', () => {
  test('unanswered reads exactly as the explicit default band', () => {
    // The board differs by one thing only, which is the point of answering: the age call moves from open to answered.
    const { board: _b1, ...unanswered } = plan(ev({}));
    const { board: _b2, ...answered } = plan(ev({ age_band: MILESTONE }));
    expect(unanswered).toEqual(answered);
    expect(birthday.decisions.find((d) => d.id === 'age_band').default).toBe(MILESTONE);
  });
  test('and shows no step that belongs only to another band', () => {
    const other = birthday.tasks.filter((t) => t.whenChoice && !Array.isArray(t.whenChoice) && t.whenChoice.id === 'age_band' && t.whenChoice.in && !t.whenChoice.in.includes(MILESTONE));
    const shown = new Set((playbookChecklist(ev({}), NOW) || []).map((r) => r.id.replace(/^pbt-e1-/, '')));
    expect(other.length).toBeGreaterThan(10);
    expect(other.filter((t) => shown.has(t.id)).map((t) => t.id)).toEqual([]);
  });
});

// The owner asked for "byte-identical to before" for an untouched Birthday. The
// probe against origin/main (12/10/2026) found it is NOT: the adult milestone
// band brings three sourced rows an untouched plan did not have. This pins the
// difference exactly, so it can only change on purpose: every row, food line,
// risk and day-of beat origin/main had is still here unchanged, and the only
// additions are these three rows.
describe('the plan an untouched Birthday had before the bands', () => {
  const ADDED_BY_THE_ADULT_MILESTONE_BAND = ['t_host_rules', 't_lists', 't_venue_check'];
  // The T-3d -> T-7d headcount lock (commit 65c55dd35, "Birthday: lock the headcount at T-7d")
  // moved the one row below; it is not an age-band change.
  const MOVED_BY_THE_HEADCOUNT_TIMING = ['t_rsvp'];
  // Food-safety pass (12/31/2026, fsis-danger-zone): one put-away step at two hours is new, and the
  // two rows that packed leftovers later no longer do. Pinned word for word, like the rest.
  const ADDED_BY_THE_FOOD_SAFETY_PASS = ['t_food_away'];
  const REWORDED_BY_THE_FOOD_SAFETY_PASS = { t_reset: 'Hand out favors, bag trash + recycling, deflate/clear decor' };
  const REWORDED_DAYOF = [
    ['nothing perishable sitting out more than ~2 hours.', 'nothing perishable sitting out longer than 2 hours, 1 hour above 90°F.'],
    ['Pack leftovers, hand out favors', 'Hand out favors'],
  ];
  // Changed 1/1/2027, approved: CHECKS-batch9.md 3.7. The day-of list is split by when each job falls: the cake (T0 +1:30) is
  // during, the reset (T0 +3:00, clean-up) is after. Every other row is before the start and carries no slot.
  const SLOT_BY_STEP = { t_cake: 'during', t_reset: 'after' };
  const SCENES = { def: {}, dry: { alcohol: 'No alcohol' }, bar: { alcohol: 'Full bar / signature drink', food_style: 'Cook/grill yourself' } };

  test.each(Object.keys(SCENES))('%s: everything origin/main planned is still planned, word for word', (k) => {
    const now = plan(ev(SCENES[k]));
    const was = before[k];
    const nowRows = new Map(now.checklist.map((r) => [r[0].replace(/^pbt-e1-/, ''), r]));
    for (const [id, task, phase] of was.ck) {
      const r = nowRows.get(id);
      expect({ id, here: !!r }).toEqual({ id, here: true });
      // Owner 4.5 (12/31/2026): a dry party's invoices name no bartender.
      const dryWords = k === 'dry' && id === 't_after_invoices' ? task.replace('the bartender\'s hours, ', '') : null;
      expect({ id, task: r[1], phase: r[3] }).toEqual({ id, task: dryWords || REWORDED_BY_THE_FOOD_SAFETY_PASS[id] || task, phase });
    }
    // food, risks, day-of and the drinks verdict: untouched
    expect(now.food.map((l) => [l[0], l[1], l[2], l[3]])).toEqual(was.fl.map((l) => [l[0], l[1], l[2], l[3]]));
    // Owner 12/31/2026: thunder goes on every outdoor plan; that one row is new.
    expect(now.risks.filter((id) => id !== 'r_shared_lightning')).toEqual(was.rk);
    // Day-of: the same beats, but for the food-safety pass (the put-away step, its two rewordings).
    const dayOf = JSON.parse(now.dayOf);
    dayOf.items = dayOf.items.filter((i) => !ADDED_BY_THE_FOOD_SAFETY_PASS.some((id) => i.id.endsWith(id)));
    dayOf.count = dayOf.items.length;
    const wasDayOf = was.dof.replace(REWORDED_DAYOF[0][0], REWORDED_DAYOF[0][1]).split(REWORDED_DAYOF[1][0]).join(REWORDED_DAYOF[1][1]);
    const expected = JSON.parse(wasDayOf);
    expected.items = expected.items.map((i) => {
      const slot = SLOT_BY_STEP[i.id.replace(/^pbt-e1-/, '')];
      return slot ? { ...i, slot } : i;
    });
    expect(expected.items.filter((i) => i.slot).map((i) => i.slot)).toEqual(['during', 'after']);
    expect(dayOf).toEqual(expected);
    expect(now.serves).toBe(was.serves);
  });

  test('def: the additions are exactly the three adult-milestone rows, and the one moved row is the headcount lock', () => {
    const was = new Set(before.def.ck.map((r) => r[0]));
    const nowIds = plan(ev({})).checklist.map((r) => r[0].replace(/^pbt-e1-/, ''));
    expect(nowIds.filter((id) => !was.has(id)).sort()).toEqual([...ADDED_BY_THE_ADULT_MILESTONE_BAND, ...ADDED_BY_THE_FOOD_SAFETY_PASS].sort());
    const oldLead = Object.fromEntries(before.def.ck.map((r) => [r[0], r]));
    expect(oldLead.t_rsvp).toBeTruthy();
    expect(MOVED_BY_THE_HEADCOUNT_TIMING).toEqual(['t_rsvp']);
    expect(birthday.tasks.find((t) => t.id === 't_rsvp').when).toBe('T-7d');
  });

  test('the two new calls are the only board rows added (the age call and the surprise call)', () => {
    const b = plan(ev({})).board.flat();
    expect(b).toEqual(expect.arrayContaining(['age_band', 'surprise']));
    const wasBoard = ['dietary', 'headcount', 'cake', 'food_style', 'alcohol', 'theme', 'f-date', 'f-venue', 'f-headcount'];
    expect(b.filter((id) => !wasBoard.includes(id)).sort()).toEqual(['age_band', 'allergies', 'surprise']); // allergies: Birthday's allergy call has chips since the 12/13/2026 split
  });
});

describe('the age the host typed, every way she types it', () => {
  const decisions = birthday.decisions;
  const pick = (m, text) => (ageBandPickFor(decisions, m, text) || {}).pick || null;

  test.each([
    [1, FIRST], [2, CHILD], [12, CHILD], [13, TEEN], [17, TEEN], [18, DRY], [19, DRY], [20, DRY], [21, TWENTY_FIRST], [30, MILESTONE], [60, MILESTONE], [70, OLDER], [100, OLDER], ['80th', OLDER], ['21st', TWENTY_FIRST], ['1st', FIRST],
  ])('the milestone %s is %s', (m, band) => expect(pick(m)).toBe(band));

  // 12/10/2026 (owner): 18, 19 and 20 are the 18-to-20 band; teen is 13 to 17. 20 left this list.
  test.each([[0], [22], [29], [31], [35], [45], [59], [61], [65], [69], [null], [undefined], [''], ['abc']])(
    'the milestone %s names no band (the host answers, the default stands)', (m) => expect(pick(m)).toBeNull());

  test.each([
    ['first birthday party', FIRST],
    ["our son's first birthday", FIRST],
    ['1st bday for my daughter', FIRST],
    ["baby's first bday at the park", FIRST],
    ['birthday party for my 3 year old', CHILD],
    ['party for my 12-year-old', CHILD],
    ['birthday for my 7 yr old', CHILD],
    ['birthday party for my 15 year old', TEEN],
    ['my 80 year old mother is having a birthday', OLDER],
    ['surprise party for my 40 year old husband', MILESTONE],
    // 12/10/2026 (owner): "kids birthday" / "adult birthday" with no age fill the band (they were left to the host).
    ['kids birthday at the pool', CHILD],
    ['adult birthday with open bar', MILESTONE],
  ])('"%s" is %s (typed without an ordinal, so the parser read no milestone)', (text, band) => expect(pick(null, text)).toBe(band));

  test('a milestone the parser read wins over the words around it', () => {
    expect(pick('80th', 'party for my 3 year old and her 80th birthday grandma')).toBe(OLDER);
  });

  test.each([
    'birthday party for my 3 year old and my 40 year old brother',
    'milestone birthday party',
    'birthday party for 25 people',
    'a 3 year anniversary party',
  ])('"%s" is left to the host: it names no one age', (text) => {
    expect(pick(null, text)).toBeNull();
  });

  test('a playbook with no age call is never pre-filled, by milestone or by words', () => {
    expect(ageBandPickFor([{ id: 'alcohol' }], '80th', 'first birthday')).toBeNull();
  });
});
