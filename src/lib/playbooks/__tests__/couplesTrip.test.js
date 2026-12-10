// ─── COUPLES TRIP: EVERY NUMBER IS A SOURCE'S, AND NO GROUP STEP IS HERE ─────
//
// Written 12/10/2026 with data/couplesTrip.js (owner approval 12/10/2026: no
// made-up checklists, numbers or timings). Four things are held here:
//
//   1. every source the playbook cites resolves through resolveGroundingSource;
//   2. every timing is pinned to the source that gives it: the milestone's
//      offset, the number in the host's step, and the registered claim text that
//      holds the same number (a source edited or a number retyped fails here);
//   3. where sources disagree the step shows both ends and picks neither;
//   4. the Group Trip steps that are not steps for two people are absent, and no
//      cost band, purchase or per-person figure exists.
import couplesTrip from '../data/couplesTrip';
import groupTrip from '../data/groupTrip';
import { ALL_PLAYBOOKS, choiceShown, getPlaybook } from '../index';
import { resolveGroundingSource } from '../../knowledge/groundingSources';

const claimOf = (id) => String((resolveGroundingSource(id) || {}).claim || '');
const task = (id) => couplesTrip.tasks.find((t) => t.id === id);
const milestone = (id) => couplesTrip.milestones.find((m) => m.id === id);
const hostText = (pb) => JSON.stringify({ ...pb, knowledge: undefined });

// An event with some answers; every other call keeps its default.
const ev = (picks = {}) => ({ id: 'ct1', type: 'Couples Trip', date: '2027-06-10', foodChoices: picks, guestEstimate: 2 });
const shownTasks = (picks) => couplesTrip.tasks.filter((t) => choiceShown(ev(picks), t.whenChoice)).map((t) => t.id);
const shownRisks = (picks) => couplesTrip.risks.filter((r) => choiceShown(ev(picks), r.whenChoice)).map((r) => r.id);
const shownMilestones = (picks) => couplesTrip.milestones.filter((m) => choiceShown(ev(picks), m.whenChoice)).map((m) => m.id);

describe('the playbook is registered and shaped like its sibling', () => {
  test('Couples Trip is in ALL_PLAYBOOKS and resolves by its name', () => {
    expect(ALL_PLAYBOOKS).toContain(couplesTrip);
    expect(getPlaybook('Couples Trip')).toBe(couplesTrip);
    expect(couplesTrip.family).toBe('travel_led');
    expect(couplesTrip.version).toBe('1.0.0');
    expect(couplesTrip.vegMainVegan).toBeTruthy();
    expect(couplesTrip.timeAnchor).toEqual({ means: 'arrival' });
    expect(couplesTrip.heartMoments.length).toBeGreaterThan(0);
  });
  test('it authors no `lodging` decision (the destination toolkit owns lodging)', () => {
    expect(couplesTrip.decisions.map((d) => d.id)).not.toContain('lodging');
  });
  test('the budget call defaults to deciding it together first', () => {
    const b = couplesTrip.decisions.find((d) => d.id === 'budget');
    expect(b.default).toBe('Decide the budget together first');
    expect(b.options).toContain(b.default);
  });
});

describe('every cited source is registered', () => {
  test('knowledge.sources all resolve, and each has a claim', () => {
    const missing = couplesTrip.knowledge.sources.filter((id) => !resolveGroundingSource(id));
    expect(missing).toEqual([]);
    expect(couplesTrip.knowledge.sources.filter((id) => !claimOf(id))).toEqual([]);
  });
  test('every source id named in the file resolves (no id cited only in a comment or a note)', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../data/couplesTrip.js'), 'utf8');
    const ids = new Set(src.match(/'[a-z][a-z0-9]*(?:-[a-z0-9]+)+'/g).map((s) => s.slice(1, -1)));
    // an id is a registered one iff it resolves; kebab strings that are not ids
    // (milestone ids use underscores) are the only other kind, so keep the ones
    // that look like a source (end in a year, or contain a known publisher).
    const sourceLike = [...ids].filter((i) => /-(?:20\d\d|couples|surprise|step|tiers|rebooking|faq|age65|older-adults|pregnant-travelers|yellowbook-insurance-2026)|^(?:vacasa|usagov|cdc|acog|etias|dot|tsa|airbnb)/.test(i));
    const unresolved = sourceLike.filter((i) => !resolveGroundingSource(i));
    expect(unresolved).toEqual([]);
  });
  test('the decisions\' timing provenance is grounded in a registered timing source', () => {
    for (const d of couplesTrip.decisions) {
      expect(d.timingProvenance.sources.every((s) => !!resolveGroundingSource(s))).toBe(true);
      expect(d.timingProvenance.tier).toBe('researched');
    }
  });
});

