// ─── "Food & supplies" AND "Travel & stays" (owner 12/26/2026, superseding the 11/29 food name) ──
// Both long names were cut to an ellipsis on a phone. The door rows are the source; no product file spells the old names,
// and Search still finds the doors by the words the old names carried.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { sectionGroups } from '../../src/lib/sectionDirectory.js';
import { PART_TITLE } from '../src/PartsKitV2.jsx';
import { searchResults } from '../src/shellLists.js';
import { searchPlaces } from '../src/searchIndex.js';

const PARTY = { id: 'b', type: 'Birthday Party', name: 'Maya’s 30th', date: '2027-03-20', guestCount: 20 };
const rows = () => sectionGroups({ event: PARTY, travel: { relevant: true } }).flatMap((g) => g.rows);
const find = (q) => searchResults({ plans: [], places: searchPlaces({ event: PARTY, rows: rows(), partIds: [] }).map((p) => ({ ...p, kind: 'go' })), q }).all.map((x) => x.label);

const code = (dir) => fs.readdirSync(dir, { recursive: true })
  .filter((f) => /\.(js|jsx|mjs)$/.test(f) && !/(^|\/)__tests__\/|node_modules/.test(f))
  .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')]);

describe('the food door and the travel door have the short names', () => {
  it('the door rows and the food page say them', () => {
    const by = Object.fromEntries(rows().map((r) => [r.k, r.label]));
    expect(by.food).toBe('Food & supplies');
    expect(by.lodging).toBe('Travel & stays');
    expect(PART_TITLE.food).toBe(by.food);
  });
  it('no product code spells either old name', () => {
    const left = ['../../src', '../src'].flatMap((d) => code(path.join(__dirname, d)))
      .filter(([, s]) => /Food, drinks (&|&amp;) supplies|Travel (&|&amp;) where everyone stays/.test(s)).map(([f]) => f);
    expect(left).toEqual([]);
  });
  it('"drinks" still finds the food door and "where everyone stays" still finds the travel door', () => {
    expect(find('drinks')).toContain('Food & supplies');
    expect(find('where everyone stays')).toContain('Travel & stays');
  });
});
