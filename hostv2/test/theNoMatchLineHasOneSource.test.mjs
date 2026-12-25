// Both address inputs (the venue capture and AddressField) say "no match" from ONE line, lib/addressLookup LOOKUP_EMPTY (review finding, 12/25/2026).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('the no-match line has one source', () => {
  it('is written once, in the lookup, and the shell reads it in both places', () => {
    const lib = read('../../src/lib/addressLookup.js');
    const shell = read('../src/HostShellV2.jsx');
    expect(lib.match(/No match on the map yet/g)).toHaveLength(1);
    expect(shell).not.toMatch(/No match on the map yet/);
    expect(shell.match(/data-lookup-empty[^>]*>\{LOOKUP_EMPTY\}/g)).toHaveLength(2);
  });
});
