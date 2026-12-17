// ─── LONG PICK-SEVERAL LISTS ARE ONE ROW, NOT A WALL OF KEYS: A RATCHET (owner 12/16/2026 03:04) ───
// scripts/compactOptionsCensus.mjs counts, per file, the places that map a list of more than six options straight into buttons,
// always open, where several can be picked. The one recipe (src/CompactOptions.jsx) is the only file allowed to draw them. The
// count can only fall: a new inline long list, or a file that starts one, fails here naming the file. Paying one down lowers
// test/compactOptionsBaseline.json (node scripts/compactOptionsCensus.mjs --write). Red-proofed in the audit (inline one, watch it fail).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { census, longLists, BASELINE, REPO, RECIPE_FILE, LONG_OVER } from '../scripts/compactOptionsCensus.mjs';

const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
const now = census();

describe('long pick-several lists: always-open is grandfathered, never growing', () => {
  it('(premise) the census finds the owner\'s case under its old shape: the lists exist and the recipe file exists', () => {
    const lists = longLists();
    expect(lists.ALLERGY_OPTIONS, 'the allergy list').toBeGreaterThan(LONG_OVER);
    expect(Object.keys(lists).length).toBeGreaterThanOrEqual(10);
    expect(fs.existsSync(path.join(REPO, RECIPE_FILE)), RECIPE_FILE).toBe(true);
  });
  it('(premise) the census still sees a guest-sheet group it does not own, so it is not blind', () => {
    expect(now.counts['hostv2/src/InviteV2.jsx'], 'InviteV2 draws ALLERGENS inline today').toBeGreaterThanOrEqual(1);
  });
  it('no file draws a long pick-several list inline more than today, and no new file starts', () => {
    const over = Object.entries(now.counts).filter(([f, n]) => n > (base[f] || 0)).map(([f, n]) => f + ' ' + (base[f] || 0) + ' -> ' + n);
    expect(over, 'draw it with src/CompactOptions.jsx: a row "Allergies: None" and one key that opens the list').toEqual([]);
  });
  it('Who\'s going draws allergies and diets through the recipe, not as keys', () => {
    expect(now.counts['hostv2/src/PairTravelers.jsx'] || 0).toBe(0);
    expect(fs.readFileSync(path.join(REPO, 'hostv2/src/PairTravelers.jsx'), 'utf8')).toMatch(/<CompactOptions\b/);
  });
});
