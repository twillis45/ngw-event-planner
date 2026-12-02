// EVERY PLAN PART FEATURE HAS A HOME (owner, 11/29/2026: "Don't miss any current
// functionality"). The part pages (?parts=new) must not quietly drop anything
// the Food, Venue or Money sheet does today. partFeatureMap.json lists each
// feature by a piece of today's code that proves it exists (anchor), where it
// lands on the page, and a piece of the page's code that reaches it (reach).
// This fails when a feature's code is gone without the map saying so, when a
// feature has no home, or when the page stops reaching it.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const map = JSON.parse(readFileSync(join(root, 'test', 'partFeatureMap.json'), 'utf8'));
const has = (f) => { const p = join(root, f.file); return existsSync(p) && readFileSync(p, 'utf8').includes(f.contains); };

describe('every plan part feature has a home', () => {
  it('ids are unique and every home is a known place with a stated spot', () => {
    const ids = map.features.map((f) => f.id);
    expect(ids.length).toBe(new Set(ids).size);
    expect(map.features.filter((f) => !map.places[f.home] || !String(f.where || '').trim()).map((f) => f.id)).toEqual([]);
  });
  it('each part maps its features', () => {
    for (const part of ['food', 'venue', 'money', 'vendors', 'calls', 'checklist', 'date', 'space', 'seating', 'sending', 'risks', 'meaning', 'day', 'after', 'thanks']) expect(map.features.filter((f) => f.part === part).length).toBeGreaterThan(5);
  });
  it('every feature still exists in today’s sheet', () => {
    expect(map.features.filter((f) => !has(f.anchor)).map((f) => f.id + ' (' + f.anchor.contains + ')')).toEqual([]);
  });
  it('the part pages reach every feature', () => {
    expect(map.features.filter((f) => !has(f.reach)).map((f) => f.id + ' (' + f.reach.file + ': ' + f.reach.contains + ')')).toEqual([]);
  });
});
