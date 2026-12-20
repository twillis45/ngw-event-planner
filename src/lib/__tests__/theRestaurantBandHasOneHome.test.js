// ─── THE RESTAURANT BAND HAS ONE HOME (owner 12/17/2026, D4) ─────────────────
// The restaurant band was written out in five places (tripMeals, tripCopy, the
// shell twice) beside the RESTAURANT_DINNER constant the money reads. When the
// band moves, every sentence moves with it: they all read the constant.
import fs from 'fs';
import path from 'path';
import { RESTAURANT_DINNER, mealsOutPayerLine } from '../tripFood';
import { MEAL_PAYERS, restaurantBand } from '../tripMeals';

const ROOT = path.resolve(__dirname, '../../..');
const SKIP = /node_modules|__tests__|playbooks|review-artifacts|^dist$|^build$/;
const walk = (dir, out = []) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (!SKIP.test(f.name)) walk(p, out); } else if (/\.(js|jsx)$/.test(f.name) && !/\.test\./.test(f.name)) out.push(p);
  }
  return out;
};

describe('the band is read, not retyped', () => {
  test('restaurantBand renders the constant, per head and for two', () => {
    expect(restaurantBand()).toBe(`$${RESTAURANT_DINNER.low}–$${RESTAURANT_DINNER.high}`);
    expect(restaurantBand(2)).toBe(`$${RESTAURANT_DINNER.low * 2}–$${RESTAURANT_DINNER.high * 2}`);
  });
  test('the "You cover them" option reads it', () => {
    expect(MEAL_PAYERS.find((p) => p.id === 'host').sub).toContain(restaurantBand());
  });
  test('the trip rows say "planned" and read it', () => {
    expect(mealsOutPayerLine('host')).toBe(`You cover them · dinners planned at ${restaurantBand()} a head`);
    expect(mealsOutPayerLine('each')).toBe(`Each pays · planned at about ${restaurantBand()} a head a dinner`);
    expect(mealsOutPayerLine('split')).toBe('Split evenly at the table');
  });
  test('no file outside the constant\'s home writes the band as a literal', () => {
    const files = [...walk(path.join(ROOT, 'src/lib')), ...walk(path.join(ROOT, 'hostv2/src'))]
      .filter((f) => !/tripMeals\.js$|tripFood\.js$|costProvenance/.test(f));
    const hits = files.filter((f) => /\$25\s?[–-]\s?\$75|\$50\s?[–-]\s?\$150/.test(fs.readFileSync(f, 'utf8')));
    expect(hits.map((f) => path.relative(ROOT, f))).toEqual([]);
  });
});
