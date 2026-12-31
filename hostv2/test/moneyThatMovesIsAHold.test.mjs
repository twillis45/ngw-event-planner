// ─── THE DEPTH LOOK, PHASE 3: MONEY THAT MOVES IS A HOLD (owner 12/9/2026) ───
// Behind ?neu=1, marking a vendor's deposit or balance paid is a hold (P1's
// rule, now everywhere money moves); un-marking stays one tap. Without the
// flag, the chips are exactly as they were.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');

describe('money that moves is a hold, behind the flag', () => {
  it('the deposit is held under the flag, and a chip without it', () => {
    expect(SHELL).toMatch(/vendorDepositOwed\(vendorAsPaid\(v, event\)\) \? \(neuMode\s*\?\s*<HoldToConfirm label="Mark deposit paid"/);
  });
  it('paid in full is held only when marking it, never when taking it back', () => {
    expect(SHELL).toMatch(/\(neuMode && !vendorAsPaid\(v, event\)\.balancePaid\)\s*\?\s*<HoldToConfirm label="Mark paid in full"/);
    expect(SHELL).toContain("{vendorAsPaid(v, event).balancePaid ? 'Paid in full' : 'Mark paid in full'}");
  });
});
