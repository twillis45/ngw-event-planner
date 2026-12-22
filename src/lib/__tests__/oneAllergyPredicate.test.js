// ─── ONE QUESTION, ONE PREDICATE (X2, owner 12/22/2026: single source, systematic) ───────────────────
// "Is this an allergy?" was answered twice in dietRows (isAllergyChoice and isAllergenRow), and "did the table pick say there are
// needs?" was composed three times in playbooks/index.js (`dietary_table` + the Nobody regex). Merged, behavior-preserving:
// the equivalence below holds over every known tag, and the table cases pin what each of the three call sites decided.
import fs from 'fs';
import path from 'path';
import * as dietRows from '../dietRows';
import { ALLERGY_OPTIONS } from '../dietOptions';
import { playbookDecisionBoard, allergiesNoted, allergyKnown } from '../playbooks';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

describe('isAllergyChoice is the one allergy predicate', () => {
  // What isAllergenRow said before the merge: membership in the Allergies call's own chips.
  const old = (k) => ALLERGY_OPTIONS.includes(String(k));
  const KNOWN = [...new Set([...ALLERGY_OPTIONS, ...dietRows.ALLERGY_TAGS, ...dietRows.DIET_TAGS, 'Celiac', 'Gluten-free', 'Dairy-free', 'Vegan', 'Peanut allergy', '', 'nut allergy', undefined, null, 7])];
  test('over every known tag the merged predicate answers what isAllergenRow answered', () => {
    expect(KNOWN.length).toBeGreaterThan(20);
    expect(KNOWN.map((k) => [String(k), dietRows.isAllergyChoice(k)])).toEqual(KNOWN.map((k) => [String(k), old(k)]));
  });
  test('and there is no second one', () => {
    expect(dietRows.isAllergenRow).toBeUndefined();
  });
});

describe('the table pick is read by one helper', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'playbooks', 'index.js'), 'utf8');
  test('the Nobody regex is tested in exactly one place', () => {
    expect((src.match(/NOBODY_HAS_ONE\.test\(/g) || []).length).toBe(1);
  });

  const ev = (type, pick, extra = {}) => ({
    id: 'tp-' + type.replace(/\W/g, ''), name: type, type, date: daysFromNow(30), guestMode: 'count', guestCount: 12, guestCountSource: 'host',
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', guests: [], vendors: [], budget: [], timeline: [], totalBudget: 60000,
    createdAt: new Date().toISOString(), foodChoices: pick === undefined ? {} : { dietary_table: pick }, ...extra,
  });
  const NOBODY = ['Nobody at this table', 'Nobody — the traditional menu works for everyone', ' none', 'No one'];
  const NEEDS = ['One or two needs — label dishes and plan a safe plate', 'Several — plan dishes everyone can eat'];
  for (const type of ['Thanksgiving Hosting', 'Friendsgiving']) {
    const locked = (e) => playbookDecisionBoard(e).locked.map((r) => r.id);
    test(type + ': no pick asks, knows nothing, and stays open', () => {
      for (const p of [undefined, '']) {
        const e = ev(type, p);
        expect([allergyKnown(e), allergiesNoted(e), locked(e).includes('dietary_table')]).toEqual([false, false, false]);
      }
    });
    test(type + ': "nobody" settles the allergies and says none is known', () => {
      for (const p of NOBODY) {
        const e = ev(type, p);
        expect([p, allergyKnown(e), allergiesNoted(e), locked(e).includes('dietary_table')]).toEqual([p, false, true, true]);
      }
    });
    test(type + ': any other pick says there are needs: known, not settled, and the pick still locks', () => {
      for (const p of NEEDS) {
        const e = ev(type, p);
        expect([p, allergyKnown(e), allergiesNoted(e), locked(e).includes('dietary_table')]).toEqual([p, true, false, true]);
        // a host who reopens the allergies unlocks the pick
        expect([p, locked(ev(type, p, { allergiesAskAgain: true })).includes('dietary_table')]).toEqual([p, false]);
      }
    });
  }
});
