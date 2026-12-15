// The splash's two-line tagline has one owner: BRAND.tagline (src/lib/brand.js). The splash reads it, and the PWA manifest (static JSON,
// cannot import it) must say the same words. Owner rule 12/15/2026: one answer, one source.
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BRAND } from '../../src/lib/brand.js';

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

describe('the tagline has one source', () => {
  test('BRAND owns two lines', () => {
    expect(BRAND.tagline).toHaveLength(2);
    expect(BRAND.tagline.every((l) => l.trim().length > 0)).toBe(true);
  });
  test('the splash reads it and carries no copy of its own', () => {
    const shell = read('../src/HostShellV2.jsx');
    expect(shell).toContain('BRAND.tagline[0]');
    expect(shell).toContain('BRAND.tagline[1]');
    for (const line of BRAND.tagline) expect(shell).not.toContain(line);
  });
  test('the manifest description says the same words (sentence case)', () => {
    const { description } = JSON.parse(read('../../public/hostv2-manifest.json'));
    const sentence = (l) => l.charAt(0).toUpperCase() + l.slice(1);
    expect(description).toBe(BRAND.tagline.map(sentence).join(' '));
  });
});
