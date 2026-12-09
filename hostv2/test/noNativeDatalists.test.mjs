// ─── NO NATIVE <datalist> IN THE HOST SHELL OR THE GUESTS KIT ────────────────
// A phone shows nothing for a text box over a <datalist> (owner, 12/8/2026: "Should
// be drop down"). A field that is one of a list gets PickOrNew (a select with a
// "New …" door); a field that is typed with suggestions gets CityField's
// search-and-pick. This reads the source so a datalist cannot come back. Allow-list: none.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const roots = [fileURLToPath(new URL('../src', import.meta.url)), fileURLToPath(new URL('../../src/guestsKit', import.meta.url))];
const files = (d) => readdirSync(d).flatMap((n) => {
  const p = path.join(d, n);
  return statSync(p).isDirectory() ? files(p) : /\.(jsx?|mjs|tsx?)$/.test(n) ? [p] : [];
});

describe('no native datalist', () => {
  it('no <datalist> element and no list= binding in hostv2/src or src/guestsKit', () => {
    const hits = [];
    for (const f of roots.flatMap(files)) {
      // comments may talk about datalists; markup may not
      const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      if (/<datalist\b/.test(src)) hits.push(f + ' — <datalist>');
      if (/\blist=(\{|")/.test(src) && /<input\b[^>]*\blist=/.test(src)) hits.push(f + ' — input list=');
    }
    expect(hits).toEqual([]);
  });
  it('the one pick component and the one default group list are what the screens import', () => {
    const shell = readFileSync(fileURLToPath(new URL('../src/HostShellV2.jsx', import.meta.url)), 'utf8');
    const kit = readFileSync(fileURLToPath(new URL('../../src/guestsKit/GuestsPage.jsx', import.meta.url)), 'utf8');
    for (const s of [shell, kit]) {
      expect(s).toMatch(/from '@app\/components\/PickOrNew'/);
      expect(s).toMatch(/from '@app\/lib\/guestGroups'/);
    }
    expect(kit).not.toMatch(/COMMON_GROUPS/);
    expect(shell).not.toMatch(/value="Neighbors"/);
  });
});
