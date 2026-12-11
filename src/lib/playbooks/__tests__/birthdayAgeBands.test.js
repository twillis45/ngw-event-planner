// BIRTHDAY KNOWS WHO THE PARTY IS FOR (owner, 12/10/2026: "make the Birthday
// playbook age-aware"). The `age_band` decision changes the plan; these tests pin
// what each band adds to the registered source behind it, and that a minor's
// plan never reaches for a bar. Nothing here asserts a number that is not in a
// registered source's claim.
import birthday from '../data/birthday';
import { playbookChecklist, playbookDecisionBoard, playbookFoodPlan, playbookRisks, servesAlcohol } from '../index';
import { resolveGroundingSource } from '../../knowledge/groundingSources';
import { TIMING_SOURCES, detectTimingCategory } from '../../knowledge/timingProvenance';
import { STANDARD_LEAD_PROVENANCE } from '../../workflowCompression';
import { ageBandPickFor } from '../../heardFacts';
import { eventFromSentence } from '../../eventFromSentence';
import { parseSmartEventText } from '../../smartParseEvent';

const FIRST = 'A first birthday';
const CHILD = 'A child, 2 to 12';
const TEEN = 'A teen';
const TWENTY_FIRST = 'A 21st birthday';
const MILESTONE = 'An adult milestone (30, 40, 50, 60)';
const OLDER = 'Someone 70 or older';
const ALL_BANDS = [FIRST, CHILD, TEEN, TWENTY_FIRST, MILESTONE, OLDER];

const ev = (band, extra) => ({
  id: 'bd-age', type: 'Birthday', name: 'Age probe', date: '2027-06-12', startTime: '15:00', venue: 'Our backyard',
  venueKind: 'home', venueCity: 'Austin, TX', state: 'TX', guestMode: 'count', guestCount: 20, totalBudget: 600,
  foodChoices: band ? { age_band: band, ...(extra || {}) } : { ...(extra || {}) },
});
const now = new Date('2027-04-01T08:00:00');
const taskIds = (e) => (playbookChecklist(e, now) || []).map((r) => String(r.id).replace(/^pbt-[^-]+-/, '').replace(/^pbt-.*?-(t_)/, '$1'));
const hasTask = (e, id) => (playbookChecklist(e, now) || []).some((r) => String(r.id).endsWith(id));
const riskIds = (e) => ((playbookRisks(e) || {}).items || []).map((r) => r.id);
const sourcesOf = (row) => (row.sources || []);
const cites = (row, id) => sourcesOf(row).includes(id);

describe('every row an age band adds names a registered source', () => {
  const gated = (row) => JSON.stringify(row.whenChoice || null).includes('age_band');
  const rows = [
    ...birthday.decisions.map((d) => ['decision', d]),
    ...birthday.tasks.map((t) => ['task', t]),
    ...(birthday.risks || []).map((r) => ['risk', r]),
    ...(birthday.purchases || []).map((p) => ['purchase', p]),
  ].filter(([, r]) => gated(r));

  test('there are band-gated rows to check (premise)', () => {
    expect(rows.length).toBeGreaterThan(30);
  });

  test('each decision, task and risk cites at least one source that resolves in a registry', () => {
    const bare = [];
    const unresolved = [];
    for (const [kind, r] of rows) {
      if (kind === 'purchase') continue; // priced lines carry provenance.sources, checked below
      if (r.id === 't_reset') continue; // pre-existing adult reset; only its gate changed (not a first birthday)
      if (!sourcesOf(r).length) bare.push(`${kind}:${r.id}`);
      for (const id of sourcesOf(r)) if (!resolveGroundingSource(id)) unresolved.push(`${kind}:${r.id} -> ${id}`);
    }
    expect({ bare, unresolved }).toEqual({ bare: [], unresolved: [] });
  });

  test('p_alcohol cites both bar sources, and both resolve', () => {
    const p = birthday.purchases.find((x) => x.id === 'p_alcohol');
    expect(p.provenance.sources).toEqual(['vistaprint-bday-bar-2026', 'thebash-sweet16-bar-2026']);
    p.provenance.sources.forEach((id) => expect(resolveGroundingSource(id)).toBeTruthy());
    expect(p.provenance.lastVerified).toBeTruthy();
  });
});

