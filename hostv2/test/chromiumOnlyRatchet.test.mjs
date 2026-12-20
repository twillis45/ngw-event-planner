// ─── WHAT ONLY CHROMIUM CAN DO IS NAMED, AND ONLY SHRINKS (12/20/2026) ──────
// The 16-shard WebKit run failed ~250 cells in 50 specs for the harness, not the product: a spec reached for a Chromium-only
// API (CDP `newCDPSession`), for `mouse.wheel` (absent in mobile WebKit), or wrote to one machine's `/private/tmp/claude-501/...`.
// Each now has ONE home, hostv2/e2e/fixtures.mjs (finger, touchScroll, wheelAt, chromiumOnly, scratchDir). This keeps it so:
//   1. chromiumOnly() may be called only by the specs named below (each says why in its own reason string); a new use fails.
//   2. newCDPSession and mouse.wheel may appear only in fixtures.mjs and the files named below; a new use fails.
//   3. no e2e file names a person's /private/tmp or /Users path.
// Every list below only SHRINKS: an entry whose file no longer needs it fails too, so the list is deleted from, never added to.
// A new spec that truly needs CDP says so in this list in the same change, with the reason, where a reviewer sees it.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const E2E = path.join(root, 'e2e');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
const files = walk(E2E).filter((f) => f.endsWith('.mjs')).map((f) => path.relative(E2E, f));
// code only: a comment that names the API is documentation, not a use
const code = (f) => readFileSync(path.join(E2E, f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const using = (re) => files.filter((f) => f !== 'fixtures.mjs' && re.test(code(f))).sort();

// Specs that call chromiumOnly(): each TRULY needs a Chromium-only API (a safe-area inset override; real touch-action arbitration).
const CHROMIUM_ONLY = [
  'aPhoneOnItsSideWearsTheShell.spec.mjs',   // the notch tests only: Emulation.setSafeAreaInsetsOverride has no other engine
  'aSheetClosesWithASwipeDown.spec.mjs',     // real touch vs touch-action (pointercancel): only CDP sends it
  'guestPagesClearTheNotch.spec.mjs',        // Emulation.setSafeAreaInsetsOverride
];

// newCDPSession outside fixtures.mjs: the three above, plus what was here before this list (not in the WebKit run's failures).
const CDP = [
  ...CHROMIUM_ONLY,
  'anAmberTileIconReadsAsInk.spec.mjs',      // Emulation.setDeviceMetricsOverride (legacy)
  'motionHarness.mjs',                       // CPU throttle / frame capture (legacy)
  'motionR1Audit.spec.mjs',                  // Emulation.setCPUThrottlingRate (legacy)
];

// mouse.wheel outside fixtures.mjs wheelAt(): one spec about the wheel event itself (it skips itself in mobile WebKit), plus the older users.
const WHEEL = [
  'boardMatrix.spec.mjs',                    // legacy, already guards the throw
  'driftCapture.spec.mjs',                   // legacy
  'oneLitButtonOnTheBoard.spec.mjs',         // legacy
  'theDockIsGlass.spec.mjs',                 // legacy
  'theNextStepKeepsItsWordBudget.spec.mjs',  // legacy
  'thePhoneHasOneSearchButton.spec.mjs',     // legacy
  'theStoreRunIsSwipedAndDone.spec.mjs',     // about the sideways wheel itself; skips where the API does not exist
];

describe('what only Chromium can do', () => {
  it('chromiumOnly() is called only by the named specs, and each still does', () => {
    expect(using(/\bchromiumOnly\s*\(/)).toEqual([...CHROMIUM_ONLY].sort());
  });
  it('every chromiumOnly() call carries a reason', () => {
    for (const f of CHROMIUM_ONLY) expect(code(f), f).toMatch(/chromiumOnly\(\s*test\s*,\s*'[^']{20,}'/);
  });
  it('newCDPSession is used only where named', () => {
    expect(using(/\bnewCDPSession\b/)).toEqual([...CDP].sort());
  });
  it('mouse.wheel is used only where named', () => {
    expect(using(/\bmouse\.wheel\b/)).toEqual([...WHEEL].sort());
  });
  it('no e2e file hard-codes one machine’s temp or home path', () => {
    const bad = files.filter((f) => /\/private\/tmp|\/Users\/|claude-501/.test(code(f)));
    expect(bad).toEqual([]);
  });
});