// [milestone id, offset, task ids that carry it, [[source id, claim text that must hold the number]]]
const PINS = [
  ['cp_plan', 180, ['t_budget'], [['avantstay-anniversary-2026', /6 months before/]]],
  ['cp_stay', 180, ['t_book_stay'], [['avantstay-anniversary-2026', /three to six months/], ['kayak-hotels-2026', /within a week of your stay/]]],
  ['cp_cruise', 183, ['t_cruise_book'], [['cruisecritic-how-to-book-2026', /six to 12 months/], ['cr-cruise-2026', /six to 12 months/], ['cruisecritic-by-destination-2026', /at least six months/]]],
  // squaremouth-preex-2026 gives the pre-existing condition WAIVER window; only NerdWallet gives the CFAR window.
  ['cp_insure', 180, ['t_insure_windows'], [['nerdwallet-cfar-2026', /10 to 21 days/], ['squaremouth-preex-2026', /14-21 days/]]],
  ['cp_ge', 183, ['t_global_entry'], [['cbp-global-entry-2026', /4-6 months/], ['cbp-global-entry-2026', /within two weeks/], ['cbp-global-entry-2026', /12 months/]]],
  ['cp_experiences', 90, ['t_reserve'], [['avantstay-anniversary-2026', /3 months before/]]],
  ['cp_passport', 70, ['t_passport_time'], [['statedept-passport-processing-2026', /4-6 weeks/], ['statedept-passport-processing-2026', /2-3 weeks/], ['statedept-passport-processing-2026', /up to 2 weeks/], ['statedept-passport-processing-2026', /14 calendar days/]]],
  ['cp_flights', 57, ['t_flights_home', 't_flights_abroad'], [['google-flights-2026', /22-57 days/], ['google-flights-2026', /50-133 days/], ['expedia-airhacks-2026', /15-30 days/], ['expedia-airhacks-2026', /8-15 days/], ['kayak-flights-2026', /21-30 days/], ['kayak-flights-2026', /1-2 weeks/]]],
  ['cp_older', 56, ['t_older_doctor'], [['statedept-age65', /6 to 8 weeks/], ['cdc-older-adults', /4-6 weeks/]]],
  ['cp_baby', 42, ['t_baby_checkup'], [['acog-travel-pregnancy', /4 to 6 weeks/]]],
  ['cp_itinerary', 30, ['t_itinerary'], [['avantstay-anniversary-2026', /1 month before/]]],
  ['cp_docs', 7, ['t_documents'], [['avantstay-anniversary-2026', /1 week before/]]],
  ['cp_tsacares', 3, ['t_tsa_cares'], [['tsa-cares-passenger-support', /72-hours/]]],
];

describe('every timing is pinned to the source that gives it', () => {
  test.each(PINS)('%s is %i days out', (id, offset, taskIds, sources) => {
    expect(milestone(id).offsetDays).toBe(offset);
    // the steps under it say the same day
    for (const t of taskIds) expect(task(t).when).toBe(`T-${offset}d`);
    // and each source still says the number this step shows
    for (const [sid, re] of sources) expect({ id: sid, claim: claimOf(sid) }).toEqual({ id: sid, claim: expect.stringMatching(re) });
  });
  test('the decisions are all dated by the one couples lead time, and say so', () => {
    for (const d of couplesTrip.decisions) {
      expect(d.when).toBe('T-180d');
      expect(d.timingProvenance.sources).toEqual(['avantstay-anniversary-2026']);
    }
    expect(couplesTrip.meta.leadTimeDays).toBe(180);
  });
  test('no milestone has an offset no row above pins', () => {
    const pinned = new Set([...PINS.map((p) => p[0]), 'event']);
    expect(couplesTrip.milestones.map((m) => m.id).filter((id) => !pinned.has(id))).toEqual([]);
  });
});

