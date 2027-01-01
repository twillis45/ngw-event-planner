// H5 (audit batch 9): ribbon, Next step, first card and sidebar name the same next thing; the plan's own next step
// decides. The venue ask named no part, so the first card fell back to the first open part ("Date & time is next"
// over "One thing first: where is it?").
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { heroPartId } from '../../src/lib/eventOrientation';

const SHELL = fs.readFileSync(path.join(import.meta.dirname, '../src/HostShellV2.jsx'), 'utf8');
const items = [{ id: 'datetime', handled: false }, { id: 'location', handled: false }, { id: 'venueaddress', handled: false }, { id: 'food', handled: false }];

describe('the part the next step is about', () => {
  it('a venue ask is the location part, then the address part', () => {
    expect(heroPartId({ blockerType: 'venue-selection' }, items)).toBe('location');
    expect(heroPartId({ askKind: 'location' }, items)).toBe('location');
    expect(heroPartId({ askKind: 'town' }, items)).toBe('location');
    expect(heroPartId({ blockerType: 'venue-selection' }, [{ id: 'location', handled: true }, { id: 'venueaddress', handled: false }])).toBe('venueaddress');
  });
  it('the first card never names a different part as next', () => {
    expect(SHELL).not.toMatch(/parts \|\| \[\]\)\.find\(\(p\) => p\.now\) \|\| \(shellRibbon\.parts/);
  });
});
