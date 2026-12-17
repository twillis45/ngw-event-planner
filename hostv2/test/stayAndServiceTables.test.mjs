// ─── THE TWO FOOD TABLES, LOOPED (owner 12/15/2026: "be systematic for any code changes") ───
// stayTypes.js (what a stay makes a trip ask about food) and playbooks/serviceStyles.js (how a caterer serves, and what each style
// needs) are the ONE list each. This walks every row of both, and every event type, so a new row cannot ship broken and a removed
// row fails here by name. RED-PROOF: delete a stay's entry (or a style's field) and the loop names it; see docs/audits/2026-12-15_PLAYBOOKS_R1.md.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { STAY_TYPES, STAY_ASKS, stayTypeOf, stayType, kitchenFromStayType, mealPlansOffered, stayPatch } from '@app/lib/stayTypes';
import { SERVICE_STYLES, STYLE_FIELDS, COMMON_FIELDS, SERVE_STYLE_ID, serviceStyleOf } from '@app/lib/playbooks/serviceStyles';
import { ALL_PLAYBOOKS, injectedDecisionsFor, isMenuDecision, foodApproach, CATERER_OPTION_RE } from '@app/lib/playbooks';
import { kitchenSignal } from '@app/lib/lodgingIntel';
import { MEAL_PLANS } from '@app/lib/tripMeals';

const terms = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'e2e', 'tripCopyTerms.json'), 'utf8'));
const banned = terms.banned.map((b) => ({ id: b.id, re: new RegExp(b.re, 'i') }));
const TRIPS = ['Group Trip', 'Couples Trip'];
const trip = (type, extra) => ({ id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: type === 'Couples Trip' ? 2 : 8, foodChoices: {}, ...extra });
const pbOf = (type) => ALL_PLAYBOOKS.find((p) => p.type === type);
const ids = (ds) => ds.map((d) => d.id);
const words = (d) => [d.ask, d.label, d.why, ...d.options].join(' | ');

describe('stay types: the one table', () => {
  it('every row is whole, and every ask it names exists', () => {
    expect(STAY_TYPES.length).toBeGreaterThanOrEqual(9);
    expect(new Set(STAY_TYPES.map((s) => s.id)).size).toBe(STAY_TYPES.length);
    for (const s of STAY_TYPES) {
      expect(s.label && s.sub, s.id).toBeTruthy();
      expect([true, false, null], s.id).toContain(s.kitchen);
      expect(['all', 'some', 'none'], s.id).toContain(s.meals);
      expect(s.asks.length, s.id + ' has no food question').toBeGreaterThan(0);
      for (const a of s.asks) expect(STAY_ASKS[a], s.id + ' names a missing ask ' + a).toBeTruthy();
      for (const p of s.plans) expect(MEAL_PLANS.map((m) => m.id), s.id).toContain(p);
    }
    const used = new Set(STAY_TYPES.flatMap((s) => s.asks));
    for (const k of Object.keys(STAY_ASKS)) expect(used.has(k), 'ask ' + k + ' is used by no stay').toBe(true);
  });
  for (const s of STAY_TYPES) for (const type of TRIPS) {
    it(`${s.id} on a ${type}: raises exactly its asks, each a call with options and a door, no party words`, () => {
      const ev = trip(type, { stayType: s.id });
      const ds = injectedDecisionsFor(ev, pbOf(type)).filter((d) => d.id.startsWith('stay_'));
      expect(ids(ds), 'asks').toEqual(s.asks.map((a) => 'stay_' + a));
      for (const d of ds) {
        expect(d.options.length, d.id).toBeGreaterThanOrEqual(2);
        expect(new Set(d.options).size, d.id + ' repeats an option').toBe(d.options.length);
        expect(isMenuDecision(d), d.id + ' is not read as a food call, so the Food page would not show it').toBe(true);
        const hit = banned.filter((b) => (b.id !== 'rsvp') && b.re.test(words(d)));
        expect(hit.map((b) => b.id), d.id + ' leaks a party word').toEqual([]);
      }
      expect(kitchenFromStayType(ev)).toBe(s.kitchen);
      expect(kitchenSignal(ev).value === null ? null : kitchenSignal(ev).value, 'the one kitchen reader').toBe(s.kitchen === null ? kitchenSignal({ ...ev, stayType: undefined }).value : s.kitchen);
      const offered = mealPlansOffered(ev, MEAL_PLANS.map((m) => m.id));
      if (s.meals === 'all') expect(offered, 'a stay that serves the meals offers no meal plan').toEqual([]);
      else expect(offered.length).toBeGreaterThan(0);
    });
  }
  it('a trip with no recorded stay raises none, as before (read-time default, nothing rewritten)', () => {
    for (const type of TRIPS) expect(injectedDecisionsFor(trip(type), pbOf(type)).filter((d) => d.id.startsWith('stay_'))).toEqual([]);
    expect(mealPlansOffered(trip('Group Trip'), MEAL_PLANS.map((m) => m.id))).toEqual(MEAL_PLANS.map((m) => m.id));
  });
  it('an old event that answered "How are guests staying?" reads as the matching stay', () => {
    expect(stayTypeOf(trip('Group Trip', { foodChoices: { dest_lodging: 'A host-arranged Airbnb' } })).id).toBe('rental');
    expect(stayTypeOf(trip('Group Trip', { foodChoices: { dest_lodging: 'A room block, no commitment' } })).id).toBe('hotel');
    expect(stayTypeOf(trip('Group Trip', { foodChoices: { dest_lodging: 'Guests book on their own' } }))).toBeNull();
    expect(stayPatch('cruise')).toEqual({ stayType: 'cruise' });
    expect(stayPatch('nonsense')).toBeNull();
    expect(stayType('cruise').kitchen).toBe(false);
  });
  it('a party (not a trip) raises no stay asks, whatever is on the event', () => {
    const ev = { id: 'p', type: 'Birthday', date: '2027-06-04', stayType: 'rental', foodChoices: {} };
    expect(injectedDecisionsFor(ev, pbOf('Birthday')).filter((d) => d.id.startsWith('stay_'))).toEqual([]);
  });
});

