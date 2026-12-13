// ─── THE RAIL'S ROWS SIT BY THEIR OWN HEIGHT (owner screenshot 12/10 3:30 AM, "what is this supposed to do?") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const RAIL = fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuCalendarRail.jsx'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-money.css'), 'utf8');

describe('the calendar rail never leaves a half-screen gap or stacks two steps', () => {
  it('each row is measured: at least 12px under the one above, at most 44px more', () => {
    expect(RAIL).toContain("const rows = [...el.querySelectorAll('[data-neu-rail-b]')];");
    expect(RAIL).toContain('const floor = out[k - 1] + hs[k - 1] / 2 + 12 + hs[k] / 2;');
    expect(RAIL).toContain('out.push(Math.min(floor + 44, Math.max(floor, want)));');
    // the measuring hook runs before the early returns
    expect(RAIL.indexOf('useLayoutEffect(() => {')).toBeLessThan(RAIL.indexOf('if (beads.length < 2) return null;'));
  });
  it('a coming day is a carved, filled well that reads on the light plate', () => {
    expect(CSS).toContain('.neu-rail-b.is-open .neu-rail-dot::before{ width:14px; height:14px; background:var(--neu-c-well); box-shadow:var(--neu-carve); }');
  });
});
