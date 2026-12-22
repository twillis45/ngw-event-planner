// ─── ONE FIXTURE FOR "THE FOOD IS NOTED" (X1/X4, owner 12/22/2026: single source, systematic) ───
// Forty-one specs typed `dietaryNoted: true, allergiesNoted: true` and the three key labels again, so a rename of a flag or a key
// was a hunt through the e2e folder. The engine (src/lib/dietRows.js) now exports the flags and the labels once, the patches the
// keys write are built from them, and a spec reads them through e2e/notedFixture.mjs (rootLibKit). The ratchet that stops a new
// typed copy is singleSourceRatchets (e2eNotedFlagLiterals).
import { describe, it, expect } from 'vitest';
import * as engine from '../../src/lib/dietRows.js';
import * as fx from '../e2e/notedFixture.mjs';

const EV = { id: 'n', type: 'Birthday', guests: [], dietCounts: {} };

describe('the noted-flags fixture is the engine\'s own', () => {
  it('the spec kit hands out the engine\'s constants, not copies', () => {
    for (const k of ['NOTED_BOTH', 'NOTED_NONE', 'NOTED_ALLERGIES', 'NOTED_DIETS', 'ALL_DIETS_LABEL', 'ALL_ALLERGIES_LABEL', 'NOBODY_ALLERGY_LABEL']) {
      expect(fx[k], k).toBeDefined();
      expect(fx[k], k).toEqual(engine[k]);
    }
  });
  it('the flags are what the keys write: the diets\' key, the allergies\' key, both', () => {
    expect(engine.notedDietsPatch(EV)).toMatchObject(engine.NOTED_DIETS);
    expect(engine.notedAllergiesPatch(EV)).toMatchObject(engine.NOTED_ALLERGIES);
    expect(engine.NOTED_BOTH).toEqual({ dietaryNoted: true, allergiesNoted: true });
    expect(engine.NOTED_NONE).toEqual({ dietaryNoted: false, allergiesNoted: false });
  });
  it('the labels are the three keys, and the sheet\'s exit bar reads the same word', () => {
    expect(engine.ALL_DIETS_LABEL).toBe('That’s everyone — noted');
    expect(engine.ALL_ALLERGIES_LABEL).toBe('Those are all of them — noted');
    expect(engine.NOBODY_ALLERGY_LABEL).toBe('Nobody has an allergy — noted');
  });
  it('the regexps a spec filters buttons with match exactly those labels', () => {
    expect(fx.ALL_KEYS_RE.test(engine.ALL_DIETS_LABEL) && fx.ALL_KEYS_RE.test(engine.ALL_ALLERGIES_LABEL) && fx.ALL_KEYS_RE.test(engine.NOBODY_ALLERGY_LABEL)).toBe(true);
    expect(fx.ALLERGY_KEYS_RE.test(engine.ALL_DIETS_LABEL)).toBe(false);
    expect(fx.ALLERGY_KEYS_RE.test(engine.NOBODY_ALLERGY_LABEL) && fx.ALLERGY_KEYS_RE.test(engine.ALL_ALLERGIES_LABEL)).toBe(true);
  });
});
