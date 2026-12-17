// ─── THE GUESTS ARE THE LEFT PLATE (owner 12/17/2026: "the guests themselves must be visible by default") ───────────────
// On a wide screen (?neu=1, the pair look) the left plate showed a ring, four counts and an "Open the room" key; the list appeared only
// after that key was pressed. The browser spec (e2e/guestsListDefault) proves it on screen. This pins what only the source shows: the
// plate renders the list with no state to open it, the key and its way back are gone, and the sentence that explained the design to
// the host (copy about the screen, not for the host: 03_PLANNER_LANGUAGE_UX) is gone.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const raw = fs.readFileSync(path.join(SRC, 'NeuGuestsPair.jsx'), 'utf8');
const code = raw.replace(/\/\/.*$/gm, '');
const css = fs.readFileSync(path.join(SRC, 'neu-vp-bxa.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('the Guests pair, on a wide screen', () => {
  it('draws the list in the left plate with no state to open it', () => {
    expect(code).not.toMatch(/useState/);
    expect(code).toMatch(/<div className="neu-gp-room" data-gp-list>\{listEl\}<\/div>/);
    expect(code).not.toContain('Open the room');
    expect(code).not.toMatch(/data-gp-summary|openRoom|setRoom/);
  });
  it('carries no sentence that explains the design to the host', () => {
    expect(code).not.toMatch(/One ring, the whole list|each arc is a reply|the lit key is the one/i);
  });
  it('keeps the ring as a header of CSS and tokens, and the list scrolls inside its plate', () => {
    expect(code).toMatch(/export function ringGradient/);
    expect(code).not.toMatch(/<svg\b|<canvas\b/);
    expect(css).toMatch(/\.neu-gp-room\{[^}]*overflow-y:auto/);
    expect(css).toMatch(/\.neu-gp \.neu-bxp\[data-gp-pane="replies"\]\{ overflow:hidden; \}/);
  });
});
