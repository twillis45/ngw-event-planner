// A pick-several set draws NO check (owner 12/28/2026 ~6:20 PM, "remove the check"): its chosen keys wear the ring and a heavier
// label, and the screen says several can be picked. Each such set marks its keys with data-pick-many.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
// file -> [marked key sets, places it says "Pick all that apply" (PICK_ALL)]. CompactOptions' line is handed in by PairTravelers
// (allergies already say "Pick every one that applies"); the lodging compare chips are pick TWO, so "all that apply" would be untrue.
const SETS = { 'CompactOptions.jsx': [1, 0], 'PairTravelers.jsx': [0, 1], 'HostShellV2.jsx': [3, 3], 'FlightsCockpit.jsx': [4, 3], 'LodgingCockpit.jsx': [2, 0] };

describe('pick-several sets say so and draw no check', () => {
  it('every set is marked and says it (or is named here as why not)', () => {
    const found = {};
    for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith('.jsx'))) {
      const s = read(f), marks = (s.match(/data-pick-many=/g) || []).length, said = (s.match(/\bPICK_ALL\b(?!.*from )/g) || []).length;
      if (marks || said) found[f] = [marks, said];
    }
    expect(found).toEqual(SETS);
    expect(read('pickAll.js')).toContain("export const PICK_ALL = 'Pick all that apply';");
  });
  it('no check and no reserved slot; every chosen button (one-of-many too, owner 12/28) is heavier without growing', () => {
    const css = read('neu-selected.css');
    expect(css).not.toMatch(/\[data-pick-many\][^{]*::(before|after)/);
    expect(css).not.toMatch(/neu-sz-pick(Slot|End|At|W|H|Line)\b/);
    // one declaration, inside the one selected recipe (so rail, Your plan and the tab pill, which it skips, keep their weight)
    expect(css.match(/-webkit-text-stroke:/g)).toHaveLength(1);
    expect(css).toMatch(/:not\(\.srail-place, \.srail-row, \.yp-row, \[data-sel-own\]\)\{[^}]*-webkit-text-stroke:var\(--neu-sz-pickBold\) currentColor;[^}]*\}/);
  });
});
