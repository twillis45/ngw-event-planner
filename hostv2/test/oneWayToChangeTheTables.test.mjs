// ─── ONE WAY TO CHANGE THE TABLE COUNT, ONE CAPACITY PER TABLE (audit G8, 12/29/2026) ──
// A stepper that wrote `tables` alone left the guests of a removed table hidden and "seated". The room-wide seats-per-table
// stood in for a table's own size on the floor plan. Both are read from one place now.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const src = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const shell = src('src/HostShellV2.jsx');

describe('tables', () => {
  it('only the stepper and "keep our estimate" write the table count', () => {
    const writes = shell.split('\n').filter((l) => /patchEvent\(\{ tables:/.test(l)).map((l) => l.trim());
    expect(writes.map((l) => l.replace(/\s*\+.*|,\s*\.\.\..*|,\s*n .*/, ''))).toEqual(['patchEvent({ tables: next', 'patchEvent({ tables: n }']);
  });
  it('the floor plan reads each table’s own size, never the room-wide one', () => {
    expect(shell).not.toMatch(/const cap = Number\(event\.seatsPerTable\)/);
  });
  it('"Seats and the path in" reads the seat guests are really given', () => {
    expect(src('../src/lib/tripFood.js')).not.toMatch(/tableNum/);
  });
});
