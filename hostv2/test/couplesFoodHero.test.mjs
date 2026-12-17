// ─── C. THE FOOD HERO PRINTS NO BARE DASH: with no reading there is no hero figure; the dash lives only in the row beside its label (owner ruling 12/16/2026) ───
// e2e twin: e2e/couplesFoodReading.spec.mjs reads the rendered page at 390 and 1440.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('C. the Food hero prints no bare dash', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
  it('with nothing priced on a trip the hero is null, not { figure: "—" }', () => {
    expect(src).toMatch(/!\(t\.high > 0\) && trip && tripFoodReading\(event, trip\.tripMoney\)\.kind === 'notSet'\) return null;/);
    expect(src).not.toMatch(/return \{ figure: '—' \}/);
  });
});
