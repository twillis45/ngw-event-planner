// ─── ONE ROW (owner, 12/17/2026, slice 2) ─── Under a reply filter the depth look's list shows the classic list's own GuestRow, handed in by
// GuestsPage as `row`. The neu bundle files draw no row of their own and keep no swipe of their own, so a swipe fix lands once.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, '..', '..', p), 'utf8');
const page = read('src/guestsKit/GuestsPage.jsx');
const body = read('hostv2/src/NeuGuests.jsx');
const pair = read('hostv2/src/NeuGuestsPair.jsx');
const rowsCss = read('hostv2/src/neu-guest-rows.css');

describe('the depth look shows the kit’s row, not a second one', () => {
  it('GuestsPage hands its own row renderer to the neu bundle', () => {
    expect(page).toMatch(/const neuBundle = NeuBody \? \{[^}]*\brow,/);
    expect(page).toMatch(/const row = \(g\) => \(\s*<GuestRow /);
  });
  it('the neu room draws that row when a reply filter is on, and tokens otherwise', () => {
    expect(body).toMatch(/if \(\(reply \|\| helpOn \|\| selecting\) && row && \(selecting \|\| !adding\)\)/); // select mode (12/17/2026) also draws the kit row
    expect(body).toMatch(/shown\.map\(row\)/);
    expect(body).toMatch(/row=\{row\}/);
  });
  it('neither neu file has a row, an action tray or pointer handling of its own', () => {
    for (const src of [body, pair]) {
      expect(src).not.toMatch(/function GuestRow|const GuestRow/);
      expect(src).not.toMatch(/onPointer(Down|Move|Up)/);
      expect(src).not.toMatch(/className="[^"]*\b(swipe|acts)\b/);
      expect(src).not.toMatch(/OPEN_AT|FULL_AT/);
    }
  });
  it('the saved line is drawn once: GuestsPage leaves it to the pair', () => {
    expect(page).toMatch(/\{!pairShows && !selecting && status\}/); // while selecting the saved line lives in the select bar, still drawn once
    expect((pair.match(/\{status\}/g) || []).length).toBe(1);
  });
  it('the rows’ stylesheet honors reduced motion and uses tokens only', () => {
    expect(rowsCss).toMatch(/prefers-reduced-motion: reduce/);
    expect(rowsCss).toMatch(/transition:none !important/);
    expect(rowsCss.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});
