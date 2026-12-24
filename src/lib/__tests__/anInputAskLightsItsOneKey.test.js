// ─── AN INPUT ASK LIGHTS ITS ONE KEY, AND EACH KEY IS DECLARED, NEVER GUESSED FROM WORDS (owner rulings 12/24/2026) ───
//
// The rule (Opus, owner-approved 12/24/2026): "Every Next step has one lit key, and it commits the answer: it names our pick or her entry, waits
// with its reason printed when it has neither, and is never a guess about a fact only she knows." Rulings: (b) an input ask's one primary is the
// lit key even while disabled until she types, the reason printed; (d) the host does not know a fact -> the lit key is "Not sure yet" with the
// question kept open.
//
// This file pins the PURE half: which count the lit key commits, which action each editor/key is declared by, and that the hold behind the
// allergies' "Not sure yet" leaves Next step and comes back on its comeback day. The drawn half (exactly ONE lit key per ask, at 390 and 1440)
// is e2e/anInputAskLightsItsOneKey.spec.mjs.
import { eventPlan } from '../../CommandCenter';
import { editorKindFor } from '../heroEditor';
import { heroAskFor, asksForTheStartTime } from '../heroAsk';
import { decisionIdentityFor } from '../selectedAction';
import { holdPatch, heldUntil, isHeld, litCountFor, litCountPick, countYesWords, startTimeIsGrounded, heldReceiptFor, holdComesBack, HELD_RECEIPT, HELD_IN_FOOD, HELD_LATER } from '../litPick';
import { GUEST_COUNT_DECISION, ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { startTimeReading } from '../startTimeFieldsToPersist';
import { clock24, clockShort } from '../clock';
import { VENUE_HOLD_ID, venueParked } from '../venuePark';
import { asksForTheVenue } from '../heroAsk';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ROSTER = (yes, maybe) => [...Array(yes)].map((_, i) => g(i + 1, 'Yes')).concat([...Array(maybe)].map((_, i) => g(yes + i + 1, 'Maybe')));
// The plan the hero-honesty kit calls COOKOUT_CALM, every question answered: each seed opens exactly ONE ask.
const QUIET = { id: 'in-quiet', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2027-01-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', guests: ROSTER(0, 8),
  vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
const SEED = {
  start: { ...QUIET, startTime: '', startTimeSource: '' },
  headcount: { ...QUIET, guests: [], guestEstimate: 0, guestMode: 'count' },
  final: { ...QUIET, date: '2026-12-17' },
  finalYes: { ...QUIET, date: '2026-12-17', guests: ROSTER(5, 3) },
  catering: { ...QUIET, date: '2027-01-03', catererCount: 30, guests: ROSTER(8, 0), vendors: [{ id: 'v1', name: 'Test Caterer', category: 'Catering', status: 'Booked', email: 'v1@example.com', coiStatus: 'n/a' }] },
  allergy: { ...QUIET, dietaryNoted: false, allergiesNoted: false },
  allergyCount: { ...QUIET, dietaryNoted: false, allergiesNoted: false, guestMode: 'count', guestCount: 8, guests: [] },
  kind: { ...QUIET, venue: '', venueAddress: '', venueConfirmed: false, venueKind: undefined },
};
const TODAY = '2026-12-14T12:00:00';
const at = (iso) => jest.setSystemTime(new Date(iso));
const heroOf = (ev) => (eventPlan(ev).nextActions || [])[0] || null;
beforeEach(() => { jest.useFakeTimers('modern'); at(TODAY); });
afterEach(() => { jest.useRealTimers(); });

describe('the count a count ask lights is one reader: the confirmed yeses, else the number planned around', () => {
  test('yeses win, planned is the fallback, nothing is none', () => {
    expect(litCountFor(5, 8)).toBe('yes');
    expect(litCountFor(5, 5)).toBe('yes');
    expect(litCountFor(0, 8)).toBe('planned');
    expect(litCountFor(0, 0)).toBeNull();
    // the planned number lights only when it is HERS; the app's own typical lights the safe key
    expect(litCountFor(0, 8, false)).toBe('list');
    expect(litCountFor(5, 8, false)).toBe('yes');
    expect(litCountFor(0, 0, false)).toBeNull();
    expect(litCountFor(undefined, undefined)).toBeNull();
  });
});

describe('"Confirm final guest count" on a roster is locked, declared by its decision record; no other guests ask moves', () => {
  test('the record is declared by the producer, not read off the title', () => {
    const a = heroOf(SEED.final);
    expect(decisionIdentityFor(a).decisionId).toBe(GUEST_COUNT_DECISION);
    expect(a.id).toBe('decision:' + GUEST_COUNT_DECISION);
  });
  test('a roster locks it (yeses, planned); a headcount event keeps the stepper', () => {
    expect(editorKindFor(heroOf(SEED.final), SEED.final)).toBe('lockcount');
    expect(editorKindFor(heroOf(SEED.finalYes), SEED.finalYes)).toBe('lockcount');
    const countMode = { ...SEED.final, guestMode: 'count', guestCount: undefined };
    expect(decisionIdentityFor(heroOf(countMode)).decisionId).toBe(GUEST_COUNT_DECISION);
    expect(editorKindFor(heroOf(countMode), countMode)).toBe('guests');
  });
  test('the other guests asks are unchanged: the headcount stepper, the seating and nudge raises have none', () => {
    const roster0 = { ...SEED.headcount, guestMode: 'list' };
    for (const ev of [SEED.headcount, roster0]) {
      const a = heroOf(ev);
      expect(a.askKind).toBe('guests');
      expect(editorKindFor(a, ev)).toBe('guests');
    }
    // the same list-mode event, any guests ask that is not the final count: the editor is what it was
    const seats = { id: 'x', domain: 'guests', surface: 'seating' };
    const nudge = { id: 'y', domain: 'guests', route: { focusField: 'rsvp-nudge' } };
    const entry = { id: 'z', domain: 'guests', route: { focusField: 'guests-entry' } };
    expect(editorKindFor(seats, SEED.final)).toBeNull();
    expect(editorKindFor(nudge, SEED.final)).toBeNull();
    expect(editorKindFor(entry, SEED.final)).toBe('guests');
  });
  test('the catering-count raise keeps its own editor', () => {
    expect(editorKindFor(heroOf(SEED.catering), SEED.catering)).toBe('count');
  });
});

describe('the start-time ask is declared, so the hero shows only the hour', () => {
  test('only the item that declares start-time asks for it', () => {
    expect(asksForTheStartTime(heroOf(SEED.start))).toBe(true);
    for (const k of ['headcount', 'final', 'catering', 'allergy', 'kind']) expect(asksForTheStartTime(heroOf(SEED[k]))).toBe(false);
    expect(asksForTheStartTime(null)).toBe(false);
    expect(heroAskFor(heroOf(SEED.start), SEED.start)).toBe('Confirm the start time.');
  });
  test('it reads the declaration, never the words: the same words with no declaration are not the ask, a declaration with other words is', () => {
    const a = heroOf(SEED.start);
    expect(asksForTheStartTime({ ...a, askKind: undefined })).toBe(false);
    expect(asksForTheStartTime({ ...a, title: 'Something else entirely.' })).toBe(true);
  });
});

describe('the allergies hold: a "Not sure yet" on the call\u2019s own identity leaves Next step and comes back on its day', () => {
  const ASK = /food allergy/i;
  test.each(['allergy', 'allergyCount'])('%s: the hero ask is the allergies, edited by the allergy editor, with a declared identity', (k) => {
    const a = heroOf(SEED[k]);
    expect(heroAskFor(a, SEED[k])).toMatch(ASK);
    expect(editorKindFor(a, SEED[k])).toBe('allergy');
    expect(decisionIdentityFor(a)).toMatchObject({ decisionId: expect.any(String) });
  });
  test.each(['allergy', 'allergyCount'])('%s: the hold leaves Next step, is not an answer, and returns on its comeback day', (k) => {
    const ev = SEED[k];
    const id = decisionIdentityFor(heroOf(ev)).decisionId;
    const held = { ...ev, ...holdPatch(ev, id, true) };
    const until = heldUntil(held, id);
    expect(until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // leaves
    expect(isHeld(held, id)).toBe(true);
    const away = eventPlan(held).nextActions || [];
    expect(away.some((x) => ASK.test(heroAskFor(x, held)))).toBe(false);
    expect(eventPlan(held).held.map((x) => x.id)).toContain('decision:' + id);
    // not an answer: nothing was written where an answer lives, and the plan still counts the allergies open
    expect(held.foodChoices).toEqual(ev.foodChoices);
    expect(held.allergiesNoted).toBe(false);
    // the day before it is still away; on the day it is back
    at(until + 'T12:00:00'); at(new Date(new Date(until + 'T12:00:00').getTime() - 864e5).toISOString());
    expect((eventPlan(held).nextActions || []).some((x) => ASK.test(heroAskFor(x, held)))).toBe(false);
    at(until + 'T12:00:00');
    expect(isHeld(held, id)).toBe(false);
    expect((eventPlan(held).nextActions || []).some((x) => ASK.test(heroAskFor(x, held)))).toBe(true);
  });
  test('an answer outranks the hold (the nobody key after a hold answers it)', () => {
    const ev = SEED.allergy; const id = decisionIdentityFor(heroOf(ev)).decisionId;
    const both = { ...ev, ...holdPatch(ev, id, true), allergiesNoted: true, dietaryNoted: true };
    expect((eventPlan(both).nextActions || []).some((x) => ASK.test(heroAskFor(x, both)))).toBe(false);
  });
  test('the receipt says where the held question went, by the one reader', () => {
    expect(heldReceiptFor('allergies')).toBe(HELD_RECEIPT);
    expect(heldReceiptFor('phase:food')).toBe(HELD_IN_FOOD);
    expect(heldReceiptFor('blocker:venue')).toBe(HELD_LATER);
  });
});

// THE CLASS: every plan type, near and far, whose hero is the allergies' editor. Each one has a declared identity, and its hold takes THAT ask
// off Next step (never another, never none): a hold that left the ask standing, or took a different one with it, would show as a lit key that does nothing.
describe('every plan type whose hero is the allergy editor can hold it', () => {
  const types = Object.keys(ALL_PLAYBOOKS || {}).length ? Object.values(ALL_PLAYBOOKS).map((p) => p.type) : [];
  const seen = [];
  test.each([3, 12, 40])('T-%i', (days) => {
    for (const type of types) {
      const date = new Date(new Date(TODAY).getTime() + days * 864e5).toISOString().slice(0, 10);
      const ev = { ...QUIET, id: 'cls-' + type, type, date, dietaryNoted: false, allergiesNoted: false, foodChoices: {}, guests: ROSTER(4, 4), guestEstimate: 8 };
      let a; try { a = heroOf(ev); } catch (e) { throw new Error(type + ': ' + e.message); }
      if (!a || editorKindFor(a, ev) !== 'allergy') continue;
      seen.push(type + '@' + days);
      const idn = decisionIdentityFor(a);
      expect({ type, identity: !!idn }).toEqual({ type, identity: true });
      const held = { ...ev, ...holdPatch(ev, idn.decisionId, true) };
      const next = eventPlan(held).nextActions || [];
      expect({ type, stillThere: next.some((x) => x && x.id === a.id) }).toEqual({ type, stillThere: false });
    }
  });
  test('the census reached the allergy hero at least once', () => { expect(seen.length).toBeGreaterThan(0); });
});

describe('the kind of place: "Not sure yet" is a DATED hold on the venue\u2019s declared identity, never a park (Opus review 12/24/2026)', () => {
  const venueAsk = (ev) => (eventPlan(ev).nextActions || []).some((x) => asksForTheVenue(x));
  const KINDS = { 'the kind is unanswered': SEED.kind, 'the kind is answered, the place is not (the location rung)': { ...SEED.kind, venueKind: 'venue' } };
  test.each(Object.keys(KINDS))('%s: both venue asks carry the one declared identity', (k) => {
    const a = (eventPlan(KINDS[k]).nextActions || []).find((x) => asksForTheVenue(x));
    expect(a).toBeTruthy();
    expect(decisionIdentityFor(a).decisionId).toBe(VENUE_HOLD_ID);
  });
  test.each(Object.keys(KINDS))('%s: the hold takes the ask away until its comeback day, writes no park, and the ask is back on that day', (k) => {
    const ev = KINDS[k];
    const held = { ...ev, ...holdPatch(ev, VENUE_HOLD_ID, true) };
    const until = heldUntil(held, VENUE_HOLD_ID);
    expect(until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(venueAsk(held)).toBe(false);
    expect(venueParked(held)).toBe(false);
    expect(held.decisionBlockerStatus).toBeUndefined();
    at(new Date(new Date(until + 'T12:00:00').getTime() - 864e5).toISOString());
    expect(venueAsk(held)).toBe(false);
    at(until + 'T12:00:00');
    expect(venueAsk(held)).toBe(true);
  });
  test('its receipt says it will be asked again', () => { expect(heldReceiptFor(VENUE_HOLD_ID)).toBe(HELD_LATER); });
});

describe('a hold that would come back on or after the event day is not offered (it would hide the call for good)', () => {
  const dayOut = (n) => { const d = new Date('2026-12-14T12:00:00'); d.setDate(d.getDate() + n); const two = (x) => String(x).padStart(2, '0'); return { ...SEED.allergy, date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` }; }; // the LOCAL date: toISOString is UTC and slips a day east of UTC+12 (Pacific/Kiritimati), turning "2 days out" into 1
  test.each([[1, false], [2, true], [3, true], [12, true]])('%i days out: a hold comes back in time = %s', (n, ok) => {
    expect(holdComesBack(dayOut(n))).toBe(ok);
  });
  test('an event with no date has no such limit', () => { expect(holdComesBack({ ...SEED.allergy, date: '' })).toBe(true); });
});

describe('round 3 (Opus review 12/24/2026): a number or time the app wrote itself is never the lit guess', () => {
  test('litCountPick: the covered number lights only when guests replied or it is hers; else the planned number if hers, else the list', () => {
    expect(litCountPick(5, 8, { replied: true, hers: false })).toBe('yes');
    expect(litCountPick(5, 8, { replied: false, hers: true })).toBe('yes');
    expect(litCountPick(8, 8, { replied: false, hers: false })).toBe('list');   // headcount mode on our own typical: not "your count"
    expect(litCountPick(0, 8, { replied: false, hers: false })).toBe('list');   // list mode, no yeses, typical count: the old reader lit nothing here
    expect(litCountPick(0, 8, { replied: false, hers: true })).toBe('planned');
    expect(litCountPick(0, 0, { replied: false, hers: true })).toBe(null);
  });
  test('countYesWords says what the covered number is', () => {
    expect(countYesWords({ replied: true, hers: false })).toBe('confirmed yeses');
    expect(countYesWords({ replied: false, hers: true })).toBe('your count');
    expect(countYesWords({ replied: false, hers: false })).toBe('as planned');
  });
  test('startTimeIsGrounded: a real sunset or her own bucket is grounded; the rule of thumb (and nothing) is not', () => {
    for (const b of ['daylight', 'daylight-in-bucket', 'bucket']) expect(startTimeIsGrounded({ startTimeBasis: b })).toBe(true);
    for (const b of ['rule-of-thumb', undefined, null, '']) expect(startTimeIsGrounded({ startTimeBasis: b })).toBe(false);
    expect(startTimeIsGrounded(undefined)).toBe(false);
  });
  // The allergy ask's "no guess lit within a day" path (shell: holdId && !canHold) IS reachable (Opus review round 3, measured): a plan whose shopping is all bought, with the roster in, has the
  // allergy editor as its hero at T-1, and a hold would come back after the event. The census marks every food line bought (foodGot) so the buy ask stands down.
  const allBought = (ev) => { const fp = playbookFoodPlan(ev) || {}; const got = {}; for (const x of (fp.list || [])) if (x && x.id) got[x.id] = true; return { ...ev, foodGot: got }; };
  test('T-1: with the shopping bought and the roster in, the allergy editor is the hero and no hold can come back (the waiting allergy key stands there)', () => {
    const ev = allBought({ ...SEED.allergy, date: '2026-12-15', guests: ROSTER(8, 0) });
    const a = heroOf(ev);
    expect(a && editorKindFor(a, ev)).toBe('allergy');
    expect(holdComesBack(ev, a.leadDays)).toBe(false);
  });
  test('T-3 on the same plan: a hold can come back, so the hold key stands instead', () => {
    const ev = allBought({ ...SEED.allergy, date: '2026-12-17', guests: ROSTER(8, 0) });
    const a = heroOf(ev);
    expect(a && editorKindFor(a, ev)).toBe('allergy');
    expect(holdComesBack(ev, a.leadDays)).toBe(true);
  });
  test('a time SHE said ("cookout at 5", an hour only) is read by the one reader and is hers', () => {
    const said = { ...QUIET, startTime: '5:00 PM', startTimeSource: 'derived', startTimeBasis: 'said-hour-only' };
    expect(startTimeReading(said)).toBeTruthy();
    expect(startTimeReading({ ...said, startTimeBasis: 'rule-of-thumb' })).toBeNull();
  });
  test('clock24: the time field shows "5:00 PM" (the stored shape of a sentence) as 17:00, and never blank for a readable time', () => {
    expect(clock24('5:00 PM')).toBe('17:00'); expect(clock24('11:15 AM')).toBe('11:15'); expect(clock24('17:30')).toBe('17:30'); expect(clock24('12:00 AM')).toBe('00:00');
    expect(clock24('')).toBe(''); expect(clock24('soon')).toBe('');
  });
  test('clockShort: the rail and the date page read "5:30 PM" and "17:30" alike (the digits alone read the first as 5:30 AM)', () => {
    expect(clockShort('5:30 PM')).toBe('5:30 PM'); expect(clockShort('17:30')).toBe('5:30 PM'); expect(clockShort('15:00')).toBe('3 PM'); expect(clockShort('9:00 AM')).toBe('9 AM'); expect(clockShort('')).toBe('');
  });
});