describe('where sources disagree, the step shows both ends', () => {
  const label = (id) => task(id).label;
  test('flights: three domestic ranges, and the international ones', () => {
    expect(label('t_flights_home')).toMatch(/22 to 57/);
    expect(label('t_flights_home')).toMatch(/15 to 30/);
    expect(label('t_flights_home')).toMatch(/21 to 30/);
    expect(label('t_flights_abroad')).toMatch(/50 to 133/);
    expect(label('t_flights_abroad')).toMatch(/8 to 15/);
    expect(label('t_flights_abroad')).toMatch(/1 to 2 weeks/);
  });
  test('passport validity: 6 months and 3 months, both named', () => {
    expect(label('t_passport_valid')).toMatch(/6 months beyond your trip/);
    expect(label('t_passport_valid')).toMatch(/3 months beyond your planned departure/);
  });
  test('hotels: book early and book within a week, both named', () => {
    expect(label('t_book_stay')).toMatch(/three to six months/);
    expect(label('t_book_stay')).toMatch(/within a week of the stay/);
  });
  test('insurance windows: 10 to 21 days and 14 to 21 days, with what each counts from', () => {
    expect(label('t_insure_windows')).toMatch(/10 to 21 days/);
    expect(label('t_insure_windows')).toMatch(/14 to 21 days of your first deposit/);
  });
  test('the older-traveler doctor visit: 4 to 6 weeks and 6 to 8 weeks', () => {
    expect(label('t_older_doctor')).toMatch(/4 to 6 weeks/);
    expect(label('t_older_doctor')).toMatch(/6 to 8 weeks/);
  });
  test('ETIAS: the State Department and the EU are both quoted', () => {
    expect(label('t_europe_entry')).toMatch(/late 2026/);
    expect(label('t_europe_entry')).toMatch(/not in operation/);
  });
  test('the TUI survey is named as UK, Spain and Italy, not the United States, wherever it is cited', () => {
    const cited = [couplesTrip.decisions.find((d) => d.id === 'budget').why, couplesTrip.risks.find((r) => r.id === 'r_money').mitigation];
    for (const t of cited) expect(t).toMatch(/UK, Spain and Italy \(not the United States\)/);
  });
  test('the Cancel For Any Reason price is nowhere (NerdWallet gives two figures)', () => {
    // NerdWallet's 50% to 75% is what a claim pays back, a sourced figure shown on
    // purpose; the price it quotes (about 3% or 40% of the trip) is what is absent.
    // (The 3 percent in the cruise-cabin step is the ADA cabin share, another fact.)
    expect(hostText(couplesTrip)).not.toMatch(/\b40\s?(?:%|percent)|\b3\s?%/);
  });
});

