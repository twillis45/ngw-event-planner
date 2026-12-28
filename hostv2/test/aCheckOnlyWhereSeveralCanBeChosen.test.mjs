// A small ink check marks a chosen key only where SEVERAL can be chosen (owner 12/28/2026). Each such set says so with
// data-pick-many on its keys; neu-selected.css draws the check from that one attribute.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
// file -> how many key sets in it are pick-several and are marked
const SETS = { 'CompactOptions.jsx': 1, 'HostShellV2.jsx': 3, 'FlightsCockpit.jsx': 4, 'LodgingCockpit.jsx': 2 };

describe('the check is on the pick-several sets and nowhere else', () => {
  it('every pick-several set is marked, and no file marks more', () => {
    const found = {};
    for (const f of fs.readdirSync(path.join(__dirname, '..', 'src')).filter((x) => x.endsWith('.jsx'))) {
      const n = (read(f).match(/data-pick-many=/g) || []).length; if (n) found[f] = n;
    }
    expect(found).toEqual(SETS);
  });
  it('one rule draws it, reserved while unchosen', () => {
    const css = read('neu-selected.css');
    expect(css).toMatch(/\[data-pick-many\]::before\{[^}]*visibility:hidden/);
    expect(css).toMatch(/\[data-pick-many\]\[aria-pressed="true"\]::before\{ visibility:visible; \}/);
  });
});
