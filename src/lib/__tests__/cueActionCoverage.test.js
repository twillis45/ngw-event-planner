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
const { cueActionLabel, deriveEventPhaseProgress } = require('../phaseProgress');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'phaseProgress.js'), 'utf8');

// The axes are declared as add('<id>', …) inside phaseProgress itself.
const declaredAxes = Array.from(new Set(
  (SRC.match(/add\('([a-z-]+)'/g) || []).map((m) => m.replace("add('", '').replace("'", ''))
));

const workWordsOf = (it) => cueActionLabel({ label: it.cueLabel });

describe('every phase axis names its own act', () => {
  it('finds the axes to check', () => {
    expect(declaredAxes.length).toBeGreaterThan(5);
    expect(declaredAxes).toContain('lodging');
  });

  // The old hand-kept CUE_ACTION_IDS list is gone; the axes scanned above are the only list.
  it('every axis that is open on a plan carries a cue label of its own — no silent fallback', () => {
    const SOON = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    const plans = [
      { id: 'a', type: 'Birthday Party', name: 'A', date: SOON, guestCount: 20 },
      { id: 'b', type: 'Wedding', name: 'B', guestCount: 80, vendors: [{ id: 'v1', category: 'Caterer', name: 'Pat', status: 'Quoted' }] },
      { id: 'c', type: 'Family Vacation', name: 'C', isDestination: true, date: SOON },
    ];
    const seen = new Set();
    for (const ev of plans) {
      for (const it of (deriveEventPhaseProgress(ev, new Date()).items || [])) {
        seen.add(it.id);
        if (!it.handled) expect({ id: it.id, label: workWordsOf(it) }).toEqual({ id: it.id, label: expect.any(String) });
      }
    }
    expect(seen.size).toBeGreaterThan(3);
    for (const id of seen) expect(declaredAxes).toContain(id);
  });

  it('a cue names its work from its own label, never the place it opens', () => {
    for (const id of declaredAxes) {
      const l = cueActionLabel({ id, label: 'Add the thing.' });
      expect(l).toBe('Add the thing');
    }
    // a cue with no words of its own gets none (the shell borrows the part's act), never "Open the plan"
    expect(cueActionLabel({ id: 'food' })).toBeNull();
    expect(cueActionLabel({ id: 'food', label: 'Open the food plan' })).toBeNull();
    expect(cueActionLabel({ id: 'a-cue-nobody-declared' })).toBeNull();
  });

  it('a null cue label never reaches the hero as a null label: the hero falls back to the existing label source', () => {
    const shell = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'hostv2', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(shell).toMatch(/nc\.actionLabel \|\| ctaLabelFor\(null, nc\.route, event\)/);
  });
});
