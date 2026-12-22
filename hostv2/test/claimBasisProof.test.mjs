// CLAIM BASIS PROOF (plan P0-2, slice S0). The ratchet itself runs in singleSourceRatchets.test.mjs like every other
// counter; this file proves the SCANNER is not blind: each registered status family fires on a direct write, a read does
// not count, and the sanctioned builder (src/lib/statusBasis.js) is exempt. A scanner that matches nothing would let
// the baseline pass anything, which is the failure the premise test in the ratchet also guards.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { claimWritesIn, claimBasisProofIn, REPO } from '../scripts/singleSourceCensus.mjs';
import { STATUS_FACTS } from '../../src/lib/statusBasis.js';

const WRITES = {
  risk: "patchEvent({ riskStatus: { ...cur, [id]: 'dismissed' } });",
  shopGot: 'patchEvent({ foodGot: next });',
  shopSkip: 'patch.foodSkip = next;',
  shopLocked: 'patchEvent({ foodLocked: next, foodReal: real });',
  checklist: 'const tl2 = tl.map((t) => (t.id === id ? { ...t, done: true } : t));',
  decision: 'patchEvent({ foodChoices: picks });',
  helperConfirmed: 'patchEvent({ helperConfirmed: next });',
  guestTold: 'return { guestTold: recordTold(cur, id) };',
  vendorStatus: "writeVendor(v.id, { status: 'Confirmed' });",
  vendorDeposit: 'writeVendor(v.id, { depositPaid: true });',
  vendorBalance: 'writeVendor(v.id, { balancePaid: !prev });',
  vendorCoi: "writeVendor(v.id, { coiStatus: 'received' });",
  vendorDiy: 'patchEvent({ vendorDiy: cur });',
  lodging: 'const next = nextLodgingStatus(cur.status);',
  ride: 'ground: { ...cur, ...rideFieldsFor(next) }',
  invite: "return { invitesSentAt: at, invitesSentVia: 'link' };",
  sendLedger: 'patchEvent({ sendLedger: recordHandoff(l, t, c) });',
  rosDone: 'patchEvent({ rosDone: { ...done, [id]: true } });',
  dietaryNoted: 'return { dietaryNoted: true };',
  allergiesNoted: 'return { allergiesNoted: true };',
};
const READS = [
  'const got = (event.foodGot && typeof event.foodGot === "object") ? event.foodGot : {};',
  'const done = ev.rosDone || {};',
  "if (event.invitesSentVia === 'delivered') return null;",
  'const { riskStatus } = event;',
  'const tl = event.timeline.filter((t) => t.done);',
];

describe('claimBasisProof scanner', () => {
  it('(premise) every registered family has a write sample, so none is unscanned', () => {
    expect(Object.keys(WRITES).sort()).toEqual(Object.keys(STATUS_FACTS).sort());
  });
  for (const [fam, line] of Object.entries(WRITES)) {
    it(fam + ': a direct write is counted under its own family', () => {
      expect(claimWritesIn(line)[fam], line).toBeGreaterThan(0);
    });
  }
  it('a read of a registered field is not a write', () => {
    for (const line of READS) expect(claimWritesIn(line), line).toEqual({});
  });
  it('the sanctioned builder is exempt; any other file is counted', () => {
    const tmp = fs.mkdtempSync(path.join(REPO, 'hostv2', 'test', '.claimproof-'));
    try {
      const other = path.join(tmp, 'x.js');
      fs.writeFileSync(other, "patchEvent({ foodGot: next });\n");
      const exempt = path.join(REPO, 'src/lib/statusBasis.js');
      const out = claimBasisProofIn([other, exempt]);
      expect(Object.keys(out).some((k) => k.startsWith('shopGot @ '))).toBe(true);
      expect(Object.keys(out).some((k) => k.endsWith('statusBasis.js'))).toBe(false);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });
});
