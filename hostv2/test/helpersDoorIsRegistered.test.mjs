// Helpers is its own door (HELPERS.md, approved 12/28/2026): the hostv2 registries name it. (The lib half: src/lib/__tests__/helpersDoorIsRegistered.)
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
const src = (p) => fs.readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');

describe('hostv2 registries name the door (source census)', () => {
  const h = (p) => src(p);
  test('partPathFor: a case and a SECTION_PAGE entry', () => {
    const f = h('partPathFor.js');
    expect(f).toMatch(/case 'helpers'/);
    expect(f).toMatch(/helpers: 'helpers'/);
  });
  test('planDoors LANDING_DOOR, neuMode KEY_WORDS, glyphs SECTION, PartsKit pages, shell PART_OF_KIND', () => {
    expect(h('planDoors.js')).toMatch(/helpers: 'helpers'/);
    expect(h('glyphs.jsx')).toMatch(/helpers:/);
    expect(h('PartsKitV2.jsx')).toMatch(/page === 'helpers'/);
    expect(h('PartsKitV2.jsx')).toMatch(/helpers: HELPERS_TITLE|helpers: 'Helpers'/);
    expect(h('HostShellV2.jsx')).toMatch(/helpers: 'helpers'/);
  });
  test('the shell has no door that sends a helper to Space any more', () => {
    const sh = h('HostShellV2.jsx');
    expect(sh).not.toMatch(/helpers: \(\) => setSheet\(\{ kind: 'space' \}\)/);
    expect(sh).not.toMatch(/'Space, seats & helpers'/);
  });
});
