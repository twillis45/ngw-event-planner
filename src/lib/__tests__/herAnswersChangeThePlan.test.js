// Wave 3 batch 6, "Her answers do not change the plan" (owner, CHECKS-batch6).
// Each block is a sweep over every playbook, so a twin cannot hide.
import * as pb from '../playbooks/index';
import * as drafts from '../doItForMe';
import { buildVendorPlan } from '../vendorPlan';
import { eventFromSentence } from '../eventFromSentence';
import { parseSmartEventText } from '../smartParseEvent';

const NOW = new Date('2026-12-30T12:00:00');
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const ev = (type, more = {}) => ({ id: 'e', type, name: type, recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count', date: '2027-06-12', startTime: '15:00', foodChoices: {}, guests: [], vendors: [], tasks: [], venue: 'Home', venueKind: 'home', venueCity: 'Denver', venueState: 'CO', ...more });
const list = (x, key = 'items') => (Array.isArray(x) ? x : (x && x[key]) || []);
const rows = (e) => [
  ...pb.playbookChecklist(e, NOW).map((t) => `step ${t.id.replace(/^pbt-e-/, '')}: ${t.task}`),
  ...pb.effectiveRos(e).map((r) => `day ${r.id.replace(/^pb-ros-e-/, '')}: ${r.segment}`),
  ...list(pb.playbookFoodPlan(e), 'list').map((l) => `buy ${l.id}: ${l.item}`),
  ...list(pb.playbookCapacity(e)).map((r) => `rent ${r.key}: ${r.item}`),
  ...list(buildVendorPlan(e), 'categories').map((c) => `hire ${c.category}: ${c.category}`),
  ...list(pb.playbookRisks(e)).map((r) => `risk ${r.id}: ${r.trigger}. ${r.mitigation}`),
  ...list(pb.playbookDayOfChecklist(e)).map((d) => `dayof ${d.id || d.key}: ${d.label}. ${d.detail || ''}`),
];
const DRY = /^(no alcohol|dry\b|zero-proof|family-friendly \/ dry|mocktails \+ soft drinks only)|\(family-friendly\)$/i;
// What a dry plan may not tell her to buy, hire, pour or do.
const POURED = /bartender|champagne(?! and grass)|\b(beer|wine|wines|mimosa|liquor|whites|bubbly|prosecco)\b(?! (vinegar|license))|signature[- ]cocktail|themed cocktail|cocktail pitcher|\bfinal bar\b|\bthe bar\b|\bBar \/|over-?serv|\bdrinking\b(?! water)|\bhas been drinking|who drank/i;
// Words about what someone else may do, not a thing on her list.
const NOT_POURED = /nearby bar|against the bar|drinking water|drinking glasses|non-alcoholic beer|lock up your liquor|no drinking, tobacco|who is not drinking|the bar or the kitchen|away from the bar/gi;
const callOf = (p) => (p.decisions || []).find((d) => d && d.drinksCall);
const opts = (d) => (d ? d.options.map(String) : []);
const poured = (e) => rows(e).filter((r) => POURED.test(r.replace(NOT_POURED, '')));
// A kid's party and a dry answer: the ways a plan says nobody is poured a drink.
const YOUNG = [
  ['Birthday', { age_band: 'A first birthday' }], ['Birthday', { age_band: 'A child, 2 to 12' }], ['Birthday', { age_band: 'A teen' }],
  ['Halloween Party', { audience: 'Kids party' }], ['Halloween Party', { audience: 'Trunk-or-treat — driveway and street' }],
  ['Graduation', {}], ['Sweet 16', {}],
];

describe('4.5: "No alcohol"', () => {
  test('every kind that serves alcohol has an answer that pours none', () => {
    const missing = pb.ALL_PLAYBOOKS.filter((p) => pb.servesAlcohol(ev(p.type)) && !opts(callOf(p)).some((o) => DRY.test(o))).map((p) => p.type);
    expect(missing).toEqual([]);
  });
  test('once picked, no bar row is anywhere on the plan', () => {
    const bad = {};
    pb.ALL_PLAYBOOKS.forEach((p) => opts(callOf(p)).filter((o) => DRY.test(o)).forEach((o) => {
      const e = ev(p.type, { foodChoices: { [callOf(p).id]: o } });
      const hit = poured(e);
      if (hit.length || pb.servesAlcohol(e)) bad[`${p.type} [${o}]`] = hit;
    }));
    expect(bad).toEqual({});
  });
  test('nor in a message she can send', () => {
    const bad = {};
    pb.ALL_PLAYBOOKS.forEach((p) => opts(callOf(p)).filter((o) => DRY.test(o)).forEach((o) => {
      const e = ev(p.type, { foodChoices: { [callOf(p).id]: o } });
      ['draftInvite', 'draftGuestBrief', 'draftHelperBrief', 'draftShoppingList', 'draftDayBeforeDetails', 'draftThankYou'].forEach((d) => {
        const body = drafts[d](e, { name: 'Sam' }).body || '';
        const line = body.split('\n').find((l) => POURED.test(l.replace(NOT_POURED, '')));
        if (line) bad[`${p.type} ${d}`] = line;
      });
    }));
    expect(bad).toEqual({});
  });
  test('saying it at creation picks it', () => {
    const text = 'Dinner party June 12 2027, 10 people, no alcohol';
    const made = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
    expect(pb.servesAlcohol(made.event || made)).toBe(false);
  });
  test('what she already paid for stays spent', () => {
    const { hostSpending } = require('../hostSpending');
    const e = ev('Dinner Party', { foodChoices: { alcohol: 'Wine + beer only' } });
    const wine = pb.playbookFoodPlan(e).list.find((l) => l.id === 'p_wine');
    const paid = { ...e, foodChecked: { p_wine: true }, foodPaid: { p_wine: 55 } };
    expect(wine).toBeTruthy();
    const before = hostSpending(paid).total;
    const after = hostSpending({ ...paid, foodChoices: { alcohol: 'Zero-proof / dry' } }).total;
    expect(after).toBe(before);
  });
});

describe('2.4: a child, a teen or a graduate', () => {
  test('no bar unless she chose alcohol for adults', () => {
    const bad = {};
    YOUNG.forEach(([type, foodChoices]) => {
      const hit = rows(ev(type, { foodChoices })).filter((r) => !r.startsWith('risk') && POURED.test(r.replace(NOT_POURED, '')));
      if (hit.length) bad[`${type} ${JSON.stringify(foodChoices)}`] = hit;
    });
    expect(bad).toEqual({});
  });
  test('her yes for adults brings the adult drinks, kept apart', () => {
    const yes = rows(ev('Halloween Party', { foodChoices: { audience: 'Kids party', adult_drinks: 'Yes, adults 21 and over only' } }));
    expect(yes.some((r) => /^buy p_beer_wine/.test(r))).toBe(true);
    expect(yes.some((r) => /Keep the adult drinks apart/.test(r) && /no one under 21/.test(r))).toBe(true);
  });
});

describe('safety: thunder', () => {
  const thunder = (e) => list(pb.playbookRisks(e)).filter((r) => /hear thunder/.test(r.trigger));
  test('every outdoor plan says where to go; an indoor one does not', () => {
    const missing = pb.ALL_PLAYBOOKS.filter((p) => thunder(ev(p.type, { venue: 'Wash Park', venueKind: 'park' })).length !== 1).map((p) => p.type);
    expect(missing).toEqual([]);
    expect(thunder(ev('Dinner Party'))).toEqual([]);
  });
});

test('zz probe', () => {
  const e = ev('Elopement', { foodChoices: { drinks: 'No alcohol' } });
  const r = pb.playbookChecklist(e, NOW).filter((t) => /t_confirm/.test(t.id));
  process.stdout.write(JSON.stringify([pb.barOff(e), r.map((x) => [x.id, x.task]), pb.getPlaybook('Elopement').tasks.filter((t) => t.id === 't_confirm')]) + '\n');
});
