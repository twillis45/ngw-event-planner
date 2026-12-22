// THE NOTED FIXTURE FOR SPECS (12/22/2026): the flags a plan is seeded with to start from "the food is noted", and the three keys'
// labels, read from the engine (src/lib/dietRows.js) through rootLibKit, so a spec never types `dietaryNoted: true, allergiesNoted: true`
// or "That’s everyone — noted" again. Spread the flags into a seed:  { ...EV, ...NOTED_BOTH }  ·  { ...NOTED_NONE } to ask both again.
// The ratchet that fails a new typed copy: test/singleSourceRatchets (e2eNotedFlagLiterals). Proven equal to the engine: test/e2eNotedFixture.
import { loadRootLib } from './rootLibKit.mjs';

const D = await loadRootLib('dietRows.js', { bundle: true });
export const { NOTED_BOTH, NOTED_NONE, NOTED_ALLERGIES, NOTED_DIETS, ALL_DIETS_LABEL, ALL_ALLERGIES_LABEL, NOBODY_ALLERGY_LABEL } = D;

// A button filter for the keys: every key, or only the allergies' two (they are tried in the order the board offers them).
export const ALL_KEYS_RE = new RegExp([ALL_DIETS_LABEL, ALL_ALLERGIES_LABEL, NOBODY_ALLERGY_LABEL].join('|'));
export const ALLERGY_KEYS_RE = new RegExp([ALL_ALLERGIES_LABEL, NOBODY_ALLERGY_LABEL].join('|'));
export const DIETS_KEY_RE = new RegExp(ALL_DIETS_LABEL);
