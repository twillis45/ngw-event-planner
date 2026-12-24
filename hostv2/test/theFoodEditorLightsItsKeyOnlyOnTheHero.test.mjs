import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// ONE LIT KEY, AND ONLY ON THE HERO (owner rule 12/24/2026; Opus review P2-1).
// The shell's food editor opens in two places: as the hero's answer (lit) and from
// a row on the Calls board (not lit). It hard-coded `{ lit: true }`, so the row's
// editor drew a SECOND lit key beside the hero's. The editor takes its `lit` from
// its caller like every other editor; a literal `lit: true` is allowed only where the
// hero draws its own panel.
const src = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');

describe('renderDecision is lit only where the hero draws it', () => {
  it('the food editor passes the caller\u2019s lit, never a literal', () => {
    expect(src).toContain('renderDecision(foodGuide ? { ...fnd, why: null } : fnd, { lit })');
    expect(src).not.toMatch(/renderDecision\(foodGuide[^\n]*\{ lit: true \}/);
  });
  it('a literal lit:true on renderDecision appears at exactly the two hero panels', () => {
    const lits = [...src.matchAll(/renderDecision\([^\n]*\{ lit: true \}/g)].map((m) => m[0]);
    expect(lits.length, lits.join('\n')).toBe(2);
    expect(lits.some((l) => l.includes('heroDecisionND'))).toBe(true);
    expect(lits.some((l) => l.includes('settleAndSetDown'))).toBe(true);
  });
});
