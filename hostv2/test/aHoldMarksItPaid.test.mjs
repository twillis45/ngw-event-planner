// ─── THE DEPTH LOOK: A HOLD MARKS IT PAID (owner, 12/8/2026, P1 approved) ────
// Behind ?neu=1 only. A hold is for money and acts that cannot be taken back;
// Enter and Space hold like a finger; the plan's lights come from the one
// ledger (planRibbon), never a guess.
import { describe, it, expect } from 'vitest';
import { neuOn, HOLD_MS, holdProgress, holdKey, planLights } from '../src/neuMode.js';

describe('neuOn: the flag is per link and off by default', () => {
  it('only ?neu=1 turns it on', () => {
    expect(neuOn('?neu=1')).toBe(true);
    expect(neuOn('?parts=new&neu=1')).toBe(true);
    expect(neuOn('')).toBe(false);
    expect(neuOn('?neu=0')).toBe(false);
    expect(neuOn('?neu=true')).toBe(false);
    expect(neuOn(undefined)).toBe(false);
  });
});

describe('holdProgress: a hold fills over 1.2 s', () => {
  it('fills from 0 to 1 and stops there', () => {
    expect(HOLD_MS).toBe(1200);
    expect(holdProgress(0)).toBe(0);
    expect(holdProgress(-50)).toBe(0);
    expect(holdProgress(600)).toBeCloseTo(0.5);
    expect(holdProgress(1200)).toBe(1);
    expect(holdProgress(5000)).toBe(1);
    expect(holdProgress(NaN)).toBe(0);
  });
});

describe('holdKey: Enter and Space hold; auto-repeat is not a new press', () => {
  it('reads the key', () => {
    expect(holdKey({ key: 'Enter' })).toBe(true);
    expect(holdKey({ key: ' ' })).toBe(true);
    expect(holdKey({ key: 'Enter', repeat: true })).toBe(false);
    expect(holdKey({ key: 'Tab' })).toBe(false);
    expect(holdKey(null)).toBe(false);
  });
});

describe('planLights: the strip reads the one ledger', () => {
  const ribbon = { parts: [
    { id: 'date', handled: true, now: false, cueLabel: 'Date' },
    { id: 'money', handled: false, now: true, cueLabel: 'Money' },
    { id: 'food', handled: false, now: false, cueLabel: 'Food' },
  ] };
  it('handled is done, the hero part needs you, the rest are open', () => {
    const { lights, done, total } = planLights(ribbon);
    expect(lights.map((l) => l.light)).toEqual(['done', 'needs', 'open']);
    expect(done).toBe(1);
    expect(total).toBe(3);
  });
  it('a late hero is red, never amber', () => {
    expect(planLights(ribbon, { late: true }).lights[1].light).toBe('late');
  });
  it('no ledger, no lights', () => {
    expect(planLights(null)).toEqual({ lights: [], done: 0, total: 0 });
  });
});
