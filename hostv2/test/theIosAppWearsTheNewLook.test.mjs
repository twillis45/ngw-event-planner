// The iOS app has no web address, so ?neu=1 can never reach it (owner 12/26/2026: "app is the non preview old UI").
import { describe, it, expect } from 'vitest';
import { neuOn } from '../src/neuMode';

describe('the iOS app wears the new look', () => {
  it('is on in the iOS build without a link flag', () => { expect(neuOn('', true)).toBe(true); });
  it('on the web stays behind ?neu=1', () => {
    expect(neuOn('', false)).toBe(false);
    expect(neuOn('?neu=1', false)).toBe(true);
  });
});