describe('a step shows only when the host\'s answers call for it', () => {
  const FLY = 'Yes, we are flying';
  const NOFLY = 'No, there are no flights on this trip';
  const OUT = 'Yes, outside the United States';
  test('flight steps only when flying', () => {
    const flightIds = ['t_flights_home', 't_flights_abroad', 't_flights_refund', 't_flights_id', 't_flights_help', 't_tsa_cares'];
    expect(shownTasks({ flying: NOFLY }).filter((i) => flightIds.includes(i))).toEqual([]);
    expect(shownMilestones({ flying: NOFLY })).not.toContain('cp_flights');
    expect(shownTasks({ flying: FLY })).toEqual(expect.arrayContaining(['t_flights_home', 't_flights_refund', 't_flights_id']));
    // domestic and international flights are different steps
    expect(shownTasks({ flying: FLY })).not.toContain('t_flights_abroad');
    expect(shownTasks({ flying: FLY, abroad: OUT })).toContain('t_flights_abroad');
    expect(shownTasks({ flying: FLY, abroad: OUT })).not.toContain('t_flights_home');
  });
  test('passport and entry steps only when leaving the country', () => {
    const entry = ['t_passport_time', 't_passport_valid', 't_europe_entry', 't_advisory', 't_step'];
    expect(shownTasks({}).filter((i) => entry.includes(i))).toEqual([]);
    expect(shownMilestones({})).not.toContain('cp_passport');
    expect(shownTasks({ abroad: OUT })).toEqual(expect.arrayContaining(entry));
    expect(shownRisks({})).not.toContain('r_passport_late');
    expect(shownRisks({ abroad: OUT })).toContain('r_passport_late');
  });
  test('Global Entry only when flying abroad', () => {
    expect(shownTasks({ abroad: OUT, flying: NOFLY })).not.toContain('t_global_entry');
    expect(shownTasks({ abroad: OUT, flying: FLY })).toContain('t_global_entry');
    expect(shownTasks({ flying: FLY })).not.toContain('t_global_entry');
  });
  test('insurance steps only when the host wants insurance', () => {
    const ins = ['t_insure_windows', 't_insure_cfar', 't_insure_card'];
    expect(shownTasks({}).filter((i) => ins.includes(i))).toEqual(ins);
    expect(shownTasks({ insurance: 'We are skipping travel insurance' }).filter((i) => ins.includes(i))).toEqual([]);
    expect(shownMilestones({ insurance: 'We are skipping travel insurance' })).not.toContain('cp_insure');
  });
  test('surprise steps only on a surprise; the points step also needs a flight', () => {
    const sur = 'Yes, it is a surprise for one of us';
    expect(shownTasks({}).filter((i) => i.startsWith('t_surprise'))).toEqual([]);
    expect(shownTasks({ surprise: sur, flying: NOFLY }).filter((i) => i.startsWith('t_surprise'))).toEqual(['t_surprise_confirm', 't_surprise_docs']);
    expect(shownTasks({ surprise: sur, flying: FLY })).toContain('t_surprise_points');
  });
  test('accessibility steps only when someone needs them', () => {
    const acc = 'Yes, one of us needs accessibility help';
    expect(shownTasks({ flying: FLY })).not.toContain('t_tsa_cares');
    expect(shownTasks({ flying: FLY, access: acc })).toEqual(expect.arrayContaining(['t_tsa_cares', 't_flights_help']));
    expect(shownTasks({ trip_kind: 'A cruise', access: acc })).toContain('t_cruise_access');
    expect(shownTasks({ trip_kind: 'A cruise' })).not.toContain('t_cruise_access');
  });
  test('cruise, babymoon and anniversary steps only for that kind of trip', () => {
    expect(shownTasks({}).filter((i) => /^t_(cruise|baby|anniversary|allinclusive)/.test(i))).toEqual([]);
    expect(shownTasks({ trip_kind: 'A cruise' })).toEqual(expect.arrayContaining(['t_cruise_book', 't_cruise_deals', 't_cruise_extras']));
    expect(shownTasks({ trip_kind: 'A cruise' })).not.toContain('t_book_stay');
    expect(shownMilestones({ trip_kind: 'A cruise' })).toEqual(expect.arrayContaining(['cp_cruise']));
    expect(shownMilestones({ trip_kind: 'A cruise' })).not.toContain('cp_stay');
    expect(shownTasks({ trip_kind: 'A babymoon' })).toEqual(expect.arrayContaining(['t_baby_weeks', 't_baby_policy', 't_baby_checkup']));
    expect(shownTasks({ trip_kind: 'An anniversary trip' })).toContain('t_anniversary_place');
    expect(shownTasks({ trip_kind: 'An all-inclusive resort' })).toContain('t_allinclusive_entry');
  });
  test('rental checks do not show on a cruise or at an all-inclusive resort', () => {
    expect(shownTasks({})).toEqual(expect.arrayContaining(['t_cancel_policy', 't_check_listing']));
    expect(shownTasks({ trip_kind: 'A cruise' })).not.toContain('t_check_listing');
    expect(shownTasks({ trip_kind: 'An all-inclusive resort' })).not.toContain('t_check_listing');
  });
  test('older-traveler steps only when one of you is 65 or older', () => {
    expect(shownTasks({})).not.toContain('t_older_doctor');
    expect(shownTasks({ older: 'Yes, one of us is 65 or older' })).toEqual(expect.arrayContaining(['t_older_doctor', 't_older_access']));
    expect(shownRisks({ older: 'Yes, one of us is 65 or older' })).not.toContain('r_older_abroad');
    expect(shownRisks({ older: 'Yes, one of us is 65 or older', abroad: OUT })).toContain('r_older_abroad');
  });
  test('the default answers add no special-case step', () => {
    expect(shownTasks({})).toEqual(expect.not.arrayContaining(['t_passport_time', 't_surprise_confirm', 't_tsa_cares', 't_cruise_book', 't_baby_checkup', 't_older_doctor']));
  });
});

