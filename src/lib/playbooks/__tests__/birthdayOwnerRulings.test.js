// ─── BIRTHDAY: THE OWNER'S FOUR RULINGS (12/10/2026) ──────────────────────────
// (A) 18 to 20 is an adult who does not drink: its own band, no drinks call, no
//     liquor lines, none of the teen supervision rows. (B) "kids birthday" and
//     "adult birthday" with no age fill the band, as heard; an age wins; a mixed
//     sentence stays unfilled. (C) "surprise" on an adult band fills the surprise
//     call, as heard. (D) the shared "Child safety, assign a watcher" prompt goes
//     once the host has answered an adult band.
import birthday from '../data/birthday';
import { playbookChecklist, playbookDecisionBoard, playbookFoodPlan, playbookRisks, playbookInfraPrompts, servesAlcohol } from '../index';
import { ageBandPickFor } from '../../heardFacts';
import { eventFromSentence } from '../../eventFromSentence';
import { parseSmartEventText } from '../../smartParseEvent';

const NOW = new Date('2027-04-01T08:00:00');
const opts = birthday.decisions.find((d) => d.id === 'age_band').options;
const o = (re) => opts.find((x) => re.test(x));
const FIRST = o(/first/i); const CHILD = o(/child/i); const TEEN = o(/teen/i);
const DRY = o(/18 to 20/); const TWENTY_FIRST = o(/21st/); const MILESTONE = o(/milestone/i); const OLDER = o(/70/);
const SURPRISE = 'A surprise party';
const ev = (foodChoices, extra) => ({
  id: 'e1', type: 'Birthday', name: 'x', date: '2027-06-12', startTime: '15:00', venue: 'Our backyard', venueKind: 'home',
  venueCity: 'Austin, TX', state: 'TX', guestMode: 'count', guestCount: 20, guestEstimate: 20, totalBudget: 600, foodChoices, ...extra,
});
const ids = (e) => (playbookChecklist(e, NOW) || []).map((r) => String(r.id).replace(/^pbt-e1-/, ''));
const boardIds = (e) => { const b = playbookDecisionBoard(e, NOW) || {}; return ['open', 'deferred', 'locked'].flatMap((k) => (b[k] || []).map((r) => r.id)); };
const riskIds = (e) => ((playbookRisks(e) || {}).items || []).map((r) => r.id);
const fromSentence = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'cust-b', rsvpCode: 'R'.repeat(22), now: new Date('2026-12-10T15:00:00Z') });

describe('(A) 18 to 20: an adult who does not drink', () => {
  test('the band exists, between the teen and the 21st', () => {
    expect(DRY).toBeTruthy();
    expect(opts.indexOf(DRY)).toBe(opts.indexOf(TEEN) + 1);
    expect(opts.indexOf(TWENTY_FIRST)).toBe(opts.indexOf(DRY) + 1);
  });
  test.each([[13, TEEN], [17, TEEN], [18, DRY], [19, DRY], [20, DRY], [21, TWENTY_FIRST]])('age %i reads as its band', (n, want) => {
    expect(ageBandPickFor(birthday.decisions, `${n}th`, '').pick).toBe(want);
  });
  test('no drinks call, no alcohol, no liquor lines', () => {
    const e = ev({ age_band: DRY });
    expect(boardIds(e)).not.toContain('alcohol');
    expect(servesAlcohol(e)).toBe(false);
    expect(((playbookFoodPlan(e) || {}).list || []).filter((l) => /beer|wine|liquor|spirit|mixer|garnish|cocktail|bar\b/i.test(`${l.id} ${l.item}`))).toEqual([]);
    expect(ids(e)).not.toContain('t_host_rules');
  });
  test('none of the teen supervision rows, and no water watcher for minors', () => {
    const got = ids(ev({ age_band: DRY }));
    ['t_teen_rules', 't_teen_adults', 't_teen_supplies', 't_water_watcher'].forEach((id) => expect(got).not.toContain(id));
  });
  test('it is still an adult party: surprise call, guest list and venue steps stay', () => {
    const e = ev({ age_band: DRY });
    expect(boardIds(e)).toContain('surprise');
    expect(ids(e)).toEqual(expect.arrayContaining(['t_lists', 't_venue_check']));
  });
  test('the under-21 host risk is there, in the source text and without the minors sentence', () => {
    const r = (playbookRisks(ev({ age_band: DRY })) || {}).items.find((x) => x.id === 'r_underage_host');
    expect(r).toBeTruthy();
    expect(JSON.stringify(r)).toMatch(/under 21/i);
    expect(JSON.stringify(r)).not.toMatch(/Pediatricians/);
  });
  test('the teen and 21st bands are as they were', () => {
    expect(riskIds(ev({ age_band: TEEN }))).toContain('r_underage_host');
    expect(riskIds(ev({ age_band: TWENTY_FIRST }))).toEqual(expect.arrayContaining(['r_underage_host', 'r_21st']));
    expect(ids(ev({ age_band: TEEN }))).toContain('t_teen_rules');
    expect(JSON.stringify((playbookRisks(ev({ age_band: TEEN })) || {}).items.find((x) => x.id === 'r_underage_host'))).toMatch(/Pediatricians/);
  });
  test('heard in a sentence', () => {
    ['my 18th birthday', 'Mia’s 20th birthday', 'her 19th birthday party'].forEach((t) => {
      const e = fromSentence(`${t} Saturday June 12 at home with 20 people`);
      expect([t, e.foodChoices && e.foodChoices.age_band]).toEqual([t, DRY]);
      expect(e.choiceSource.age_band).toBe('host');
    });
  });
});

