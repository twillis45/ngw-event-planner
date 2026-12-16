// ─── EVERY AXIS NAMES ITS OWN ACT ──────────────────────────────────────────
//
// Found on a live drive (2026-08-03, ?stage=phone, Santa Fe 80th): the hero
// read "Add the location." directly above a button labelled "Open the plan".
// A CTA that names no act is exactly what the CTAs-name-the-act rule forbids.
//
// The cause was not a bad label — it was a SILENT FALLBACK. `CUE_ACTIONS` had
// no entry for the `lodging` axis (nor `crabs`, nor `moment`), and the lookup
// ended in `|| 'Open the plan'`. A missing label therefore produced a
// plausible-looking button instead of an obvious break, so nobody saw it.
//
// This gate removes the silence: every axis phaseProgress can raise must carry
// a label of its own, and no label may be the generic fallback.
const fs = require('fs');
const path = require('path');
const { CUE_ACTION_IDS, cueActionLabel } = require('../phaseProgress');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'phaseProgress.js'), 'utf8');

// The axes are declared as add('<id>', …) inside phaseProgress itself.
const declaredAxes = Array.from(new Set(
  (SRC.match(/add\('([a-z-]+)'/g) || []).map((m) => m.replace("add('", '').replace("'", ''))
));

describe('every phase axis names its own act', () => {
  it('finds the axes to check', () => {
    expect(declaredAxes.length).toBeGreaterThan(5);
    expect(declaredAxes).toContain('lodging');
  });

  it('has an action label for every axis — no silent fallback', () => {
    const missing = declaredAxes.filter((a) => !CUE_ACTION_IDS.includes(a));
    expect(missing).toEqual([]);
  });

  it('a cue names its work from its own label, never the place it opens', () => {
    for (const id of CUE_ACTION_IDS) {
      const l = cueActionLabel({ id, label: 'Add the thing.' });
      expect(l).toBe('Add the thing');
    }
    // a cue with no words of its own gets none (the shell borrows the part's act), never "Open the plan"
    expect(cueActionLabel({ id: 'food' })).toBeNull();
    expect(cueActionLabel({ id: 'food', label: 'Open the food plan' })).toBeNull();
  });
});