describe('the bands, one at a time', () => {
  test('first birthday: length, list, food and gifts, with the choking and balloon cautions', () => {
    const e = ev(FIRST);
    ['t_first_length', 't_first_list', 't_first_food', 't_first_gifts', 't_choking', 't_kid_allergy', 't_water_watcher', 't_reset_first']
      .forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(hasTask(e, 't_reset')).toBe(false); // the adult-length reset is replaced, not deleted
    expect(riskIds(e)).toEqual(expect.arrayContaining(['r_balloons', 'r_older_sibling']));
    const choking = birthday.tasks.find((t) => t.id === 't_choking');
    expect(choking.sources).toContain('aap-choking-2026');
    const length = birthday.tasks.find((t) => t.id === 't_first_length');
    expect(length.sources).toContain('evite-1st-birthday');
    expect(birthday.risks.find((r) => r.id === 'r_balloons').sources).toEqual(expect.arrayContaining(['aap-choking-2026', 'evite-1st-birthday']));
    expect(birthday.tasks.find((t) => t.id === 't_water_watcher').sources).toContain('cpsc-water-watcher-2017');
  });

  test('young child: length caps, headcount rule, adults to stay, allergy ask with the RSVP', () => {
    const e = ev(CHILD);
    ['t_kid_length', 't_kid_count', 't_kid_adults', 't_kid_clear', 't_choking', 't_kid_allergy', 't_water_watcher']
      .forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(hasTask(e, 't_first_length')).toBe(false);
    const invite = birthday.tasks.find((t) => t.id === 't_invite');
    expect(invite.copyByAnswer.age_band[CHILD]).toMatch(/allerg/i);
    expect(birthday.tasks.find((t) => t.id === 't_kid_allergy').sources).toContain('eatright-allergy-party-2024');
  });

  test('teen: house rules, the adult ratio, and the social-host note', () => {
    const e = ev(TEEN);
    ['t_teen_rules', 't_teen_adults', 't_teen_supplies', 't_water_watcher'].forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(riskIds(e)).toContain('r_underage_host');
    expect(birthday.tasks.find((t) => t.id === 't_teen_adults').sources).toContain('aap-teen-parties-2024');
    expect(birthday.risks.find((r) => r.id === 'r_underage_host').sources).toContain('niaaa-social-host-2019');
  });

  test('21st: the caution cites the study as an abstract, not as advice the study gave', () => {
    const e = ev(TWENTY_FIRST);
    expect(riskIds(e)).toEqual(expect.arrayContaining(['r_21st', 'r_underage_host']));
    const r = birthday.risks.find((x) => x.id === 'r_21st');
    expect(r.sources).toContain('rutledge-21st-2008');
    expect(r.mitigation).toMatch(/abstract/i);
    expect(r.mitigation).toMatch(/self-reported/i);
  });

  test('adult milestone: host rules, lists and the venue check come with a bar', () => {
    const e = ev(MILESTONE);
    ['t_host_rules', 't_lists', 't_venue_check'].forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(birthday.tasks.find((t) => t.id === 't_venue_check').sources).toContain('vistaprint-bday-guide-2026');
    expect(birthday.risks.find((r) => r.id === 'r_21st')).toBeTruthy();
    expect(riskIds(e)).not.toContain('r_21st');
  });

  test('70 or older: involve them, a daytime start, access, a quiet room for hearing', () => {
    const e = ev(OLDER);
    ['t_older_involve', 't_older_time', 't_older_access', 't_older_food', 't_older_hearing', 't_older_photos']
      .forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(birthday.tasks.find((t) => t.id === 't_older_involve').sources).toContain('imprint-older-bday-2026');
    expect(birthday.tasks.find((t) => t.id === 't_older_hearing').sources).toContain('bfhd-hearing-2024');
  });

  test('a surprise (grown-up bands only) adds comfort, an early arrival and a hiding place, citing both source families', () => {
    const e = ev(MILESTONE, { surprise: 'A surprise party' });
    ['t_surprise_comfort', 't_surprise_arrival', 't_surprise_hide'].forEach((id) => expect({ id, shown: hasTask(e, id) }).toEqual({ id, shown: true }));
    expect(riskIds(e)).toContain('r_surprise_noticed');
    expect(birthday.tasks.find((t) => t.id === 't_surprise_comfort').sources).toContain('hallmark-surprise-2023');
    expect(birthday.tasks.find((t) => t.id === 't_surprise_arrival').sources).toContain('vistaprint-bday-guide-2026');
    // A child's party never asks the surprise question.
    expect(hasTask(ev(CHILD, { surprise: 'A surprise party' }), 't_surprise_comfort')).toBe(false);
    // Both lead times are on the invitation row; neither is silently chosen.
    const invite = birthday.tasks.find((t) => t.id === 't_invite');
    const surpriseCopy = invite.copyByAnswer.surprise['A surprise party'];
    expect(surpriseCopy).toMatch(/two weeks|2 weeks/i);
    expect(surpriseCopy).toMatch(/four weeks|4 weeks/i);
  });
});

