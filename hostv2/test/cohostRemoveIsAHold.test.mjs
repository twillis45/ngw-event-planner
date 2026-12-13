// OM2: under ?neu=1 removing a co-host is a hold (HoldToConfirm), the plain Remove/Keep pair stays for the old look.
// SOURCE CHECK ONLY: the list needs a signed-in account and the co-host service, and no browser fixture reaches it yet. Not red-proofed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'CohostsSheet.jsx'), 'utf8');
describe('removing a co-host is a hold in the depth look', () => {
  it('holds under neu and keeps the old pair otherwise', () => {
    expect(SRC).toContain("confirm === c.id && neuIsOn() ?");
    expect(SRC).toContain('<HoldToConfirm label={\'Hold to remove \'');
    expect(SRC).toContain('They lose this plan at once — so removing is a hold.');
    expect(SRC).toMatch(/\) : confirm === c\.id \? \(\s*<span className="actions-row">\s*<button className="mini danger"/);
  });
});
