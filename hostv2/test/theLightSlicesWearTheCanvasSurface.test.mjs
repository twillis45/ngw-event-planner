// ─── THE CANVAS SURFACE IN EVERY LIGHT SLICE (owner 12/11 05:25: "The surface should show in other slices") ──
// Behind ?neu=1 in light, plates, keys, wells, the lit key and sheet tops take the light canvas's recipe, with
// both rims, through one block that dark never reads.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const SHELL = fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8');
const block = NEU.slice(NEU.indexOf('[data-neu][data-neu][data-neu][data-neu][data-neu-light]{'));

describe('light slices wear the canvas surface', () => {
  it('the shell marks the depth look as light only when the theme is light', () => {
    expect(SHELL).toContain("data-neu-light={neuMode && theme === 'light' ? '1' : undefined}");
  });
  it('plates, keys and wells carry the rims', () => {
    expect(block).toContain('--neu-raise: 7px 7px 14px var(--neu-c-sh-dark), -7px -7px 14px var(--neu-c-sh-light), var(--neu-c-rim-raise);');
    expect(block).toContain('--neu-press: inset 4px 4px 9px var(--neu-c-sh-dark), inset -4px -4px 9px var(--neu-c-sh-light), var(--neu-c-rim-carve);');
    expect(block).toContain('--neu-key-raised: var(--neu-raise);');
    expect(block).toContain('--neu-key-pressed: var(--neu-press);');
  });
  it('sheets rise with a lit top edge', () => {
    expect(block).toContain('--neu-sheet-top: 0 -10px 24px var(--neu-c-sh-deep), inset 0 1px 0 var(--neu-c-edge-hi);');
    expect(NEU).toContain('box-shadow:var(--neu-sheet-top, 0 -10px 24px var(--neu-dark)); }');
  });
  it('the block holds no colour literals', () => {
    expect(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(block.slice(0, block.indexOf('}')))).toBe(false);
  });
});

describe('the Day dial and the Money well wear the rims too (owner 12/11 05:36)', () => {
  const css = fs.readFileSync(path.join(__dirname, '../src/neu.css'), 'utf8');
  it('the money well carries a rim token in light only (the dial inlay is black glass in both themes: no light-only rim, owner 12/24/2026, test/glowFixesF4F5.test.mjs)', () => {
    for (const sel of ['.neu-well{']) {
      const i = css.indexOf('[data-neu-light] ' + sel);
      expect(i > -1).toBe(true);
      expect(/var\(--neu-c-rim-(raise|carve)\)/.test(css.slice(i, css.indexOf('}', i)))).toBe(true);
    }
  });
});

// THE QUIET HEADER ON NEXT STEP (canvas NV1): on the phone the event name is a small muted line, so the step is the title.
describe('Next step wears the canvas quiet header', () => {
  it('shrinks the event name to 13px on the next view only', () => {
    const at = NEU.indexOf('[data-shell-view="next"] .tt-title-row:not(.tt-renaming) .tt-name{');
    expect(at > 0).toBe(true);
    expect(/font-size:13px !important/.test(NEU.slice(at, at + 300))).toBe(true);
  });
});