describe('(B) kids birthday / adult birthday, with no age', () => {
  const pick = (text) => (ageBandPickFor(birthday.decisions, null, text) || {}).pick || null;
  test.each([['kids birthday party', CHILD], ['a kid’s party for Sam', CHILD], ['my children’s birthday', CHILD], ['adult birthday', MILESTONE], ['a grown-up birthday dinner', MILESTONE]])('%s', (t, want) => expect(pick(t)).toBe(want));
  test('an age in the sentence wins', () => {
    expect(pick('kids birthday for my 15 year old')).toBe(TEEN);
    expect(ageBandPickFor(birthday.decisions, '80th', 'adult birthday').pick).toBe(OLDER);
    expect(ageBandPickFor(birthday.decisions, '25th', 'adult birthday')).toBeNull();
  });
  test('a mixed sentence, or neither, stays unfilled', () => {
    expect(pick('a kids birthday and an adult birthday')).toBeNull();
    expect(pick('birthday party')).toBeNull();
    expect(pick('a kids party and my 3 year old and my 40 year old')).toBeNull();
  });
  test('heard in a sentence', () => {
    const e = fromSentence('Kids birthday party Saturday June 12 at home with 12 kids');
    expect(e.foodChoices.age_band).toBe(CHILD);
    expect(e.choiceSource.age_band).toBe('host');
  });
});

describe('(C) surprise on an adult band', () => {
  test.each([['Dad’s 70th surprise birthday Saturday June 12 at home', OLDER], ['surprise 50th birthday party June 12 at home', MILESTONE], ['surprise 21st birthday June 12 at home', TWENTY_FIRST], ['surprise 19th birthday June 12 at home', DRY]])('%s', (t, band) => {
    const e = fromSentence(t);
    expect(e.type).toBe('Birthday');
    expect(e.foodChoices.age_band).toBe(band);
    expect(e.foodChoices.surprise).toBe(SURPRISE);
    expect(e.choiceSource.surprise).toBe('host');
  });
  test('not for a minor band, nor with no band heard, nor with no "surprise"', () => {
    expect((fromSentence('surprise 8th birthday for Mia June 12 at home').foodChoices || {}).surprise).toBeUndefined();
    expect((fromSentence('surprise 15th birthday June 12 at home').foodChoices || {}).surprise).toBeUndefined();
    expect((fromSentence('surprise birthday for Mom June 12 at home').foodChoices || {}).surprise).toBeUndefined();
    expect((fromSentence('Dad’s 70th birthday June 12 at home').foodChoices || {}).surprise).toBeUndefined();
  });
  test('Retirement Party is not touched', () => {
    const e = fromSentence('surprise retirement party for Dad June 12 at home');
    expect(e.type).toBe('Retirement Party');
    expect((e.foodChoices || {}).surprise).toBeUndefined();
  });
});

describe('(D) the shared "Child safety" prompt', () => {
  const has = (e) => ((playbookInfraPrompts(e) || {}).prompts || []).some((p) => p.key === 'child');
  test('kept while the band is unanswered, and for a first birthday, a child, a teen', () => {
    [undefined, FIRST, CHILD, TEEN].forEach((b) => expect([b, has(ev(b ? { age_band: b } : {}))]).toEqual([b, true]));
  });
  test('gone once an adult band is answered', () => {
    [DRY, TWENTY_FIRST, MILESTONE, OLDER].forEach((b) => expect([b, has(ev({ age_band: b }))]).toEqual([b, false]));
  });
  test('no other type changes', () => {
    const bbq = { id: 'e2', type: 'Backyard BBQ', name: 'x', date: '2027-06-12', guestCount: 20, foodChoices: {} };
    expect(has(bbq)).toBe(true);
    expect(has({ ...bbq, foodChoices: { age_band: MILESTONE } })).toBe(true);
  });
});
