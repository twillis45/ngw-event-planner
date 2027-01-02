// H2 (audit batch 9): no screen shows two counts of the same work. One count per screen, the plan's parts
// (CHECKS-batch9.md decision 4), from one function on the phone and wide.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PLAN_PANEL_COPY } from '../../src/lib/planProgress';

const SHELL = fs.readFileSync(path.join(import.meta.dirname, '../src/HostShellV2.jsx'), 'utf8');

describe('the plan is counted once, in its parts', () => {
  it('no line counts sections beside the parts', () => {
    expect(SHELL).not.toMatch(/sections? done/);
    expect(SHELL).not.toContain('shellHandledLine');
    expect(PLAN_PANEL_COPY.foot).toBe('Basics are what your plan has to settle.');
  });
});