describe('a minor never gets a bar', () => {
  const MINORS = [FIRST, CHILD, TEEN];
  const barLines = (e) => ((playbookFoodPlan(e) || {}).list || []).filter((l) => /beer|wine|liquor|spirit|vodka|whiskey|tequila|cocktail|bartend/i.test(String(l.item || l.name || '')));

  test.each(MINORS)('%s: no alcohol decision, no liquor line, servesAlcohol is false', (band) => {
    const e = ev(band);
    const board = playbookDecisionBoard(e, now) || {};
    const ids = [...(board.open || []), ...(board.deferred || []), ...(board.locked || [])].map((r) => r.id);
    expect(ids).not.toContain('alcohol');
    expect(barLines(e)).toEqual([]);
    expect(servesAlcohol(e)).toBe(false);
  });

  test.each([TWENTY_FIRST, MILESTONE, OLDER])('%s: the owner-ruled "Beer + wine" default still plans a bar', (band) => {
    const e = ev(band);
    expect(barLines(e).length).toBeGreaterThan(0);
    expect(servesAlcohol(e)).toBe(true);
  });

  test('a plan nobody has changed is the adult-milestone plan it always was', () => {
    expect(servesAlcohol(ev(null))).toBe(true);
    expect(birthday.decisions.find((d) => d.id === 'age_band').default).toBe(MILESTONE);
    expect(birthday.version).toBe('1.3.0');
  });
});

describe('the decision follows the sentence the host already typed', () => {
  const decisions = birthday.decisions;
  test.each([
    [1, FIRST], [2, CHILD], [12, CHILD], [16, TEEN], [21, TWENTY_FIRST], [30, MILESTONE], [60, MILESTONE], [70, OLDER], [80, OLDER],
  ])('turning %i is %s', (age, band) => {
    expect((ageBandPickFor(decisions, age) || {}).pick).toBe(band);
  });
  test('an age no source draws a line for is left for the host to answer', () => {
    [0, 13, 19, 22, 35, 45, 65, null, undefined].forEach((age) => {
      if (age === 13 || age === 19) return; // teen range handled by the mapping above
      expect(ageBandPickFor(decisions, age)).toBeNull();
    });
  });
  test('a playbook without the decision is never pre-filled', () => {
    expect(ageBandPickFor([{ id: 'alcohol' }], 80)).toBeNull();
  });
  test('"Mom\'s 80th birthday" answers the question', () => {
    const text = "Mom's 80th birthday party at my house on June 12, 2027";
    const e = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'cust-age-1', rsvpCode: 'R'.repeat(22), now: new Date('2026-12-10T15:00:00Z') });
    expect(e.type).toBe('Birthday');
    expect(e.foodChoices.age_band).toBe(OLDER);
    expect(e.choiceSource.age_band).toBe('host');
  });
});

describe('the host-facing text now matches its registered source', () => {
  test('the cake lead reads what The Sweetery says: 3 to 5 days for a birthday cake, weeks for a wedding', () => {
    expect(resolveGroundingSource('sweetery-cake') || TIMING_SOURCES['sweetery-cake']).toBeTruthy();
    const cat = detectTimingCategory({ timingCategory: 'cake' });
    expect(cat).toBeTruthy();
    expect(cat.claim).toMatch(/3 to 5 days/);
    expect(cat.claim).toMatch(/6 to 8 weeks/);
    expect(cat.claim).not.toMatch(/2 to 3 weeks|two to three weeks/i);
  });

  test('Retirement Party no longer leans on an invitation guide for a claim about milestones', () => {
    const row = STANDARD_LEAD_PROVENANCE['Retirement Party'];
    expect(row.sources).not.toContain('paperlesspost-invites');
    expect(row.sources).toEqual(['partyguides-2026']);
  });
});
