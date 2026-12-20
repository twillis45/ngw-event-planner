// ─── THE PLAN'S COUNT SAYS WHAT ITS TEST IS (owner 12/17/2026) ───────────────
// Before the day a plan part's verdict is presence (a date is set, a city is on
// file), so every surface says "basics set", names the one open part, and says
// it through the one reader (lib/planProgress). The checklist chip in What's
// counted reads checklistProgress, not a rebuilt count.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const HOLD = src('HoldToConfirm.jsx'), DESK = src('NeuDeskNext.jsx'), SHELL = src('HostShellV2.jsx'), MODE = src('neuMode.js');

describe('the strip and the line say "set", and name the one open part', () => {
  it('the strip reads the one reader, says set, and never "handled" or "All N done"', () => {
    expect(HOLD).toContain('planPartsCount(prog)');
    expect(HOLD).toContain('planPartsWord(prog)');
    expect(HOLD).toContain('data-neu-strip-open');
    expect(HOLD).not.toMatch(/ handled\./);
    expect(HOLD).not.toMatch(/All \{total\} done/);
    expect(MODE).toContain('planPartsOpenName(');
  });
  it('the desktop line reads the one reader and names the open part', () => {
    expect(DESK).toContain('planPartsCount(ribbon)');
    expect(DESK).toContain('planPartsOpenName(ribbon)');
    expect(DESK).not.toMatch(/ribbon\.done \+ ' of '/);
  });
});

describe('What\u2019s counted', () => {
  it('says the parts count in the headline (planPartsPanelCopy) and that the checklist, calls and people are counted on their own', () => {
    // Rebuilt 12/17/2026 ("combo of A and B"): the headline and the line under it come from planProgress, and the three
    // counted on their own are their own rows (WhatsCountedOwn), each under "Counted on their own".
    expect(SHELL).toContain('<WhatsCountedParts progress={planParts}');
    expect(SHELL).toContain('<WhatsCountedOwn rows=');
    expect(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'planProgress.js'), 'utf8')).toContain("ownLabel: 'Counted on their own'");
  });
  it('the Checklist chip reads the one checklist reader, worded "steps checked off"', () => {
    expect(SHELL).toContain('const cl = checklistProgress(event);');
    expect(SHELL).toContain("' steps checked off'");
    expect(SHELL).not.toMatch(/const tlDone|const tlTotal/);
  });
  it('no surface rebuilds the parts count as "plan parts handled"', () => {
    expect(SHELL).not.toMatch(/plan parts handled`/);
    expect(SHELL).not.toMatch(/\{planDone\} of \{planTotal\} handled/);
  });
});
