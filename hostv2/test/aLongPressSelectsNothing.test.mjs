// ─── A LONG PRESS SELECTS NOTHING (owner, Galaxy S25, 12/9/2026 8:32 AM) ─────
// Holding "Mark paid in full" turned the whole vendor section blue: Chrome on
// Android began a text selection on the long press and spread it over the
// text around the button. The hold cancels the touch default (non-passive),
// clears any selection as it begins, and its wrap is unselectable.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const HOLD = fs.readFileSync(path.join(__dirname, '..', 'src', 'HoldToConfirm.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('a long press on the hold selects nothing', () => {
  it('cancels the touch default without a passive listener', () => {
    expect(HOLD).toContain("el.addEventListener('touchstart', stop, { passive: false })");
    expect(HOLD).toContain('removeAllRanges');
  });
  it('the wrap around the hold is unselectable and paints no tap flash', () => {
    const wrap = NEU.slice(NEU.indexOf('.neu-hold-wrap{'), NEU.indexOf('}', NEU.indexOf('.neu-hold-wrap{')));
    expect(wrap).toContain('user-select:none');
    expect(wrap).toContain('-webkit-tap-highlight-color:transparent');
  });
});
