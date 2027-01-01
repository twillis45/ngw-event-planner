// W16 (audit batch 9): one line on time and cost to change, and the two never disagree.
// Words approved: CHECKS-batch9.md decision 3.
import { describe, it, expect } from 'vitest';
import { ALL_PLAYBOOKS, playbookDecisionBoard } from '../../src/lib/playbooks';
import { callStatusLine, callDueLine } from '../src/NeuCalls.jsx';

const LINE = 'Plenty of time. Hard to change once it’s set.';

describe('a call far out that is hard to change', () => {
  it('says both in one line, on the board and in the row, for every playbook', () => {
    let seen = 0; const wrong = [];
    for (const p of ALL_PLAYBOOKS) {
      const b = playbookDecisionBoard({ id: 'x', type: p.type, date: '2028-06-03', guestCount: 30, timeline: [], createdAt: '2027-01-01' }, '2027-01-01');
      for (const r of (b && b.open) || []) {
        if (r.status !== 'ready' || !['costly', 'locked'].includes(r.reversibility)) continue;
        if (!/plenty of time/i.test(String(r.because))) continue;
        seen += 1;
        if (r.because !== LINE || callStatusLine(r) !== LINE || callDueLine(r) !== '') wrong.push(`${p.type} ${r.id}: ${r.because} | ${callStatusLine(r)}`);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(wrong).toEqual([]);
  });
});