describe('service styles: the one table, every playbook', () => {
  it('every style is whole, its fields exist, and its words read back as itself', () => {
    expect(SERVICE_STYLES.length).toBeGreaterThanOrEqual(14);
    expect(new Set(SERVICE_STYLES.map((s) => s.id)).size).toBe(SERVICE_STYLES.length);
    for (const s of SERVICE_STYLES) {
      expect(s.label, s.id).toBeTruthy();
      expect(s.fields.length, s.id).toBeGreaterThan(0);
      for (const f of s.fields) expect(STYLE_FIELDS[f], s.id + ' names a missing field ' + f).toBeTruthy();
    }
    for (const f of COMMON_FIELDS) expect(STYLE_FIELDS[f], 'common field ' + f).toBeTruthy();
    for (const [k, f] of Object.entries(STYLE_FIELDS)) { expect(f.options.length, k).toBeGreaterThanOrEqual(2); expect(f.ask && f.label, k).toBeTruthy(); }
    const used = new Set([...SERVICE_STYLES.flatMap((s) => s.fields), ...COMMON_FIELDS]);
    for (const k of Object.keys(STYLE_FIELDS)) expect(used.has(k), 'field ' + k + ' is used by no style').toBe(true);
  });
  // A host who hires a caterer, on every playbook that has a caterer answer.
  const withCaterer = ALL_PLAYBOOKS.map((pb) => {
    const dec = (pb.decisions || []).find((d) => d.id === foodApproach({ type: pb.type, foodChoices: {} }).decisionId);
    const opt = dec && (dec.options || []).find((o) => CATERER_OPTION_RE.test(String(o)));
    return opt ? { pb, dec, opt } : null;
  }).filter(Boolean);
  it('(premise) most playbooks have a caterer answer to start from', () => { expect(withCaterer.length).toBeGreaterThanOrEqual(20); });
  for (const { pb, dec, opt } of withCaterer) {
    it(`${pb.type}: with a caterer, the style question is raised once (or the playbook's own is read), and each style adds only its fields`, () => {
      const base = { id: 'c1', type: pb.type, date: '2027-06-04', guestCount: 20, foodChoices: { [dec.id]: opt } };
      const ds0 = injectedDecisionsFor(base, pb).filter((d) => d.id.startsWith('serve_'));
      const ownStyle = (pb.decisions || []).some((d) => ['catering_style', 'service_style', 'format'].includes(d.id) && (d.options || []).some((o) => SERVICE_STYLES.some((s) => s.match.test(String(o)))));
      expect(ids(ds0).includes(SERVE_STYLE_ID), 'the one style question').toBe(!ownStyle);
      for (const s of SERVICE_STYLES) {
        const ev = { ...base, foodChoices: { ...base.foodChoices, [SERVE_STYLE_ID]: s.label } };
        // Follow-ups open a few at a time (MAX_OPEN); answer each batch to reach the whole list the style needs.
        let cur = ev;
        for (let i = 0; i < 6; i += 1) {
          const o = injectedDecisionsFor(cur, pb).filter((d) => d.id.startsWith('serve_') && d.id !== SERVE_STYLE_ID && cur.foodChoices[d.id] == null);
          if (!o.length) break;
          cur = { ...cur, foodChoices: { ...cur.foodChoices, ...Object.fromEntries(o.map((d) => [d.id, d.options[0]])) } };
        }
        const ds = injectedDecisionsFor(cur, pb).filter((d) => d.id.startsWith('serve_') && d.id !== SERVE_STYLE_ID);
        expect(serviceStyleOf(ev, pb) && serviceStyleOf(ev, pb).id, s.id).toBe(ownStyle ? serviceStyleOf(ev, pb).id : s.id);
        if (ownStyle) continue;
        const want = [...new Set([...s.fields, ...(s.noCaterer ? [] : COMMON_FIELDS)])].map((f) => 'serve_' + f);
        expect(ids(ds), pb.type + ' / ' + s.id).toEqual(want);
        for (const d of ds) { expect(d.options.length).toBeGreaterThanOrEqual(2); expect(isMenuDecision(d), d.id).toBe(true); }
      }
    });
  }
  it('a host who cooks everything is asked nothing about a caterer', () => {
    const pb = pbOf('Brunch');
    expect(injectedDecisionsFor({ id: 'b', type: 'Brunch', date: '2027-06-04', foodChoices: {} }, pb).filter((d) => d.id.startsWith('serve_'))).toEqual([]);
  });
});
