// Round 1 follow-ups (coordinator 12/15/2026): the stay is asked once everywhere, and a caterer pick never raises a wall of asks.
import { describe, it, expect } from 'vitest';
import { kitchenConsequence } from '@app/lib/lodgingIntel';
import { ALL_PLAYBOOKS, injectedDecisionsFor, foodApproach, CATERER_OPTION_RE } from '@app/lib/playbooks';
import { SERVICE_STYLES, SERVE_STYLE_ID } from '@app/lib/playbooks/serviceStyles';
import { STAY_TYPES } from '@app/lib/stayTypes';

const trip = (extra) => ({ id: 't', type: 'Group Trip', isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestCount: 8, foodChoices: {}, ...extra });
const MAX_AT_ONCE = 3;
describe('ask once: the lodging cockpit reads the stay type', () => {
  for (const s of STAY_TYPES) {
    it(`${s.id}: once the stay is recorded the cockpit offers no kitchen buttons`, () => {
      const kc = kitchenConsequence(trip({ stayType: s.id }));
      expect(kc.answers, s.id).toEqual([]);
      expect(kc.answered || s.kitchen === null, s.id).toBe(true);
    });
  }
  it('with no stay recorded the cockpit still asks', () => {
    expect(kitchenConsequence(trip()).answers.length).toBe(2);
  });
});
describe('ask count: never more than three new asks at once', () => {
  const withCaterer = ALL_PLAYBOOKS.map((pb) => {
    const dec = (pb.decisions || []).find((d) => d.id === foodApproach({ type: pb.type, foodChoices: {} }).decisionId);
    const opt = dec && (dec.options || []).find((o) => CATERER_OPTION_RE.test(String(o)));
    return opt ? { pb, dec, opt } : null;
  }).filter(Boolean);
  const open = (ev, pb) => injectedDecisionsFor(ev, pb).filter((d) => d.id.startsWith('serve_') && ev.foodChoices[d.id] == null);
  for (const { pb, dec, opt } of withCaterer) {
    it(`${pb.type}: choosing a caterer raises at most one ask; each style at most ${MAX_AT_ONCE}`, () => {
      const base = { id: 'c', type: pb.type, date: '2027-06-04', guestCount: 20, foodChoices: { [dec.id]: opt } };
      expect(open(base, pb).length).toBeLessThanOrEqual(1);
      for (const s of SERVICE_STYLES) {
        const ev = { ...base, foodChoices: { ...base.foodChoices, [SERVE_STYLE_ID]: s.label } };
        expect(open(ev, pb).length, pb.type + ' / ' + s.id).toBeLessThanOrEqual(MAX_AT_ONCE);
      }
    });
  }
  it('every stay raises at most three food asks', () => {
    for (const s of STAY_TYPES) expect(injectedDecisionsFor(trip({ stayType: s.id }), ALL_PLAYBOOKS.find((p) => p.type === 'Group Trip')).filter((d) => d.id.startsWith('stay_')).length, s.id).toBeLessThanOrEqual(MAX_AT_ONCE);
  });
});

import { noKitchenWords, stayTypeOf as _stayTypeOf } from '@app/lib/stayTypes';
describe('a stay that serves the meals is not called "dining out"', () => {
  for (const s of STAY_TYPES) {
    it(`${s.id}: the no-kitchen words match what the stay covers`, () => {
      const w = noKitchenWords(trip({ stayType: s.id }));
      if (s.meals === 'all') { expect(w.figure, s.id).toBe('Meals included'); expect(w.line).not.toMatch(/dining out|eat out/i); expect(w.hideSourcing).toBe(true); }
      // hideSourcing is true on EVERY no-kitchen stay (12/16/2026, couples food walk gap 1): "Grocery · one-stop" is a shopping answer and there is nothing to shop for.
      else { expect(w.figure, s.id).toBe('Dining out'); expect(w.hideSourcing).toBe(true); }
    });
  }
});