describe('the group-trip steps that are not steps for two people are absent', () => {
  // The ids of Group Trip's steps that carry the group: a date survey, a firm yes
  // and a deposit from everyone, the money plan and split, rooms, group dinners,
  // house norms, tee times, each-person-books-their-own.
  const NOT_FOR_TWO = [
    'gt_commit', 'gt_details', 'gt_balance', 'gt_norms', 'gt_golf',
    't_dates', 't_commit', 't_money', 't_deposit', 't_send_travel', 't_tee_times', 't_first_round',
    't_details', 't_rooms', 't_dinners', 't_balance', 't_tee_sheet', 't_norms',
    'money_plan', 'split_rule', 'golf', 'r_soft_yes', 'r_party', 'r_slow_round', 'r_extras',
  ];
  const ids = () => [
    ...couplesTrip.milestones, ...couplesTrip.tasks, ...couplesTrip.decisions, ...couplesTrip.risks,
  ].map((x) => x.id);
  test('none of those ids exists here', () => {
    expect(ids().filter((i) => NOT_FOR_TWO.includes(i))).toEqual([]);
  });
  test('every one of them really is a Group Trip id (the list cannot rot into nothing)', () => {
    const groupIds = new Set([...groupTrip.milestones, ...groupTrip.tasks, ...groupTrip.decisions, ...groupTrip.risks].map((x) => x.id));
    expect(NOT_FOR_TWO.filter((i) => !groupIds.has(i))).toEqual([]);
  });
  test('and the words of those steps are not in the host-facing text', () => {
    const text = hostText(couplesTrip);
    const GROUP_WORDS = [/date range/i, /three days to answer/i, /firm yes/i, /draw lots/i, /early risers/i, /house norms/i, /tee time/i, /golf/i, /group dinner/i, /everyone pays/i, /from everyone/i, /each person/i, /who sleeps where/i, /split rule/i, /how the place is split/i, /pays you back|pay them back/i];
    expect(GROUP_WORDS.filter((re) => re.test(text)).map(String)).toEqual([]);
  });
  test('the group plan is untouched: it still has every one of those steps', () => {
    expect(groupTrip.tasks.map((t) => t.id)).toEqual(expect.arrayContaining(['t_dates', 't_deposit', 't_rooms', 't_dinners', 't_tee_times']));
  });
});

describe('no cost band, no purchases, no per-person figure', () => {
  test('purchases, vendors and rentals are empty, and meta carries no cost or length', () => {
    expect(couplesTrip.purchases).toEqual([]);
    expect(couplesTrip.vendors).toEqual([]);
    expect(couplesTrip.rentalsGap).toEqual([]);
    expect(couplesTrip.meta.perGuestCost).toBeUndefined();
    expect(couplesTrip.meta.typicalDurationHours).toBeUndefined();
    expect(couplesTrip.dayOfChecklist).toEqual([]);
  });
  test('no decision carries a cost factor', () => {
    for (const d of couplesTrip.decisions) {
      expect(d.costFactors).toBeUndefined();
      expect(d.affects).toBeUndefined();
      expect(d.noCostEffect).toBe(true);
    }
  });
  test('no dollar amount, per-person or per-couple figure in the host-facing text', () => {
    const text = hostText(couplesTrip);
    expect(text).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/per[- ](?:person|couple|night|day|adult)/i);
    expect(text).not.toMatch(/\b\d[\d,]*\s*(?:dollars|USD)\b/i);
  });
  test('no default for how two people split costs', () => {
    expect(hostText(couplesTrip)).not.toMatch(/50\/50|split evenly|even split|split the cost|income/i);
  });
  test('nothing about a milestone birthday (no registered source)', () => {
    expect(hostText(couplesTrip)).not.toMatch(/milestone birthday/i);
  });
});
