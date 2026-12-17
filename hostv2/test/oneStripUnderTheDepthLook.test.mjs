// ─── THE DEPTH LOOK, STEP 2: ONE STRIP (owner 12/9/2026) ─────────────────────
// The owner's screenshot (12/8, 11:34 PM) showed the plan's lights (7/8) sitting
// on top of the segment bar (7 of 8): one truth, two bars. Under ?neu=1 the
// lights ARE the segments; without the flag the segments stay exactly as they
// were. And the strip is "Plan parts", because "Your plan" already names the
// sidebar's count of SECTIONS (a different unit).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
const HOLD = fs.readFileSync(path.join(__dirname, '..', 'src', 'HoldToConfirm.jsx'), 'utf8');

describe('one strip under the depth look', () => {
  it('the board hairline’s segments step aside for the lights only behind the flag', () => {
    expect(SHELL).toContain('{!neuMode && orient && orient.segments.length > 0 && (');
  });
  it('the phone’s segments step aside for the lights only behind the flag', () => {
    expect(SHELL).toMatch(/\{!neuMode && \(\s*<span className="pp-segs"/);
  });
  it('the strip says what it counts: plan parts, in words', () => {
    expect(HOLD).toContain('<span className="neu-strip-t">Plan parts</span>');
    // the count's words come from the one reader (planPartsCount): "7 of 8 basics set", never "handled" before the day
    expect(HOLD).toContain('{planPartsCount(prog)}');
    expect(HOLD).not.toContain('>Your plan</span>');
  });
});
