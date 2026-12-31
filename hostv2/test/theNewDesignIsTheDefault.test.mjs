// Owner 12/30/2026: the new design is on for every host unless the BUILD turns
// it off (REACT_APP_NEW_DESIGN=off, a redeploy only). ?neu=1 / ?neu=0 on the
// link still wins. The test builds turn the setting off, so the specs written
// against the earlier default run unchanged.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { neuOn } from '../src/neuMode.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
afterEach(() => vi.unstubAllEnvs());

describe('the build setting', () => {
  it('unset (live and preview builds) is ON', () => {
    vi.stubEnv('REACT_APP_NEW_DESIGN', undefined);
    expect(neuOn('')).toBe(true);
    expect(neuOn('?parts=new')).toBe(true);
    expect(neuOn(undefined)).toBe(true);
  });
  it('off turns it off', () => {
    vi.stubEnv('REACT_APP_NEW_DESIGN', 'off');
    expect(neuOn('')).toBe(false);
  });
  it('the link wins either way', () => {
    for (const setting of [undefined, 'off']) {
      vi.stubEnv('REACT_APP_NEW_DESIGN', setting);
      expect(neuOn('?neu=1'), String(setting)).toBe(true);
      expect(neuOn('?neu=0'), String(setting)).toBe(false);
    }
  });
});

describe('the test builds run with the setting off', () => {
  it('e2e:build bakes it off', () => {
    expect(JSON.parse(read('package.json')).scripts['e2e:build']).toContain('REACT_APP_NEW_DESIGN=off');
  });
  it('the harness bundles Playwright builds itself inherit it', () => {
    expect(read('playwright.config.mjs')).toMatch(/process\.env\.REACT_APP_NEW_DESIGN \?\?= 'off'/);
  });
});
